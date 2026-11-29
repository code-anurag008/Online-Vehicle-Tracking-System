import React, { useState } from 'react';
import { Navigation, Lock, Mail, ShieldAlert, CheckCircle, ArrowRight } from 'lucide-react';
import api from '../services/api';

export default function LoginModal({ onLoginSuccess }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please provide both email and password.');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const res = await api.login(email, password);
      onLoginSuccess(res.user);
    } catch (err) {
      setError(err.message || 'Login failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickFill = (role) => {
    if (role === 'admin') {
      setEmail('admin@fleet.com');
      setPassword('admin123');
    } else {
      setEmail('operator@fleet.com');
      setPassword('user123');
    }
    setError(null);
  };

  return (
    <div className="modal-overlay" style={{ background: 'radial-gradient(circle at center, #131c31 0%, #070b14 100%)' }}>
      <div className="modal-content" style={{ maxWidth: 460, border: '1px solid rgba(56, 189, 248, 0.25)', boxShadow: '0 20px 50px rgba(0, 0, 0, 0.8), var(--shadow-glow)' }}>
        <div style={{ textAlign: 'center', padding: '2rem 2rem 1.25rem' }}>
          <div style={{
            width: 52,
            height: 52,
            background: 'linear-gradient(135deg, #0ea5e9, #2563eb)',
            borderRadius: 12,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            marginBottom: '1rem',
            boxShadow: '0 0 25px rgba(14, 165, 233, 0.5)'
          }}>
            <Navigation size={28} />
          </div>
          <h2 style={{ fontSize: '1.45rem', fontWeight: 800, color: '#fff', letterSpacing: '-0.02em' }}>
            Online Vehicle Tracking System
          </h2>
          <p style={{ fontSize: '0.825rem', color: 'var(--text-secondary)', marginTop: '0.35rem' }}>
            Enterprise Fleet Telematics & GPS Live Monitoring
          </p>
        </div>

        <div className="modal-body" style={{ padding: '0 2rem 1.5rem' }}>
          {error && (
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
              marginBottom: '1.25rem'
            }}>
              <ShieldAlert size={16} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <div style={{ position: 'relative' }}>
                <Mail size={16} style={{ position: 'absolute', left: 12, top: 12, color: 'var(--text-muted)' }} />
                <input 
                  type="email"
                  className="form-input"
                  style={{ paddingLeft: 38 }}
                  placeholder="name@fleet.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoFocus
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <div style={{ position: 'relative' }}>
                <Lock size={16} style={{ position: 'absolute', left: 12, top: 12, color: 'var(--text-muted)' }} />
                <input 
                  type="password"
                  className="form-input"
                  style={{ paddingLeft: 38 }}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            <button 
              type="submit" 
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '0.5rem', padding: '0.75rem', fontWeight: 600 }}
              disabled={loading}
            >
              {loading ? 'Authenticating...' : 'Sign In to Dashboard'}
              <ArrowRight size={16} />
            </button>
          </form>

          {/* Demo Quick-Fill Credentials */}
          <div style={{ marginTop: '1.5rem', paddingTop: '1.25rem', borderTop: '1px solid var(--border-color)' }}>
            <div style={{ fontSize: '0.725rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.65rem', textAlign: 'center', fontWeight: 600 }}>
              Quick Demo Accounts
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
              <button 
                type="button" 
                className="btn btn-secondary btn-sm"
                onClick={() => handleQuickFill('admin')}
                style={{ flexDirection: 'column', alignItems: 'flex-start', padding: '0.65rem' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#c084fc', fontWeight: 700, fontSize: '0.775rem' }}>
                  <span className="role-tag role-admin">ADMIN</span>
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>admin@fleet.com</div>
              </button>

              <button 
                type="button" 
                className="btn btn-secondary btn-sm"
                onClick={() => handleQuickFill('user')}
                style={{ flexDirection: 'column', alignItems: 'flex-start', padding: '0.65rem' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--accent-sky)', fontWeight: 700, fontSize: '0.775rem' }}>
                  <span className="role-tag role-user">OPERATOR</span>
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>operator@fleet.com</div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
