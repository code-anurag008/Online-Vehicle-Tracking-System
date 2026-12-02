import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Plus, 
  Edit2, 
  Trash2, 
  ShieldCheck, 
  User, 
  ShieldAlert, 
  CheckCircle2, 
  XCircle,
  KeyRound,
  Mail
} from 'lucide-react';
import api from '../services/api';
import { Banner, ConfirmModal } from './FeedbackUI';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function UserManagementTab({ currentUser }) {
  const [users, setUsers] = useState([]);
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
    email: '',
    password: '',
    role: 'user',
    is_active: 1
  });

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const data = await api.getUsers();
      setUsers(data);
    } catch (err) {
      console.error('Failed to fetch users:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleOpenAdd = () => {
    setFormData({
      id: null,
      name: '',
      email: '',
      password: '',
      role: 'user',
      is_active: 1
    });
    setIsEditing(false);
    setModalError(null);
    setShowModal(true);
  };

  const handleOpenEdit = (u) => {
    setFormData({
      id: u.id,
      name: u.name,
      email: u.email,
      password: '',
      role: u.role,
      is_active: u.is_active ? 1 : 0
    });
    setIsEditing(true);
    setModalError(null);
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.email.trim()) {
      setModalError('Name and email are required.');
      return;
    }

    if (!EMAIL_REGEX.test(formData.email.trim())) {
      setModalError('Please enter a valid email address (e.g. user@fleet.com).');
      return;
    }

    const trimmedPassword = formData.password.trim();
    if (!isEditing && !trimmedPassword) {
      setModalError('Password is required for new accounts.');
      return;
    }

    if (trimmedPassword && trimmedPassword.length < 6) {
      setModalError('Password must be at least 6 characters long.');
      return;
    }

    try {
      setSubmitting(true);
      setModalError(null);

      if (isEditing) {
        await api.updateUser(formData.id, formData);
        setFeedback({ type: 'success', message: `User account "${formData.name.trim()}" updated successfully.` });
      } else {
        await api.createUser(formData);
        setFeedback({ type: 'success', message: `User account "${formData.name.trim()}" created successfully.` });
      }

      setShowModal(false);
      fetchUsers();
    } catch (err) {
      setModalError(err.message || 'Operation failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (id, name) => {
    if (currentUser?.id === id) {
      setFeedback({ type: 'error', message: 'You cannot delete your own logged-in administrator account.' });
      return;
    }
    setConfirmTarget({ id, name });
  };

  const confirmDeleteUser = async () => {
    if (!confirmTarget) return;
    try {
      setDeleting(true);
      await api.deleteUser(confirmTarget.id);
      setFeedback({ type: 'success', message: `User account "${confirmTarget.name}" deleted.` });
      setConfirmTarget(null);
      fetchUsers();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Failed to delete user.' });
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
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)' }}>User & Access Management</h1>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Manage authorized users, assign system roles (Administrator / User), and configure account access (DFD 1.0)
          </p>
        </div>

        <button className="btn btn-primary" onClick={handleOpenAdd}>
          <Plus size={16} />
          <span>Create User Account</span>
        </button>
      </div>

      {/* Users Table */}
      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>User ID</th>
              <th>Full Name</th>
              <th>Email Address</th>
              <th>Access Role</th>
              <th>Account Status</th>
              <th>Created Date</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="7" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                  Loading user directory...
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan="7" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                  No users found.
                </td>
              </tr>
            ) : (
              users.map(u => (
                <tr key={u.id}>
                  <td style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>#{u.id}</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <div style={{
                        width: 28,
                        height: 28,
                        borderRadius: '50%',
                        background: u.role === 'admin' ? 'rgba(139, 92, 246, 0.2)' : 'rgba(56, 189, 248, 0.2)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: u.role === 'admin' ? '#c084fc' : 'var(--accent-sky)'
                      }}>
                        {u.role === 'admin' ? <ShieldCheck size={15} /> : <User size={15} />}
                      </div>
                      <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{u.name}</span>
                      {currentUser?.id === u.id && (
                        <span style={{ fontSize: '0.65rem', background: 'rgba(255,255,255,0.1)', padding: '1px 6px', borderRadius: 4 }}>
                          You
                        </span>
                      )}
                    </div>
                  </td>
                  <td style={{ color: 'var(--text-secondary)' }}>{u.email}</td>
                  <td>
                    <span className={`role-tag ${u.role === 'admin' ? 'role-admin' : 'role-user'}`}>
                      {u.role}
                    </span>
                  </td>
                  <td>
                    {u.is_active ? (
                      <span className="badge badge-moving" style={{ gap: '0.3rem' }}>
                        <CheckCircle2 size={12} />
                        <span>Active</span>
                      </span>
                    ) : (
                      <span className="badge badge-inactive" style={{ gap: '0.3rem' }}>
                        <XCircle size={12} />
                        <span>Disabled</span>
                      </span>
                    )}
                  </td>
                  <td style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {u.created_at}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                      <button 
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleOpenEdit(u)}
                        title="Edit User or Reset Password"
                      >
                        <Edit2 size={13} />
                      </button>
                      <button 
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDelete(u.id, u.name)}
                        title="Delete User"
                        disabled={currentUser?.id === u.id}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add / Edit User Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>{isEditing ? `Edit User: ${formData.name}` : 'Create New User Account'}</h3>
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
                  <label className="form-label">Full Name *</label>
                  <input 
                    type="text"
                    className="form-input"
                    placeholder="e.g. Anurag Kumar"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Email Address *</label>
                  <input 
                    type="email"
                    className="form-input"
                    placeholder="e.g. user@fleet.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">
                    {isEditing ? 'New Password (Leave blank to keep current)' : 'Password *'}
                  </label>
                  <input 
                    type="password"
                    className="form-input"
                    placeholder="••••••••"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    required={!isEditing}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Role Authorization *</label>
                    <select 
                      className="form-select"
                      value={formData.role}
                      onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    >
                      <option value="user">User (Viewer & Tracking)</option>
                      <option value="admin">Administrator (Full CRUD & Access)</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Account Status</label>
                    <select 
                      className="form-select"
                      value={formData.is_active}
                      onChange={(e) => setFormData({ ...formData, is_active: parseInt(e.target.value, 10) })}
                    >
                      <option value={1}>Active</option>
                      <option value={0}>Disabled / Deactivated</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : isEditing ? 'Update Account' : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={!!confirmTarget}
        title="Delete User Account"
        message={confirmTarget ? `Are you sure you want to delete user account "${confirmTarget.name}"?` : ''}
        onConfirm={confirmDeleteUser}
        onCancel={() => setConfirmTarget(null)}
        loading={deleting}
      />
    </div>
  );
}
