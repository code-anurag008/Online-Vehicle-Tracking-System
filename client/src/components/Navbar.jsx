import React, { useState, useEffect } from 'react';
import { 
  Navigation, 
  Truck, 
  MapPin, 
  History, 
  Bell, 
  FileText, 
  Users, 
  Radio, 
  Play, 
  Pause, 
  LogOut, 
  ShieldCheck, 
  User as UserIcon,
  Sliders,
  ChevronDown
} from 'lucide-react';
import api from '../services/api';

export default function Navbar({ 
  currentTab, 
  setCurrentTab, 
  user, 
  onLogout, 
  onOpenSimulator, 
  simRunning, 
  unreadAlertCount 
}) {
  const [profileOpen, setProfileOpen] = useState(false);

  return (
    <header className="navbar">
      {/* Brand */}
      <div className="navbar-brand">
        <div className="brand-icon">
          <Navigation size={20} />
        </div>
        <div>
          <span style={{ color: '#0f172a', fontWeight: 800 }}>Fleet</span>
          <span style={{ color: '#2563eb', fontWeight: 700 }}>Track</span>
          <span style={{ fontSize: '0.7rem', display: 'block', color: 'var(--text-muted)', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
            Online Vehicle Tracking System
          </span>
        </div>
      </div>

      {/* Main Tabs Navigation */}
      <nav className="nav-links">
        <button 
          className={`nav-tab-btn ${currentTab === 'live' ? 'active' : ''}`}
          onClick={() => setCurrentTab('live')}
          title="Live Map & Real-time Telematics (DFD 3.0)"
        >
          <Radio size={16} />
          <span>Live Tracking</span>
        </button>

        <button 
          className={`nav-tab-btn ${currentTab === 'vehicles' ? 'active' : ''}`}
          onClick={() => setCurrentTab('vehicles')}
          title="Fleet Inventory & Vehicle Details (DFD 2.0 & DFD 8.0)"
        >
          <Truck size={16} />
          <span>Vehicles</span>
        </button>

        <button 
          className={`nav-tab-btn ${currentTab === 'routes' ? 'active' : ''}`}
          onClick={() => setCurrentTab('routes')}
          title="Defined Routes & Waypoints (DFD 4.0)"
        >
          <MapPin size={16} />
          <span>Routes</span>
        </button>

        <button 
          className={`nav-tab-btn ${currentTab === 'history' ? 'active' : ''}`}
          onClick={() => setCurrentTab('history')}
          title="Past Vehicle Positions & Playback (DFD 5.0)"
        >
          <History size={16} />
          <span>History</span>
        </button>

        <button 
          className={`nav-tab-btn ${currentTab === 'alerts' ? 'active' : ''}`}
          onClick={() => setCurrentTab('alerts')}
          title="Alerts and Notifications (DFD 6.0)"
        >
          <div style={{ position: 'relative' }}>
            <Bell size={16} />
            {unreadAlertCount > 0 && (
              <span style={{
                position: 'absolute',
                top: -6,
                right: -8,
                background: '#f43f5e',
                color: '#fff',
                fontSize: '0.65rem',
                fontWeight: 800,
                borderRadius: '50%',
                width: 16,
                height: 16,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 0 6px #f43f5e'
              }}>
                {unreadAlertCount > 9 ? '9+' : unreadAlertCount}
              </span>
            )}
          </div>
          <span>Alerts</span>
        </button>

        <button 
          className={`nav-tab-btn ${currentTab === 'reports' ? 'active' : ''}`}
          onClick={() => setCurrentTab('reports')}
          title="Fleet Reports & Usage Analytics (DFD 7.0)"
        >
          <FileText size={16} />
          <span>Reports</span>
        </button>

        {user?.role === 'admin' && (
          <button 
            className={`nav-tab-btn ${currentTab === 'users' ? 'active' : ''}`}
            onClick={() => setCurrentTab('users')}
            title="User Management & Roles (DFD 1.0)"
          >
            <Users size={16} />
            <span>Users</span>
          </button>
        )}
      </nav>

      {/* Right Side Actions */}
      <div className="nav-right-actions">
        {/* Live Telemetry Indicator */}
        <div className="telemetry-pulse">
          <div className="pulse-dot"></div>
          <span>LIVE GPS</span>
        </div>

        {/* GPS Simulation Quick Action */}
        <button 
          className="btn btn-secondary btn-sm"
          onClick={onOpenSimulator}
          title="Simulate GPS telematics and inject test anomalies (overspeed, deviation, signal loss)"
          style={{ borderColor: simRunning ? 'rgba(56, 189, 248, 0.4)' : 'var(--border-color)' }}
        >
          <Sliders size={14} color="var(--accent-sky)" />
          <span>GPS Simulator</span>
          <span style={{ 
            width: 6, 
            height: 6, 
            borderRadius: '50%', 
            background: simRunning ? '#10b981' : '#64748b',
            display: 'inline-block',
            marginLeft: 4
          }} />
        </button>

        {/* User Role Card */}
        <div style={{ position: 'relative' }}>
          <button 
            className="user-badge" 
            onClick={() => setProfileOpen(!profileOpen)}
            style={{ background: '#ffffff', border: '1px solid var(--border-color)', cursor: 'pointer', color: 'var(--text-primary)' }}
          >
            {user?.role === 'admin' ? (
              <ShieldCheck size={16} color="#c084fc" />
            ) : (
              <UserIcon size={16} color="var(--accent-sky)" />
            )}
            <div style={{ textAlign: 'left', lineHeight: 1.1 }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 600 }}>{user?.name || 'Operator'}</div>
              <span className={`role-tag ${user?.role === 'admin' ? 'role-admin' : 'role-user'}`}>
                {user?.role || 'user'}
              </span>
            </div>
            <ChevronDown size={14} color="var(--text-muted)" />
          </button>

          {profileOpen && (
            <div style={{
              position: 'absolute',
              right: 0,
              top: '115%',
              width: 200,
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              borderRadius: 8,
              boxShadow: 'var(--shadow-lg)',
              padding: '0.5rem',
              zIndex: 1100
            }}>
              <div style={{ padding: '0.5rem', borderBottom: '1px solid var(--border-color)', marginBottom: '0.5rem' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Signed in as</div>
                <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#fff', wordBreak: 'break-all' }}>{user?.email}</div>
              </div>
              <button 
                className="btn btn-danger btn-sm" 
                style={{ width: '100%', justifyContent: 'flex-start' }}
                onClick={() => {
                  setProfileOpen(false);
                  onLogout();
                }}
              >
                <LogOut size={14} />
                <span>Log Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
