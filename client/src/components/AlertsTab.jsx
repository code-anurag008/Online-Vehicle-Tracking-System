import React, { useState, useEffect } from 'react';
import { 
  Bell, 
  AlertTriangle, 
  Navigation, 
  WifiOff, 
  CheckCheck, 
  Trash2, 
  Eye, 
  Filter, 
  CheckCircle,
  Truck,
  Clock
} from 'lucide-react';
import api from '../services/api';
import { Banner } from './FeedbackUI';

export default function AlertsTab({ onTrackVehicle, onAlertsUpdated, refreshKey = 0 }) {
  const [alerts, setAlerts] = useState([]);
  const [counts, setCounts] = useState({ total: 0, unread: 0, overspeed: 0, deviation: 0, offline: 0 });
  const [loading, setLoading] = useState(true);
  const [alertTypeFilter, setAlertTypeFilter] = useState('All');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const fetchAlerts = async (showSpinner = false) => {
    try {
      if (showSpinner) setLoading(true);
      const data = await api.getAlerts({
        alertType: alertTypeFilter,
        unreadOnly: unreadOnly
      });
      setAlerts(data.alerts);
      setCounts(data.counts);
      if (onAlertsUpdated) {
        onAlertsUpdated(data.counts.unread);
      }
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Failed to fetch alerts.' });
    } finally {
      if (showSpinner) setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts(true);
    const interval = setInterval(() => fetchAlerts(false), 3000);
    return () => clearInterval(interval);
  }, [alertTypeFilter, unreadOnly, refreshKey]);

  const handleMarkRead = async (id) => {
    try {
      await api.markAlertRead(id);
      fetchAlerts(false);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Failed to mark alert as read.' });
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.markAllAlertsRead();
      setFeedback({ type: 'success', message: 'All alerts marked as read.' });
      fetchAlerts(false);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Failed to mark all alerts as read.' });
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.deleteAlert(id);
      setFeedback({ type: 'success', message: 'Alert deleted.' });
      fetchAlerts(false);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Failed to delete alert.' });
    }
  };

  return (
    <div style={{ padding: '1.5rem', height: '100%', overflowY: 'auto' }}>
      <Banner feedback={feedback} onClose={() => setFeedback(null)} />
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)' }}>Alerts & Event Notifications</h1>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Real-time automated incident detection: Overspeeding, Route Deviation, and GPS Telemetry Timeout (&gt;5m) (DFD 6.0)
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary btn-sm" onClick={handleMarkAllRead}>
            <CheckCheck size={14} />
            <span>Mark All Read</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
        <div style={{ background: 'var(--bg-card)', padding: '1rem', borderRadius: 8, border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>TOTAL ALERTS</span>
            <Bell size={18} color="var(--accent-sky)" />
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: '0.25rem' }}>
            {counts.total}
          </div>
          <div style={{ fontSize: '0.75rem', color: counts.unread > 0 ? '#dc2626' : 'var(--text-muted)' }}>
            {counts.unread} unread events
          </div>
        </div>

        <div style={{ background: '#fef2f2', padding: '1rem', borderRadius: 8, border: '1px solid #fecaca', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '0.75rem', color: '#b91c1c', fontWeight: 600 }}>OVERSPEED VIOLATIONS</span>
            <AlertTriangle size={18} color="#dc2626" />
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#dc2626', marginTop: '0.25rem' }}>
            {counts.overspeed}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#991b1b' }}>Exceeded speed limit</div>
        </div>

        <div style={{ background: '#fffbeb', padding: '1rem', borderRadius: 8, border: '1px solid #fde68a', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '0.75rem', color: '#b45309', fontWeight: 600 }}>ROUTE DEVIATIONS</span>
            <Navigation size={18} color="#d97706" />
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#b45309', marginTop: '0.25rem' }}>
            {counts.deviation}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#92400e' }}>Strayed outside tolerance</div>
        </div>

        <div style={{ background: '#eff6ff', padding: '1rem', borderRadius: 8, border: '1px solid #bfdbfe', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '0.75rem', color: '#1d4ed8', fontWeight: 600 }}>OFFLINE TIMEOUTS</span>
            <WifiOff size={18} color="#2563eb" />
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#1d4ed8', marginTop: '0.25rem' }}>
            {counts.offline}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#1e40af' }}>No GPS for &gt;5 minutes</div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {['All', 'Overspeed', 'Route Deviation', 'Offline / No Tracking'].map(type => (
            <button
              key={type}
              className={`btn btn-sm ${alertTypeFilter === type ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setAlertTypeFilter(type)}
            >
              {type}
            </button>
          ))}
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', color: 'var(--text-secondary)', cursor: 'pointer' }}>
          <input 
            type="checkbox"
            checked={unreadOnly}
            onChange={(e) => setUnreadOnly(e.target.checked)}
            style={{ accentColor: 'var(--accent-sky)' }}
          />
          <span>Show Unread Only</span>
        </label>
      </div>

      {/* Alerts Table */}
      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Status</th>
              <th>Incident Type</th>
              <th>Vehicle Information</th>
              <th>Description / Alert Message</th>
              <th>Recorded Speed</th>
              <th>Location Coordinates</th>
              <th>Timestamp</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading && alerts.length === 0 ? (
              <tr>
                <td colSpan="8" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                  Loading alerts...
                </td>
              </tr>
            ) : alerts.length === 0 ? (
              <tr>
                <td colSpan="8" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                  No alerts recorded under selected filters.
                </td>
              </tr>
            ) : (
              alerts.map(a => {
                let badgeClass = 'badge-warning';
                let typeIcon = <AlertTriangle size={13} />;
                if (a.alert_type === 'Overspeed') {
                  badgeClass = 'badge-critical';
                  typeIcon = <AlertTriangle size={13} />;
                } else if (a.alert_type === 'Offline / No Tracking') {
                  badgeClass = 'badge-info';
                  typeIcon = <WifiOff size={13} />;
                }

                return (
                  <tr key={a.id} style={{ opacity: a.is_read ? 0.75 : 1 }}>
                    <td>
                      {!a.is_read ? (
                        <span style={{
                          display: 'inline-block',
                          width: 8,
                          height: 8,
                          borderRadius: '50%',
                          background: '#f43f5e',
                          boxShadow: '0 0 8px #f43f5e'
                        }} title="Unread Alert" />
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Read</span>
                      )}
                    </td>
                    <td>
                      <span className={`badge ${badgeClass}`}>
                        {typeIcon}
                        <span>{a.alert_type}</span>
                      </span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{a.reg_no || `Vehicle #${a.vehicle_id}`}</div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                        {a.vehicle_type} &bull; {a.driver_name}
                      </div>
                    </td>
                    <td style={{ maxWidth: 320, color: a.is_read ? 'var(--text-muted)' : 'var(--text-primary)', fontWeight: a.is_read ? 400 : 600 }}>
                      {a.message}
                    </td>
                    <td style={{ fontWeight: 600 }}>
                      {a.speed ? `${a.speed.toFixed(1)} km/h` : '0.0 km/h'}
                    </td>
                    <td style={{ fontSize: '0.75rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                      {a.latitude ? `${a.latitude.toFixed(4)}, ${a.longitude.toFixed(4)}` : 'N/A'}
                    </td>
                    <td style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {a.created_at}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                        {!a.is_read && (
                          <button 
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleMarkRead(a.id)}
                            title="Mark as Read"
                          >
                            <CheckCircle size={13} />
                          </button>
                        )}
                        <button 
                          className="btn btn-secondary btn-sm"
                          onClick={() => onTrackVehicle && onTrackVehicle(a.vehicle_id)}
                          title="Locate Vehicle on Live Map"
                        >
                          <Eye size={13} />
                        </button>
                        <button 
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(a.id)}
                          title="Dismiss"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
