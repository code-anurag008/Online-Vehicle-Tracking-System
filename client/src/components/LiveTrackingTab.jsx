import React, { useState, useEffect, useRef } from 'react';
import L from 'leaflet';
import { 
  Search, 
  Filter, 
  Truck, 
  Car, 
  Bus, 
  MapPin, 
  Gauge, 
  Compass, 
  Phone, 
  Clock, 
  AlertTriangle, 
  Maximize2,
  RefreshCw,
  Layers,
  ChevronRight,
  ShieldCheck,
  Eye
} from 'lucide-react';
import api from '../services/api';

// Create custom SVG Leaflet Marker
function createVehicleIcon(type, status, heading = 0) {
  let statusClass = 'moving';
  if (status === 'Stopped') statusClass = 'stopped';
  if (status === 'Maintenance' || status === 'Inactive') statusClass = 'maintenance';

  let iconSvg = '';
  if (type === 'Truck') {
    iconSvg = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></svg>`;
  } else if (type === 'Bus') {
    iconSvg = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect width="16" height="16" x="4" y="3" rx="2"/><path d="M4 11h16"/><path d="M8 15h.01"/><path d="M16 15h.01"/><path d="M6 19v2"/><path d="M18 19v2"/></svg>`;
  } else if (type === 'Van') {
    iconSvg = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1 .4-1 1v7c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>`;
  } else {
    // Car
    iconSvg = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1 .4-1 1v7c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/></svg>`;
  }

  const html = `
    <div class="marker-pin-wrapper">
      <div class="marker-halo" style="background-color: ${status === 'Moving' ? '#10b981' : status === 'Stopped' ? '#f59e0b' : '#64748b'};"></div>
      <div class="marker-inner ${statusClass}">
        <div class="marker-heading-arrow" style="transform: rotate(${heading}deg); transform-origin: center bottom;"></div>
        ${iconSvg}
      </div>
    </div>
  `;

  return L.divIcon({
    html,
    className: 'vehicle-marker-icon',
    iconSize: [44, 44],
    iconAnchor: [22, 22],
    popupAnchor: [0, -22]
  });
}

export default function LiveTrackingTab({ onSelectHistoryVehicle }) {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [mapStyle, setMapStyle] = useState('streets'); // 'streets' or 'light'

  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef(new Map());
  const routeLayerRef = useRef(null);
  const toleranceLayerRef = useRef(null);
  const tileLayerRef = useRef(null);

  // Initialize Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    // Ensure DOM container is clean
    if (mapContainerRef.current._leaflet_id) {
      delete mapContainerRef.current._leaflet_id;
    }

    // Center over Salt Lake Sector V, Kolkata
    const map = L.map(mapContainerRef.current, {
      center: [22.5760, 88.4320],
      zoom: 13,
      zoomControl: false
    });

    // Add Zoom Control at bottom right
    L.control.zoom({ position: 'bottomright' }).addTo(map);

    // 100% Free Tile Layers with crisp English labels (NO API key required)
    const streetTileUrl = 'https://{s}.google.com/vt/lyrs=m&hl=en&x={x}&y={y}&z={z}';
    const satelliteTileUrl = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';

    const tiles = L.tileLayer(streetTileUrl, {
      maxZoom: 20,
      subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
      attribution: '&copy; Google Maps'
    }).addTo(map);

    tileLayerRef.current = tiles;
    mapInstanceRef.current = map;

    // Force Leaflet to recalculate container dimensions multiple times as layout settles
    setTimeout(() => map.invalidateSize(), 100);
    setTimeout(() => map.invalidateSize(), 500);
    setTimeout(() => map.invalidateSize(), 1000);

    const handleResize = () => map.invalidateSize();
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Toggle map tiles (English Street Map vs Satellite View - NO API KEY REQUIRED)
  useEffect(() => {
    if (!tileLayerRef.current) return;
    const url = mapStyle === 'streets' 
      ? 'https://{s}.google.com/vt/lyrs=m&hl=en&x={x}&y={y}&z={z}'
      : 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
    tileLayerRef.current.setUrl(url);
  }, [mapStyle]);

  // Fetch Live Telemetry Data
  const fetchLiveData = async () => {
    try {
      const data = await api.getLiveTracking();
      setVehicles(data);

      // Update map markers
      if (mapInstanceRef.current) {
        updateMarkers(data);
      }
    } catch (err) {
      console.error('Failed to poll live telemetry:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLiveData();
    const interval = setInterval(fetchLiveData, 3000); // 3-second live refresh
    return () => clearInterval(interval);
  }, []);

  // Update Leaflet markers dynamically without full redraw
  const updateMarkers = (vList) => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const currentIds = new Set();

    for (const v of vList) {
      if (!v.current_latitude || !v.current_longitude) continue;
      currentIds.add(v.id);

      const latLng = [v.current_latitude, v.current_longitude];
      const icon = createVehicleIcon(v.type, v.status, v.heading);

      if (markersRef.current.has(v.id)) {
        const marker = markersRef.current.get(v.id);
        marker.setLatLng(latLng);
        marker.setIcon(icon);
      } else {
        const marker = L.marker(latLng, { icon }).addTo(map);

        marker.on('click', () => {
          handleSelectVehicle(v);
        });

        markersRef.current.set(v.id, marker);
      }
    }

    // Clean removed markers
    for (const [id, marker] of markersRef.current.entries()) {
      if (!currentIds.has(id)) {
        marker.remove();
        markersRef.current.delete(id);
      }
    }
  };

  // Draw active route polyline & tolerance buffer zone
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Clear previous route layers
    if (routeLayerRef.current) {
      routeLayerRef.current.remove();
      routeLayerRef.current = null;
    }
    if (toleranceLayerRef.current) {
      toleranceLayerRef.current.remove();
      toleranceLayerRef.current = null;
    }

    if (selectedVehicle && selectedVehicle.waypoints && selectedVehicle.waypoints.length > 1) {
      const latLngs = selectedVehicle.waypoints.map(pt => [pt.lat, pt.lng]);

      // Route Tolerance Corridor Buffer (SRS 3.2.6 & DFD 4.0 requirement)
      const toleranceMeters = selectedVehicle.route_tolerance_meters || 200;
      toleranceLayerRef.current = L.polyline(latLngs, {
        color: '#38bdf8',
        weight: Math.max(12, toleranceMeters / 15),
        opacity: 0.2,
        lineCap: 'round',
        lineJoin: 'round'
      }).addTo(map);

      // Core Route Path
      routeLayerRef.current = L.polyline(latLngs, {
        color: '#0ea5e9',
        weight: 4,
        opacity: 0.9,
        dashArray: '6, 8'
      }).addTo(map);
    }
  }, [selectedVehicle]);

  const handleSelectVehicle = (v) => {
    setSelectedVehicle(v);
    if (mapInstanceRef.current && v.current_latitude && v.current_longitude) {
      mapInstanceRef.current.flyTo([v.current_latitude, v.current_longitude], 15, {
        duration: 1.2
      });
    }
  };

  // Filter vehicles (DFD 8.0: Search & Filter Vehicles)
  const filteredVehicles = vehicles.filter(v => {
    const matchesSearch = 
      v.reg_no.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.driver_name.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'All' || v.status === statusFilter;
    const matchesType = typeFilter === 'All' || v.type === typeFilter;

    return matchesSearch && matchesStatus && matchesType;
  });

  const movingCount = vehicles.filter(v => v.status === 'Moving').length;
  const stoppedCount = vehicles.filter(v => v.status === 'Stopped').length;

  return (
    <div style={{ display: 'flex', height: 'calc(100vh - 70px)', width: '100%', overflow: 'hidden', background: '#f8fafc' }}>
      {/* Left Sidebar: Fleet List & Search/Filter (DFD 8.0) */}
      <div style={{
        width: 380,
        minWidth: 380,
        maxWidth: 380,
        height: '100%',
        backgroundColor: '#ffffff',
        borderRight: '1px solid var(--border-color)',
        display: 'flex',
        flexDirection: 'column',
        zIndex: 10,
        boxShadow: 'var(--shadow-sm)'
      }}>
        {/* Header & Metrics */}
        <div style={{ padding: '1.25rem 1rem 0.75rem', borderBottom: '1px solid var(--border-color)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)' }}>Fleet Live Tracking</h2>
            <button 
              className="btn btn-secondary btn-sm" 
              onClick={fetchLiveData} 
              title="Refresh Telemetry"
            >
              <RefreshCw size={13} />
            </button>
          </div>

          {/* Quick Metrics Bar */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem', marginBottom: '0.75rem' }}>
            <div style={{ background: '#f8fafc', padding: '0.5rem', borderRadius: 6, textAlign: 'center', border: '1px solid var(--border-color)' }}>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>TOTAL</div>
              <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)' }}>{vehicles.length}</div>
            </div>
            <div style={{ background: '#ecfdf5', padding: '0.5rem', borderRadius: 6, textAlign: 'center', border: '1px solid #a7f3d0' }}>
              <div style={{ fontSize: '0.7rem', color: '#059669', fontWeight: 600 }}>MOVING</div>
              <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#047857' }}>{movingCount}</div>
            </div>
            <div style={{ background: '#fffbeb', padding: '0.5rem', borderRadius: 6, textAlign: 'center', border: '1px solid #fde68a' }}>
              <div style={{ fontSize: '0.7rem', color: '#b45309', fontWeight: 600 }}>STOPPED</div>
              <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#b45309' }}>{stoppedCount}</div>
            </div>
          </div>

          {/* Search Input (DFD 8.0) */}
          <div style={{ position: 'relative', marginBottom: '0.5rem' }}>
            <Search size={15} style={{ position: 'absolute', left: 10, top: 10, color: 'var(--text-muted)' }} />
            <input 
              type="text"
              className="form-input"
              style={{ paddingLeft: 32, fontSize: '0.8rem', padding: '0.45rem 0.45rem 0.45rem 2rem' }}
              placeholder="Search Reg No or Driver..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {/* Filter Pills (DFD 8.0) */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
            <select 
              className="form-select"
              style={{ fontSize: '0.75rem', padding: '0.35rem 0.5rem' }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All Statuses</option>
              <option value="Moving">Moving</option>
              <option value="Stopped">Stopped</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Inactive">Inactive</option>
            </select>

            <select 
              className="form-select"
              style={{ fontSize: '0.75rem', padding: '0.35rem 0.5rem' }}
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <option value="All">All Types</option>
              <option value="Truck">Truck</option>
              <option value="Van">Van</option>
              <option value="Car">Car</option>
              <option value="Bus">Bus</option>
            </select>
          </div>
        </div>

        {/* Vehicle List Items */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '0.75rem', background: '#f8fafc' }}>
          {filteredVehicles.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              No vehicles match the filter criteria.
            </div>
          ) : (
            filteredVehicles.map(v => {
              const isSelected = selectedVehicle?.id === v.id;
              const isOverspeed = v.current_speed > v.speed_threshold;

              return (
                <div 
                  key={v.id}
                  onClick={() => handleSelectVehicle(v)}
                  style={{
                    backgroundColor: isSelected ? '#eff6ff' : '#ffffff',
                    border: `1px solid ${isSelected ? '#3b82f6' : isOverspeed ? '#fecaca' : 'var(--border-color)'}`,
                    borderRadius: 8,
                    padding: '0.75rem',
                    marginBottom: '0.5rem',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                    boxShadow: isSelected ? '0 0 8px rgba(59, 130, 246, 0.2)' : 'var(--shadow-sm)'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <div style={{
                        width: 28,
                        height: 28,
                        borderRadius: 6,
                        background: '#eff6ff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#2563eb'
                      }}>
                        {v.type === 'Truck' && <Truck size={15} />}
                        {v.type === 'Van' && <Truck size={15} />}
                        {v.type === 'Bus' && <Bus size={15} />}
                        {v.type === 'Car' && <Car size={15} />}
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-primary)' }}>{v.reg_no}</div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{v.type} &bull; {v.driver_name}</div>
                      </div>
                    </div>
                    
                    <span className={`badge badge-${v.status.toLowerCase()}`}>
                      {v.status}
                    </span>
                  </div>

                  {/* Speedometer & Route snippet */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.75rem', marginTop: '0.5rem', paddingTop: '0.5rem', borderTop: '1px solid #f1f5f9' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: isOverspeed ? '#dc2626' : 'var(--text-secondary)' }}>
                      <Gauge size={13} />
                      <span style={{ fontWeight: 700, color: isOverspeed ? '#dc2626' : 'var(--text-primary)' }}>
                        {v.current_speed ? v.current_speed.toFixed(1) : 0} km/h
                      </span>
                      {isOverspeed && <span style={{ fontSize: '0.65rem', background: '#fee2e2', color: '#b91c1c', padding: '1px 5px', borderRadius: 3, fontWeight: 700 }}>OVERSPEED</span>}
                    </div>

                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 140 }}>
                      {v.route_name || 'No route'}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Center/Right: Interactive Leaflet Map & Floating Detail Card */}
      <div style={{ flex: 1, width: 'calc(100% - 380px)', height: '100%', position: 'relative', overflow: 'hidden' }}>
        {/* Map Container */}
        <div ref={mapContainerRef} id="leaflet-live-map" style={{ width: '100%', height: '100%', minHeight: '500px' }} />

        {/* Floating Map Controls */}
        <div style={{
          position: 'absolute',
          top: 16,
          right: 16,
          zIndex: 400,
          display: 'flex',
          gap: '0.5rem'
        }}>
          <button 
            className="btn btn-secondary btn-sm"
            onClick={() => setMapStyle(mapStyle === 'streets' ? 'satellite' : 'streets')}
            title="Toggle Map Style"
            style={{ background: '#ffffff', boxShadow: 'var(--shadow-md)', border: '1px solid var(--border-color)' }}
          >
            <Layers size={14} color="#2563eb" />
            <span>{mapStyle === 'streets' ? 'Satellite View' : 'Street View'}</span>
          </button>

          <button 
            className="btn btn-secondary btn-sm"
            onClick={() => {
              if (mapInstanceRef.current) {
                mapInstanceRef.current.flyTo([22.5760, 88.4320], 13);
              }
            }}
            title="Reset Map to Fleet Overview"
            style={{ background: '#ffffff', boxShadow: 'var(--shadow-md)', border: '1px solid var(--border-color)' }}
          >
            <Maximize2 size={14} color="#475569" />
            <span>Overview</span>
          </button>
        </div>

        {/* Floating Selected Vehicle Telemetry Drawer (Process 3.4) */}
        {selectedVehicle && (
          <div style={{
            position: 'absolute',
            bottom: 24,
            left: 24,
            right: 24,
            maxWidth: 520,
            backgroundColor: '#ffffff',
            border: '1px solid var(--border-color)',
            borderRadius: 12,
            padding: '1.25rem',
            zIndex: 400,
            boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.15)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{
                  width: 40,
                  height: 40,
                  borderRadius: 8,
                  background: 'linear-gradient(135deg, #2563eb, #1d4ed8)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#fff',
                  boxShadow: '0 2px 6px rgba(37, 99, 235, 0.3)'
                }}>
                  {selectedVehicle.type === 'Truck' && <Truck size={20} />}
                  {selectedVehicle.type === 'Van' && <Truck size={20} />}
                  {selectedVehicle.type === 'Bus' && <Bus size={20} />}
                  {selectedVehicle.type === 'Car' && <Car size={20} />}
                </div>
                <div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-primary)' }}>{selectedVehicle.reg_no}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                    {selectedVehicle.driver_name} &bull; {selectedVehicle.driver_phone || 'No phone'}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <button 
                  className="btn btn-primary btn-sm"
                  onClick={() => onSelectHistoryVehicle && onSelectHistoryVehicle(selectedVehicle.id)}
                  title="View Historical Route & Playback (DFD 5.0)"
                >
                  <Eye size={14} />
                  <span>View History</span>
                </button>
                <button 
                  className="btn btn-secondary btn-sm"
                  onClick={() => setSelectedVehicle(null)}
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Live Telemetry Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.5rem', marginBottom: '0.75rem' }}>
              <div style={{ background: '#f8fafc', padding: '0.5rem', borderRadius: 6, border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>CURRENT SPEED</div>
                <div style={{ fontSize: '1rem', fontWeight: 700, color: selectedVehicle.current_speed > selectedVehicle.speed_threshold ? '#dc2626' : 'var(--text-primary)' }}>
                  {selectedVehicle.current_speed ? selectedVehicle.current_speed.toFixed(1) : 0} <span style={{ fontSize: '0.7rem' }}>km/h</span>
                </div>
              </div>

              <div style={{ background: '#f8fafc', padding: '0.5rem', borderRadius: 6, border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>STATUS</div>
                <div style={{ fontSize: '0.85rem', fontWeight: 700 }}>
                  <span className={`badge badge-${selectedVehicle.status.toLowerCase()}`}>
                    {selectedVehicle.status}
                  </span>
                </div>
              </div>

              <div style={{ background: '#f8fafc', padding: '0.5rem', borderRadius: 6, border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>HEADING</div>
                <div style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {selectedVehicle.heading ? `${Math.round(selectedVehicle.heading)}°` : '0°'}
                </div>
              </div>

              <div style={{ background: '#f8fafc', padding: '0.5rem', borderRadius: 6, border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>SPEED LIMIT</div>
                <div style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
                  {selectedVehicle.speed_threshold || 70} km/h
                </div>
              </div>
            </div>

            {/* Route & GPS Coords Info */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              <div>
                <span style={{ color: '#2563eb', fontWeight: 600 }}>Route: </span>
                {selectedVehicle.route_name ? `${selectedVehicle.route_name} (Tol: ${selectedVehicle.route_tolerance_meters}m)` : 'Unassigned'}
              </div>
              <div>
                GPS: {selectedVehicle.current_latitude?.toFixed(4)}, {selectedVehicle.current_longitude?.toFixed(4)}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
