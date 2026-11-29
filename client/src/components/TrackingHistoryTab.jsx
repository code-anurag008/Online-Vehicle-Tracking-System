import React, { useState, useEffect, useRef } from 'react';
import L from 'leaflet';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  Calendar, 
  Clock, 
  Gauge, 
  Navigation, 
  MapPin, 
  Truck, 
  ChevronRight,
  TrendingUp,
  FastForward
} from 'lucide-react';
import api from '../services/api';

export default function TrackingHistoryTab({ initialVehicleId }) {
  const [vehicles, setVehicles] = useState([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState(initialVehicleId || '');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [historyData, setHistoryData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Playback state
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackIndex, setPlaybackIndex] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState(1); // 1x, 2x, 5x

  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const polylineLayerRef = useRef(null);
  const playbackMarkerRef = useRef(null);
  const startEndMarkersRef = useRef([]);
  const animationTimerRef = useRef(null);

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    if (mapContainerRef.current._leaflet_id) {
      delete mapContainerRef.current._leaflet_id;
    }

    const map = L.map(mapContainerRef.current, {
      center: [22.5760, 88.4320],
      zoom: 13,
      zoomControl: false
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);

    mapInstanceRef.current = map;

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

  // Fetch Vehicles list
  useEffect(() => {
    api.getVehicles().then(data => {
      setVehicles(data);
      if (!selectedVehicleId && data.length > 0) {
        setSelectedVehicleId(data[0].id);
      }
    });
  }, []);

  // Fetch History whenever selected vehicle or dates change
  const fetchHistory = async () => {
    if (!selectedVehicleId) return;

    try {
      setLoading(true);
      setError(null);
      setIsPlaying(false);
      setPlaybackIndex(0);

      const res = await api.getTrackingHistory(selectedVehicleId, startDate, endDate);
      setHistoryData(res);

      if (res.points && res.points.length > 0 && mapInstanceRef.current) {
        renderHistoricalRoute(res.points);
      }
    } catch (err) {
      setError(err.message || 'Failed to fetch tracking history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedVehicleId) {
      fetchHistory();
    }
  }, [selectedVehicleId]);

  // Render Path on Leaflet Map
  const renderHistoricalRoute = (points) => {
    const map = mapInstanceRef.current;
    if (!map || points.length === 0) return;

    // Clear previous layers
    if (polylineLayerRef.current) {
      polylineLayerRef.current.remove();
    }
    startEndMarkersRef.current.forEach(m => m.remove());
    startEndMarkersRef.current = [];
    if (playbackMarkerRef.current) {
      playbackMarkerRef.current.remove();
      playbackMarkerRef.current = null;
    }

    const latLngs = points.map(p => [p.latitude, p.longitude]);

    // Draw main track polyline
    polylineLayerRef.current = L.polyline(latLngs, {
      color: '#38bdf8',
      weight: 4,
      opacity: 0.85
    }).addTo(map);

    // Start marker (Green pin)
    const startIcon = L.divIcon({
      html: `<div style="background: #10b981; color: #fff; width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 11px; border: 2px solid #fff; box-shadow: 0 2px 8px rgba(0,0,0,0.5);">A</div>`,
      className: '',
      iconSize: [28, 28],
      iconAnchor: [14, 14]
    });
    const startMarker = L.marker(latLngs[0], { icon: startIcon }).addTo(map).bindPopup('Trip Origin / Start');
    startEndMarkersRef.current.push(startMarker);

    // End marker (Red pin)
    if (latLngs.length > 1) {
      const endIcon = L.divIcon({
        html: `<div style="background: #f43f5e; color: #fff; width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 11px; border: 2px solid #fff; box-shadow: 0 2px 8px rgba(0,0,0,0.5);">B</div>`,
        className: '',
        iconSize: [28, 28],
        iconAnchor: [14, 14]
      });
      const endMarker = L.marker(latLngs[latLngs.length - 1], { icon: endIcon }).addTo(map).bindPopup('Trip Destination / Last Recorded Point');
      startEndMarkersRef.current.push(endMarker);
    }

    // Playback active moving marker
    const playbackIcon = L.divIcon({
      html: `<div style="background: linear-gradient(135deg, #0ea5e9, #2563eb); color: #fff; width: 34px; height: 34px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 2px solid #ffffff; box-shadow: 0 0 15px #38bdf8;"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polygon points="12 2 19 21 12 17 5 21 12 2"/></svg></div>`,
      className: '',
      iconSize: [34, 34],
      iconAnchor: [17, 17]
    });
    playbackMarkerRef.current = L.marker(latLngs[0], { icon: playbackIcon, zIndexOffset: 1000 }).addTo(map);

    // Fit map bounds to encompass full route
    map.fitBounds(polylineLayerRef.current.getBounds(), { padding: [50, 50] });
  };

  // Handle Playback Loop
  useEffect(() => {
    if (!isPlaying || !historyData?.points || historyData.points.length === 0) {
      if (animationTimerRef.current) clearInterval(animationTimerRef.current);
      return;
    }

    const intervalMs = Math.max(100, 600 / playbackSpeed);

    animationTimerRef.current = setInterval(() => {
      setPlaybackIndex(prev => {
        const next = prev + 1;
        if (next >= historyData.points.length) {
          setIsPlaying(false);
          return 0;
        }
        return next;
      });
    }, intervalMs);

    return () => {
      if (animationTimerRef.current) clearInterval(animationTimerRef.current);
    };
  }, [isPlaying, playbackSpeed, historyData]);

  // Update playback marker position as index advances
  useEffect(() => {
    if (!historyData?.points || historyData.points.length === 0) return;
    const pt = historyData.points[playbackIndex];
    if (!pt || !playbackMarkerRef.current) return;

    playbackMarkerRef.current.setLatLng([pt.latitude, pt.longitude]);
  }, [playbackIndex, historyData]);

  const currentPoint = historyData?.points?.[playbackIndex];

  return (
    <div style={{ display: 'flex', height: 'calc(100vh - 70px)', width: '100%', overflow: 'hidden', background: '#f8fafc' }}>
      {/* Left Control Panel: Filters & Scrubber */}
      <div style={{
        width: 400,
        minWidth: 400,
        maxWidth: 400,
        height: '100%',
        backgroundColor: '#ffffff',
        borderRight: '1px solid var(--border-color)',
        display: 'flex',
        flexDirection: 'column',
        zIndex: 10,
        boxShadow: 'var(--shadow-sm)'
      }}>
        {/* Header */}
        <div style={{ padding: '1.25rem 1rem 1rem', borderBottom: '1px solid var(--border-color)' }}>
          <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
            Tracking History & Playback
          </h2>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
            Review past vehicle positions, route playback, and historical travel speeds (DFD 5.0)
          </p>

          {/* Vehicle Selector */}
          <div className="form-group" style={{ marginTop: '1rem', marginBottom: '0.75rem' }}>
            <label className="form-label">Select Vehicle</label>
            <select 
              className="form-select"
              value={selectedVehicleId}
              onChange={(e) => setSelectedVehicleId(e.target.value)}
            >
              {vehicles.map(v => (
                <option key={v.id} value={v.id}>
                  {v.reg_no} ({v.type} - {v.driver_name})
                </option>
              ))}
            </select>
          </div>

          {/* Date Range Pickers */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '0.75rem' }}>
            <div>
              <label className="form-label" style={{ fontSize: '0.7rem' }}>Start Date</label>
              <input 
                type="date"
                className="form-input"
                style={{ fontSize: '0.75rem', padding: '0.4rem' }}
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div>
              <label className="form-label" style={{ fontSize: '0.7rem' }}>End Date</label>
              <input 
                type="date"
                className="form-input"
                style={{ fontSize: '0.75rem', padding: '0.4rem' }}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>

          <button className="btn btn-primary btn-sm" style={{ width: '100%' }} onClick={fetchHistory}>
            Query History Records
          </button>
        </div>

        {/* Metrics Summary Strip */}
        {historyData?.metrics && (
          <div style={{ padding: '1rem', borderBottom: '1px solid var(--border-color)', background: '#ffffff' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem', textAlign: 'center' }}>
              <div style={{ background: '#f8fafc', padding: '0.4rem', borderRadius: 6, border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>DISTANCE</div>
                <div style={{ fontSize: '1rem', fontWeight: 700, color: '#2563eb' }}>
                  {historyData.metrics.totalDistanceKm} <span style={{ fontSize: '0.65rem' }}>km</span>
                </div>
              </div>

              <div style={{ background: '#f8fafc', padding: '0.4rem', borderRadius: 6, border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>MAX SPEED</div>
                <div style={{ fontSize: '1rem', fontWeight: 700, color: '#dc2626' }}>
                  {historyData.metrics.maxSpeed} <span style={{ fontSize: '0.65rem' }}>km/h</span>
                </div>
              </div>

              <div style={{ background: '#f8fafc', padding: '0.4rem', borderRadius: 6, border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>AVG SPEED</div>
                <div style={{ fontSize: '1rem', fontWeight: 700, color: '#059669' }}>
                  {historyData.metrics.avgSpeed} <span style={{ fontSize: '0.65rem' }}>km/h</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Interactive Playback Scrubber Control */}
        {historyData?.points && historyData.points.length > 0 && (
          <div style={{ padding: '1rem', borderBottom: '1px solid var(--border-color)', background: '#f8fafc' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-primary)' }}>Route Playback Scrubber</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Point {playbackIndex + 1} / {historyData.points.length}
              </div>
            </div>

            {/* Slider */}
            <input 
              type="range"
              min="0"
              max={historyData.points.length - 1}
              value={playbackIndex}
              onChange={(e) => {
                setPlaybackIndex(parseInt(e.target.value, 10));
              }}
              style={{ width: '100%', accentColor: '#2563eb', cursor: 'pointer', marginBottom: '0.75rem' }}
            />

            {/* Scrubber Buttons */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <button 
                  className="btn btn-primary btn-sm"
                  onClick={() => setIsPlaying(!isPlaying)}
                  style={{ width: 36, height: 36, borderRadius: '50%', padding: 0 }}
                >
                  {isPlaying ? <Pause size={16} /> : <Play size={16} style={{ marginLeft: 2 }} />}
                </button>

                <button 
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setIsPlaying(false);
                    setPlaybackIndex(0);
                  }}
                  title="Reset to Start"
                >
                  <RotateCcw size={14} />
                </button>
              </div>

              {/* Speed Multipliers */}
              <div style={{ display: 'flex', gap: '0.25rem' }}>
                {[1, 2, 5].map(speed => (
                  <button 
                    key={speed}
                    className={`btn btn-secondary btn-sm ${playbackSpeed === speed ? 'btn-primary' : ''}`}
                    style={{ fontSize: '0.7rem', padding: '0.25rem 0.5rem' }}
                    onClick={() => setPlaybackSpeed(speed)}
                  >
                    {speed}x
                  </button>
                ))}
              </div>
            </div>

            {/* Active Telemetry Point Readout */}
            {currentPoint && (
              <div style={{
                marginTop: '0.75rem',
                padding: '0.5rem',
                background: '#ffffff',
                border: '1px solid var(--border-color)',
                borderRadius: 6,
                fontSize: '0.75rem',
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '0.35rem'
              }}>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Speed: </span>
                  <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{currentPoint.speed?.toFixed(1)} km/h</span>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Status: </span>
                  <span style={{ fontWeight: 600, color: currentPoint.status === 'Moving' ? '#059669' : '#b45309' }}>
                    {currentPoint.status}
                  </span>
                </div>
                <div style={{ gridColumn: 'span 2', color: 'var(--text-muted)', fontSize: '0.7rem' }}>
                  Timestamp: {currentPoint.timestamp}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Historical Telemetry Logs Table */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '0.75rem', background: '#ffffff' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
            Waypoint Logs ({historyData?.points?.length || 0})
          </div>

          {loading ? (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', textAlign: 'center', padding: '1rem' }}>
              Loading trajectory logs...
            </div>
          ) : !historyData?.points || historyData.points.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', textAlign: 'center', padding: '1rem' }}>
              No historical tracking points recorded for this query.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
              {historyData.points.map((pt, idx) => (
                <div 
                  key={idx}
                  onClick={() => setPlaybackIndex(idx)}
                  style={{
                    padding: '0.45rem 0.65rem',
                    borderRadius: 6,
                    background: playbackIndex === idx ? '#eff6ff' : '#ffffff',
                    border: `1px solid ${playbackIndex === idx ? '#3b82f6' : 'var(--border-color)'}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '0.75rem',
                    cursor: 'pointer'
                  }}
                >
                  <div>
                    <div style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{pt.timestamp}</div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.65rem' }}>
                      {pt.latitude?.toFixed(4)}, {pt.longitude?.toFixed(4)}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 700, color: pt.speed > 60 ? '#dc2626' : 'var(--text-primary)' }}>
                      {pt.speed?.toFixed(1)} km/h
                    </div>
                    <span className={`badge badge-${pt.status?.toLowerCase()}`} style={{ fontSize: '0.65rem', padding: '1px 5px' }}>
                      {pt.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right Leaflet History Route Map */}
      <div style={{ flex: 1, width: 'calc(100% - 400px)', height: '100%', position: 'relative', overflow: 'hidden' }}>
        <div ref={mapContainerRef} id="leaflet-history-map" style={{ width: '100%', height: '100%', minHeight: '500px' }} />
      </div>
    </div>
  );
}
