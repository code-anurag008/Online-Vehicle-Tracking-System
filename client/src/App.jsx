import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import LoginModal from './components/LoginModal';
import LiveTrackingTab from './components/LiveTrackingTab';
import VehicleManagementTab from './components/VehicleManagementTab';
import RouteManagementTab from './components/RouteManagementTab';
import TrackingHistoryTab from './components/TrackingHistoryTab';
import AlertsTab from './components/AlertsTab';
import ReportsTab from './components/ReportsTab';
import UserManagementTab from './components/UserManagementTab';
import SimulatorModal from './components/SimulatorModal';
import api, { IS_STATIC_MODE } from './services/api';

const STATIC_ADMIN_USER = { id: 1, name: 'System Administrator', email: 'admin@fleet.com', role: 'admin' };

export default function App() {
  const [user, setUser] = useState(IS_STATIC_MODE ? STATIC_ADMIN_USER : api.getUser());
  const [currentTab, setCurrentTab] = useState('live');
  const [selectedHistoryVehicleId, setSelectedHistoryVehicleId] = useState(null);
  const [showSimulator, setShowSimulator] = useState(false);
  const [simRunning, setSimRunning] = useState(true);
  const [unreadAlertCount, setUnreadAlertCount] = useState(0);
  const [alertRefreshKey, setAlertRefreshKey] = useState(0);

  // Check auth session
  useEffect(() => {
    if (api.getToken()) {
      api.getMe()
        .then(res => setUser(res.user))
        .catch(() => {
          api.clearSession();
          setUser(null);
        });
    }

    // Check simulator status
    api.getSimulatorStatus()
      .then(res => setSimRunning(res.isRunning))
      .catch(() => {});

    // Listen for auth-expired event
    const handleExpired = () => setUser(null);
    window.addEventListener('auth-expired', handleExpired);
    return () => window.removeEventListener('auth-expired', handleExpired);
  }, []);

  // Poll unread alert count
  const updateAlertCount = async () => {
    if (!user) return;
    try {
      const data = await api.getAlerts();
      setUnreadAlertCount(data.counts?.unread || 0);
    } catch (err) {}
  };

  useEffect(() => {
    updateAlertCount();
    const interval = setInterval(updateAlertCount, 3000);
    return () => clearInterval(interval);
  }, [user]);

  const handleAlertsChanged = () => {
    updateAlertCount();
    setAlertRefreshKey(k => k + 1);
  };

  const handleLogout = () => {
    if (IS_STATIC_MODE) return;
    api.clearSession();
    setUser(null);
    setCurrentTab('live');
  };

  const handleToggleSim = async () => {
    try {
      const res = await api.toggleSimulator();
      setSimRunning(res.isRunning);
    } catch (err) {
      console.error(err);
    }
  };

  const handleJumpToHistory = (vehicleId) => {
    setSelectedHistoryVehicleId(vehicleId);
    setCurrentTab('history');
  };

  const handleJumpToTrack = (vehicleId) => {
    setCurrentTab('live');
  };

  // If not authenticated, show professional login view
  if (!user) {
    return <LoginModal onLoginSuccess={(u) => setUser(u)} />;
  }

  return (
    <div className="app-container">
      <Navbar 
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        user={user}
        onLogout={handleLogout}
        onOpenSimulator={() => setShowSimulator(true)}
        simRunning={simRunning}
        unreadAlertCount={unreadAlertCount}
      />

      <main className="main-content">
        {currentTab === 'live' && (
          <LiveTrackingTab onSelectHistoryVehicle={handleJumpToHistory} />
        )}

        {currentTab === 'vehicles' && (
          <VehicleManagementTab user={user} onTrackVehicle={handleJumpToTrack} />
        )}

        {currentTab === 'routes' && (
          <RouteManagementTab user={user} />
        )}

        {currentTab === 'history' && (
          <TrackingHistoryTab initialVehicleId={selectedHistoryVehicleId} />
        )}

        {currentTab === 'alerts' && (
          <AlertsTab
            onTrackVehicle={handleJumpToTrack}
            onAlertsUpdated={(cnt) => setUnreadAlertCount(cnt)}
            refreshKey={alertRefreshKey}
          />
        )}

        {currentTab === 'reports' && (
          <ReportsTab />
        )}

        {currentTab === 'users' && user.role === 'admin' && (
          <UserManagementTab currentUser={user} />
        )}
      </main>

      {/* GPS Simulator Modal */}
      <SimulatorModal 
        isOpen={showSimulator}
        onClose={() => setShowSimulator(false)}
        simRunning={simRunning}
        onToggleSim={handleToggleSim}
        onAlertsChanged={handleAlertsChanged}
      />
    </div>
  );
}
