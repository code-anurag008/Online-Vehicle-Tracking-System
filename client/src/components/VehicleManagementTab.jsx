import React, { useState, useEffect } from 'react';
import { 
  Truck, 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  Eye, 
  AlertCircle, 
  Check, 
  X,
  Gauge,
  Phone,
  User,
  ShieldAlert
} from 'lucide-react';
import api from '../services/api';
import { Banner, ConfirmModal } from './FeedbackUI';

export default function VehicleManagementTab({ user, onTrackVehicle }) {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');

  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    id: null,
    reg_no: '',
    type: 'Truck',
    driver_name: '',
    driver_phone: '',
    status: 'Active',
    speed_threshold: 70
  });
  const [modalError, setModalError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const isAdmin = user?.role === 'admin';

  const fetchVehicles = async () => {
    try {
      setLoading(true);
      const data = await api.getVehicles({
        search: searchTerm,
        status: statusFilter,
        type: typeFilter
      });
      setVehicles(data);
    } catch (err) {
      console.error('Failed to fetch vehicles:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVehicles();
  }, [searchTerm, statusFilter, typeFilter]);

  const handleOpenAdd = () => {
    setFormData({
      id: null,
      reg_no: '',
      type: 'Truck',
      driver_name: '',
      driver_phone: '',
      status: 'Active',
      speed_threshold: 70
    });
    setIsEditing(false);
    setModalError(null);
    setShowModal(true);
  };

  const handleOpenEdit = (v) => {
    setFormData({
      id: v.id,
      reg_no: v.reg_no,
      type: v.type,
      driver_name: v.driver_name,
      driver_phone: v.driver_phone || '',
      status: v.status,
      speed_threshold: v.speed_threshold || 70
    });
    setIsEditing(true);
    setModalError(null);
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.reg_no.trim() || !formData.driver_name.trim()) {
      setModalError('Registration number and driver name are required.');
      return;
    }

    const speedLimit = Number(formData.speed_threshold);
    if (!Number.isFinite(speedLimit) || speedLimit <= 0 || speedLimit > 300) {
      setModalError('Speed threshold must be between 1 and 300 km/h.');
      return;
    }

    try {
      setSubmitting(true);
      setModalError(null);

      if (isEditing) {
        await api.updateVehicle(formData.id, formData);
        setFeedback({ type: 'success', message: `Vehicle ${formData.reg_no.trim().toUpperCase()} updated successfully.` });
      } else {
        await api.createVehicle(formData);
        setFeedback({ type: 'success', message: `Vehicle ${formData.reg_no.trim().toUpperCase()} registered successfully.` });
      }

      setShowModal(false);
      fetchVehicles();
    } catch (err) {
      setModalError(err.message || 'Operation failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (id, regNo) => {
    setConfirmTarget({ id, regNo });
  };

  const confirmDeleteVehicle = async () => {
    if (!confirmTarget) return;
    try {
      setDeleting(true);
      await api.deleteVehicle(confirmTarget.id);
      setFeedback({ type: 'success', message: `Vehicle ${confirmTarget.regNo} deleted.` });
      setConfirmTarget(null);
      fetchVehicles();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Failed to delete vehicle.' });
      setConfirmTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div style={{ padding: '1.5rem', height: '100%', overflowY: 'auto' }}>
      <Banner feedback={feedback} onClose={() => setFeedback(null)} />
      {/* Header & Actions */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)' }}>Vehicle Fleet Management</h1>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Manage fleet vehicles, monitor registration, assign drivers, and configure speed thresholds (DFD 2.0 & 8.0)
          </p>
        </div>

        {isAdmin && (
          <button className="btn btn-primary" onClick={handleOpenAdd}>
            <Plus size={16} />
            <span>Register Vehicle</span>
          </button>
        )}
      </div>

      {/* Search & Filter Toolbar (DFD 8.0) */}
      <div style={{
        background: 'var(--bg-card)',
        padding: '1rem',
        borderRadius: 8,
        border: '1px solid var(--border-color)',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: '1rem',
        marginBottom: '1.25rem'
      }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 240 }}>
          <Search size={16} style={{ position: 'absolute', left: 12, top: 12, color: 'var(--text-muted)' }} />
          <input 
            type="text"
            className="form-input"
            style={{ paddingLeft: 36 }}
            placeholder="Search by registration number or driver name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div style={{ width: 170 }}>
          <select 
            className="form-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Moving">Moving</option>
            <option value="Stopped">Stopped</option>
            <option value="Maintenance">Maintenance</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>

        <div style={{ width: 150 }}>
          <select 
            className="form-select"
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

      {/* Vehicles Data Table */}
      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Vehicle ID</th>
              <th>Registration No</th>
              <th>Type</th>
              <th>Driver Details</th>
              <th>Assigned Route</th>
              <th>Speed Limit</th>
              <th>Status</th>
              <th>Last Update</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="9" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                  Loading vehicle fleet data...
                </td>
              </tr>
            ) : vehicles.length === 0 ? (
              <tr>
                <td colSpan="9" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                  No vehicles found matching criteria.
                </td>
              </tr>
            ) : (
              vehicles.map(v => (
                <tr key={v.id}>
                  <td style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>#{v.id}</td>
                  <td style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <div style={{
                        width: 26,
                        height: 26,
                        borderRadius: 6,
                        background: 'rgba(56, 189, 248, 0.15)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'var(--accent-sky)'
                      }}>
                        <Truck size={14} />
                      </div>
                      <span>{v.reg_no}</span>
                    </div>
                  </td>
                  <td>
                    <span style={{ fontSize: '0.8rem', background: '#f1f5f9', color: 'var(--text-secondary)', padding: '2px 8px', borderRadius: 4 }}>
                      {v.type}
                    </span>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{v.driver_name}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{v.driver_phone || 'No phone'}</div>
                  </td>
                  <td>
                    <span style={{ color: v.route_name ? 'var(--accent-sky)' : 'var(--text-muted)', fontSize: '0.8rem' }}>
                      {v.route_name || 'Unassigned'}
                    </span>
                  </td>
                  <td>
                    <span style={{ fontWeight: 600 }}>{v.speed_threshold} km/h</span>
                  </td>
                  <td>
                    <span className={`badge badge-${v.status.toLowerCase()}`}>
                      {v.status}
                    </span>
                  </td>
                  <td style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {v.last_updated || 'Never'}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                      <button 
                        className="btn btn-secondary btn-sm"
                        onClick={() => onTrackVehicle && onTrackVehicle(v.id)}
                        title="View Live On Map"
                      >
                        <Eye size={13} />
                      </button>

                      {isAdmin && (
                        <>
                          <button 
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleOpenEdit(v)}
                            title="Edit Vehicle Information"
                          >
                            <Edit2 size={13} />
                          </button>
                          <button 
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDelete(v.id, v.reg_no)}
                            title="Delete Vehicle"
                          >
                            <Trash2 size={13} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Vehicle Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>{isEditing ? `Edit Vehicle: ${formData.reg_no}` : 'Register New Fleet Vehicle'}</h3>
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

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Registration Number *</label>
                    <input 
                      type="text"
                      className="form-input"
                      placeholder="e.g. WB-01-TK-9922"
                      value={formData.reg_no}
                      onChange={(e) => setFormData({ ...formData, reg_no: e.target.value.toUpperCase() })}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Vehicle Type *</label>
                    <select 
                      className="form-select"
                      value={formData.type}
                      onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    >
                      <option value="Truck">Truck</option>
                      <option value="Van">Van</option>
                      <option value="Car">Car</option>
                      <option value="Bus">Bus</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Driver Name *</label>
                    <input 
                      type="text"
                      className="form-input"
                      placeholder="e.g. Subir Chakraborty"
                      value={formData.driver_name}
                      onChange={(e) => setFormData({ ...formData, driver_name: e.target.value })}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Driver Phone</label>
                    <input 
                      type="text"
                      className="form-input"
                      placeholder="e.g. +91 98300 11223"
                      value={formData.driver_phone}
                      onChange={(e) => setFormData({ ...formData, driver_phone: e.target.value })}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Max Speed Threshold (km/h)</label>
                    <input 
                      type="number"
                      className="form-input"
                      min="30"
                      max="150"
                      value={formData.speed_threshold}
                      onChange={(e) => setFormData({ ...formData, speed_threshold: e.target.value })}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Operational Status</label>
                    <select 
                      className="form-select"
                      value={formData.status}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    >
                      <option value="Active">Active</option>
                      <option value="Moving">Moving</option>
                      <option value="Stopped">Stopped</option>
                      <option value="Maintenance">Maintenance</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : isEditing ? 'Update Vehicle' : 'Register Vehicle'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={!!confirmTarget}
        title="Delete Vehicle"
        message={confirmTarget ? `Are you sure you want to permanently delete vehicle ${confirmTarget.regNo}?` : ''}
        onConfirm={confirmDeleteVehicle}
        onCancel={() => setConfirmTarget(null)}
        loading={deleting}
      />
    </div>
  );
}
