import React, { useState, useEffect } from 'react';
import { 
  MapPin, 
  Plus, 
  Edit2, 
  Trash2, 
  Truck, 
  Check, 
  Navigation2, 
  CornerDownRight, 
  ShieldAlert,
  ArrowRight
} from 'lucide-react';
import api from '../services/api';
import { Banner, ConfirmModal } from './FeedbackUI';

export default function RouteManagementTab({ user }) {
  const [routes, setRoutes] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [modalError, setModalError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [formData, setFormData] = useState({
    id: null,
    name: '',
    vehicle_id: '',
    origin: '',
    destination: '',
    route_tolerance_meters: 200,
    waypoints: []
  });

  const [waypointInput, setWaypointInput] = useState({
    name: '',
    lat: '',
    lng: ''
  });

  const isAdmin = user?.role === 'admin';

  const fetchData = async () => {
    try {
      setLoading(true);
      const [rData, vData] = await Promise.all([
        api.getRoutes(),
        api.getVehicles()
      ]);
      setRoutes(rData);
      setVehicles(vData);
    } catch (err) {
      console.error('Failed to fetch routes data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleOpenAdd = () => {
    setFormData({
      id: null,
      name: '',
      vehicle_id: '',
      origin: '',
      destination: '',
      route_tolerance_meters: 200,
      waypoints: [
        { name: 'Salt Lake Sector V', lat: 22.5760, lng: 88.4320 },
        { name: 'Newtown Eco Park', lat: 22.6050, lng: 88.4710 }
      ]
    });
    setWaypointInput({ name: '', lat: '', lng: '' });
    setIsEditing(false);
    setModalError(null);
    setShowModal(true);
  };

  const handleOpenEdit = (r) => {
    setFormData({
      id: r.id,
      name: r.name,
      vehicle_id: r.vehicle_id || '',
      origin: r.origin,
      destination: r.destination,
      route_tolerance_meters: r.route_tolerance_meters || 200,
      waypoints: Array.isArray(r.waypoints) ? r.waypoints : []
    });
    setWaypointInput({ name: '', lat: '', lng: '' });
    setIsEditing(true);
    setModalError(null);
    setShowModal(true);
  };

  const handleAddWaypoint = () => {
    if (!waypointInput.name || !waypointInput.lat || !waypointInput.lng) {
      return;
    }
    const newPt = {
      name: waypointInput.name.trim(),
      lat: parseFloat(waypointInput.lat),
      lng: parseFloat(waypointInput.lng)
    };
    setFormData({
      ...formData,
      waypoints: [...formData.waypoints, newPt]
    });
    setWaypointInput({ name: '', lat: '', lng: '' });
  };

  const handleRemoveWaypoint = (idx) => {
    setFormData({
      ...formData,
      waypoints: formData.waypoints.filter((_, i) => i !== idx)
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.origin.trim() || !formData.destination.trim()) {
      setModalError('Route name, origin, and destination are required.');
      return;
    }

    if (formData.waypoints.length < 2) {
      setModalError('Please define at least 2 waypoints (start and end locations) for the route.');
      return;
    }

    try {
      setSubmitting(true);
      setModalError(null);

      const payload = {
        name: formData.name,
        origin: formData.origin,
        destination: formData.destination,
        vehicle_id: formData.vehicle_id ? parseInt(formData.vehicle_id, 10) : null,
        route_tolerance_meters: parseFloat(formData.route_tolerance_meters),
        waypoints: formData.waypoints
      };

      if (isEditing) {
        await api.updateRoute(formData.id, payload);
        setFeedback({ type: 'success', message: `Route "${formData.name.trim()}" updated successfully.` });
      } else {
        await api.createRoute(payload);
        setFeedback({ type: 'success', message: `Route "${formData.name.trim()}" created successfully.` });
      }

      setShowModal(false);
      fetchData();
    } catch (err) {
      setModalError(err.message || 'Failed to save route.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (id, name) => {
    setConfirmTarget({ id, name });
  };

  const confirmDeleteRoute = async () => {
    if (!confirmTarget) return;
    try {
      setDeleting(true);
      await api.deleteRoute(confirmTarget.id);
      setFeedback({ type: 'success', message: `Route "${confirmTarget.name}" deleted.` });
      setConfirmTarget(null);
      fetchData();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Failed to delete route.' });
      setConfirmTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div style={{ padding: '1.5rem', height: '100%', overflowY: 'auto' }}>
      <Banner feedback={feedback} onClose={() => setFeedback(null)} />
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)' }}>Route Corridor Management</h1>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Configure predefined routes, route waypoints, assigned vehicles, and deviation tolerance corridors (DFD 4.0)
          </p>
        </div>

        {isAdmin && (
          <button className="btn btn-primary" onClick={handleOpenAdd}>
            <Plus size={16} />
            <span>Create Route</span>
          </button>
        )}
      </div>

      {/* Routes Grid / Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '1.25rem' }}>
        {loading ? (
          <div style={{ color: 'var(--text-muted)', padding: '2rem' }}>Loading route database...</div>
        ) : routes.length === 0 ? (
          <div style={{ color: 'var(--text-muted)', padding: '2rem' }}>No routes defined yet.</div>
        ) : (
          routes.map(r => (
            <div 
              key={r.id}
              style={{
                backgroundColor: '#ffffff',
                borderRadius: 10,
                border: '1px solid var(--border-color)',
                padding: '1.25rem',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                boxShadow: 'var(--shadow-sm)'
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                  <div>
                    <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)' }}>{r.name}</h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', color: '#2563eb', marginTop: 2 }}>
                      <span>{r.origin}</span>
                      <ArrowRight size={12} />
                      <span>{r.destination}</span>
                    </div>
                  </div>
                  <span className="badge badge-info" style={{ fontSize: '0.7rem' }}>
                    &plusmn;{r.route_tolerance_meters}m Corridor
                  </span>
                </div>

                {/* Assigned Vehicle */}
                <div style={{
                  background: '#f8fafc',
                  border: '1px solid var(--border-color)',
                  padding: '0.65rem 0.85rem',
                  borderRadius: 6,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '1rem',
                  fontSize: '0.8rem'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-primary)' }}>
                    <Truck size={15} color="#2563eb" />
                    <span style={{ fontWeight: 600 }}>
                      {r.vehicle_reg_no ? `${r.vehicle_reg_no} (${r.driver_name})` : 'Unassigned'}
                    </span>
                  </div>
                  {r.vehicle_type && (
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{r.vehicle_type}</span>
                  )}
                </div>

                {/* Waypoints List */}
                <div style={{ marginBottom: '1rem' }}>
                  <div style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.04em', marginBottom: '0.4rem', fontWeight: 600 }}>
                    Waypoints ({r.waypoints?.length || 0})
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    {r.waypoints?.slice(0, 4).map((wp, idx) => (
                      <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                        <div style={{ width: 6, height: 6, borderRadius: '50%', background: idx === 0 ? '#10b981' : idx === r.waypoints.length - 1 ? '#f43f5e' : '#38bdf8' }} />
                        <span>{wp.name || `Point ${idx + 1}`}</span>
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.65rem', marginLeft: 'auto' }}>
                          {wp.lat?.toFixed(4)}, {wp.lng?.toFixed(4)}
                        </span>
                      </div>
                    ))}
                    {r.waypoints?.length > 4 && (
                      <div style={{ fontSize: '0.7rem', color: 'var(--accent-sky)', paddingLeft: '0.85rem' }}>
                        + {r.waypoints.length - 4} more points along corridor
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              {isAdmin && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.5rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border-color)' }}>
                  <button className="btn btn-secondary btn-sm" onClick={() => handleOpenEdit(r)}>
                    <Edit2 size={13} />
                    <span>Edit Route</span>
                  </button>
                  <button className="btn btn-danger btn-sm" onClick={() => handleDelete(r.id, r.name)}>
                    <Trash2 size={13} />
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Add / Edit Route Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: 640 }}>
            <div className="modal-header">
              <h3>{isEditing ? `Edit Route: ${formData.name}` : 'Create Defined Fleet Route'}</h3>
              <button className="btn btn-secondary btn-sm" onClick={() => setShowModal(false)}>✕</button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {modalError && (
                  <div style={{
                    background: 'rgba(244, 63, 94, 0.15)',
                    border: '1px solid rgba(244, 63, 94, 0.3)',
                    borderRadius: 6,
                    padding: '0.65rem 0.85rem',
                    color: '#fda4af',
                    fontSize: '0.825rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    marginBottom: '1rem'
                  }}>
                    <ShieldAlert size={16} />
                    <span>{modalError}</span>
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label">Route Name *</label>
                  <input 
                    type="text"
                    className="form-input"
                    placeholder="e.g. Route A - Salt Lake Sector V to Newtown Express"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Origin Location *</label>
                    <input 
                      type="text"
                      className="form-input"
                      placeholder="e.g. Salt Lake Sector V"
                      value={formData.origin}
                      onChange={(e) => setFormData({ ...formData, origin: e.target.value })}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Destination Location *</label>
                    <input 
                      type="text"
                      className="form-input"
                      placeholder="e.g. Newtown Eco Park"
                      value={formData.destination}
                      onChange={(e) => setFormData({ ...formData, destination: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Assigned Vehicle</label>
                    <select 
                      className="form-select"
                      value={formData.vehicle_id}
                      onChange={(e) => setFormData({ ...formData, vehicle_id: e.target.value })}
                    >
                      <option value="">-- No vehicle assigned --</option>
                      {vehicles.map(v => (
                        <option key={v.id} value={v.id}>
                          {v.reg_no} ({v.type} - {v.driver_name})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Route Tolerance (Meters)</label>
                    <input 
                      type="number"
                      className="form-input"
                      min="50"
                      max="2000"
                      value={formData.route_tolerance_meters}
                      onChange={(e) => setFormData({ ...formData, route_tolerance_meters: e.target.value })}
                      required
                    />
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                      Alerts trigger if vehicle deviates further than this buffer.
                    </span>
                  </div>
                </div>

                {/* Waypoints Section */}
                <div style={{ marginTop: '0.75rem' }}>
                  <label className="form-label">Waypoints Path ({formData.waypoints.length})</label>
                  
                  {/* Current Waypoints list */}
                  <div style={{ background: 'var(--bg-input)', borderRadius: 6, padding: '0.5rem', maxHeight: 150, overflowY: 'auto', marginBottom: '0.75rem' }}>
                    {formData.waypoints.map((wp, idx) => (
                      <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.35rem 0.5rem', borderBottom: '1px solid rgba(255,255,255,0.05)', fontSize: '0.8rem' }}>
                        <div>
                          <span style={{ fontWeight: 600, color: '#fff' }}>{idx + 1}. {wp.name}</span>
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem', marginLeft: 8 }}>({wp.lat}, {wp.lng})</span>
                        </div>
                        <button type="button" className="btn btn-danger btn-sm" style={{ padding: '0.1rem 0.4rem', fontSize: '0.7rem' }} onClick={() => handleRemoveWaypoint(idx)}>
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Add waypoint inputs */}
                  <div style={{ display: 'grid', gridTemplateColumns: '2fr 1.5fr 1.5fr auto', gap: '0.5rem', alignItems: 'end' }}>
                    <div>
                      <input 
                        type="text"
                        className="form-input"
                        placeholder="Point name (e.g. Mahisbathan Junction)"
                        value={waypointInput.name}
                        onChange={(e) => setWaypointInput({ ...waypointInput, name: e.target.value })}
                        style={{ fontSize: '0.8rem' }}
                      />
                    </div>
                    <div>
                      <input 
                        type="number"
                        step="any"
                        className="form-input"
                        placeholder="Latitude"
                        value={waypointInput.lat}
                        onChange={(e) => setWaypointInput({ ...waypointInput, lat: e.target.value })}
                        style={{ fontSize: '0.8rem' }}
                      />
                    </div>
                    <div>
                      <input 
                        type="number"
                        step="any"
                        className="form-input"
                        placeholder="Longitude"
                        value={waypointInput.lng}
                        onChange={(e) => setWaypointInput({ ...waypointInput, lng: e.target.value })}
                        style={{ fontSize: '0.8rem' }}
                      />
                    </div>
                    <button type="button" className="btn btn-secondary" onClick={handleAddWaypoint} style={{ height: 38 }}>
                      Add
                    </button>
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : isEditing ? 'Update Route' : 'Create Route'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={!!confirmTarget}
        title="Delete Route"
        message={confirmTarget ? `Are you sure you want to delete route "${confirmTarget.name}"?` : ''}
        onConfirm={confirmDeleteRoute}
        onCancel={() => setConfirmTarget(null)}
        loading={deleting}
      />
    </div>
  );
}
