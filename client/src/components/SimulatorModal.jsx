import React, { useState, useEffect } from 'react';
import { 
  Play, 
  Pause, 
  AlertTriangle, 
  Navigation, 
  WifiOff, 
  RotateCcw, 
  Radio, 
  Send, 
  CheckCircle, 
  Sliders,
  ShieldAlert
} from 'lucide-react';
import api from '../services/api';

export default function SimulatorModal({ isOpen, onClose, simRunning, onToggleSim, onAlertsChanged }) {
  const [vehicles, setVehicles] = useState([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [actionMessage, setActionMessage] = useState(null);
  const [manualGps, setManualGps] = useState({
    vehicle_id: '',
    latitude: '22.5760',
    longitude: '88.4320',
    speed: '45.0'
  });
  const [manualSuccess, setManualSuccess] = useState(null);

  useEffect(() => {
    if (isOpen) {
      api.getVehicles().then(data => {
        setVehicles(data);
        if (data.length > 0 && !selectedVehicleId) {
          setSelectedVehicleId(data[0].id);
          setManualGps(prev => ({ ...prev, vehicle_id: data[0].id }));
        }
      });
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleTrigger = async (type) => {
    if (!selectedVehicleId) return;
    try {
      setActionMessage({ type: 'info', text: 'Sending simulation trigger to vehicle...' });
      const res = await api.triggerAnomaly(type, selectedVehicleId);
      setActionMessage({ type: 'success', text: res.message || 'Trigger applied!' });
      if (onAlertsChanged) onAlertsChanged();
      setTimeout(() => setActionMessage(null), 4000);
    } catch (err) {
      setActionMessage({ type: 'error', text: err.message || 'Failed to trigger anomaly' });
    }
  };

  const handleManualPost = async (e) => {
    e.preventDefault();
    try {
      setManualSuccess(null);
      const res = await api.ingestGps(manualGps);
      setManualSuccess(`GPS data accepted: ${res.reg_no} at ${res.latitude}, ${res.longitude} (${res.speed} km/h)`);
      if (onAlertsChanged) onAlertsChanged();
      setTimeout(() => setManualSuccess(null), 4000);
    } catch (err) {
      setActionMessage({ type: 'error', text: err.message || 'GPS ingestion failed' });
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: 600 }}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <Sliders size={20} color="var(--accent-sky)" />
            <div>
              <h3>GPS Telemetry & Anomaly Simulator</h3>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Demonstrate live vehicle movement & test automated alert triggers (SRS 3.2.6)
              </div>
            </div>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body">
          {actionMessage && (
            <div style={{
              background: actionMessage.type === 'error' ? 'rgba(244, 63, 94, 0.15)' : 'rgba(16, 185, 129, 0.15)',
              border: `1px solid ${actionMessage.type === 'error' ? 'rgba(244, 63, 94, 0.4)' : 'rgba(16, 185, 129, 0.4)'}`,
              borderRadius: 6,
              padding: '0.65rem 0.85rem',
              color: actionMessage.type === 'error' ? '#fda4af' : '#6ee7b7',
              fontSize: '0.8rem',
              marginBottom: '1rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}>
              <CheckCircle size={15} />
              <span>{actionMessage.text}</span>
            </div>
          )}

          {/* Engine Status Toggle */}
          <div style={{
            background: '#f8fafc',
            border: '1px solid var(--border-color)',
            borderRadius: 8,
            padding: '1rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '1.25rem'
          }}>
            <div>
              <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.9rem' }}>Simulation Engine Status</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                {simRunning ? 'Engine is active & broadcasting real-time coordinates every 10 seconds' : 'Simulation paused'}
              </div>
            </div>

            <button 
              className={`btn ${simRunning ? 'btn-danger' : 'btn-primary'}`}
              onClick={onToggleSim}
            >
              {simRunning ? <Pause size={16} /> : <Play size={16} />}
              <span>{simRunning ? 'Pause Engine' : 'Start Engine'}</span>
            </button>
          </div>

          {/* Anomaly Injection Box */}
          <div style={{ marginBottom: '1.5rem' }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '0.5rem' }}>
              Test Automated Alert Triggers (SRS 3.2.6)
            </div>

            <div className="form-group" style={{ marginBottom: '0.75rem' }}>
              <label className="form-label">Target Vehicle</label>
              <select 
                className="form-select"
                value={selectedVehicleId}
                onChange={(e) => {
                  setSelectedVehicleId(e.target.value);
                  setManualGps(prev => ({ ...prev, vehicle_id: e.target.value }));
                }}
              >
                {vehicles.map(v => (
                  <option key={v.id} value={v.id}>
                    {v.reg_no} ({v.type} - {v.driver_name})
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <button 
                type="button" 
                className="btn btn-secondary"
                onClick={() => handleTrigger('overspeed')}
                style={{ flexDirection: 'column', alignItems: 'flex-start', padding: '0.75rem', borderColor: 'rgba(244, 63, 94, 0.4)' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#f43f5e', fontWeight: 700, fontSize: '0.85rem' }}>
                  <AlertTriangle size={16} />
                  <span>Trigger Overspeed</span>
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textAlign: 'left', marginTop: 4 }}>
                  Forces speed &gt; threshold to test speed limit violation alert.
                </div>
              </button>

              <button 
                type="button" 
                className="btn btn-secondary"
                onClick={() => handleTrigger('deviation')}
                style={{ flexDirection: 'column', alignItems: 'flex-start', padding: '0.75rem', borderColor: 'rgba(245, 158, 11, 0.4)' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#f59e0b', fontWeight: 700, fontSize: '0.85rem' }}>
                  <Navigation size={16} />
                  <span>Trigger Route Deviation</span>
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textAlign: 'left', marginTop: 4 }}>
                  Displaces vehicle 500m off corridor to test tolerance alert.
                </div>
              </button>

              <button 
                type="button" 
                className="btn btn-secondary"
                onClick={() => handleTrigger('offline')}
                style={{ flexDirection: 'column', alignItems: 'flex-start', padding: '0.75rem', borderColor: 'rgba(56, 189, 248, 0.4)' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--accent-sky)', fontWeight: 700, fontSize: '0.85rem' }}>
                  <WifiOff size={16} />
                  <span>Simulate Signal Lost (&gt;5m)</span>
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textAlign: 'left', marginTop: 4 }}>
                  Cuts telemetry to trigger the 5-minute offline notification.
                </div>
              </button>

              <button 
                type="button" 
                className="btn btn-secondary"
                onClick={() => handleTrigger('reset')}
                style={{ flexDirection: 'column', alignItems: 'flex-start', padding: '0.75rem' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-primary)', fontWeight: 700, fontSize: '0.85rem' }}>
                  <RotateCcw size={16} />
                  <span>Reset Vehicle to Start</span>
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textAlign: 'left', marginTop: 4 }}>
                  Resets trajectory position back to route start.
                </div>
              </button>
            </div>
          </div>

          {/* Manual GPS POST Ingestion Form (Process 3.1 & 3.2 Testing) */}
          <div style={{ paddingTop: '1rem', borderTop: '1px solid var(--border-color)' }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '0.35rem' }}>
              Direct GPS Hardware Telemetry Ingestion (Process 3.1 & 3.2)
            </div>
            <p style={{ fontSize: '0.725rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
              Simulate an external GPS device posting telemetry directly to <code>/api/tracking/gps</code>
            </p>

            {manualSuccess && (
              <div style={{ fontSize: '0.75rem', color: '#34d399', marginBottom: '0.5rem' }}>
                {manualSuccess}
              </div>
            )}

            <form onSubmit={handleManualPost}>
              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.2fr 1fr auto', gap: '0.5rem', alignItems: 'end' }}>
                <div>
                  <label className="form-label" style={{ fontSize: '0.7rem' }}>Latitude</label>
                  <input 
                    type="number"
                    step="any"
                    className="form-input"
                    style={{ fontSize: '0.8rem' }}
                    value={manualGps.latitude}
                    onChange={(e) => setManualGps({ ...manualGps, latitude: e.target.value })}
                    required
                  />
                </div>

                <div>
                  <label className="form-label" style={{ fontSize: '0.7rem' }}>Longitude</label>
                  <input 
                    type="number"
                    step="any"
                    className="form-input"
                    style={{ fontSize: '0.8rem' }}
                    value={manualGps.longitude}
                    onChange={(e) => setManualGps({ ...manualGps, longitude: e.target.value })}
                    required
                  />
                </div>

                <div>
                  <label className="form-label" style={{ fontSize: '0.7rem' }}>Speed (km/h)</label>
                  <input 
                    type="number"
                    step="any"
                    className="form-input"
                    style={{ fontSize: '0.8rem' }}
                    value={manualGps.speed}
                    onChange={(e) => setManualGps({ ...manualGps, speed: e.target.value })}
                    required
                  />
                </div>

                <button type="submit" className="btn btn-primary" style={{ height: 38 }}>
                  <Send size={14} />
                  <span>Post</span>
                </button>
              </div>
            </form>
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}
