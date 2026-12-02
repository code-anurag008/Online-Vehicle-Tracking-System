import { staticBackend } from './staticBackend';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export const IS_STATIC_MODE =
  import.meta.env.VITE_STATIC_MODE === 'true' ||
  (typeof window !== 'undefined' && window.location.hostname.endsWith('github.io'));

class ApiService {
  getToken() {
    return localStorage.getItem('token');
  }

  setToken(token) {
    if (token) {
      localStorage.setItem('token', token);
    } else {
      localStorage.removeItem('token');
    }
  }

  getUser() {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  }

  setUser(user) {
    if (user) {
      localStorage.setItem('user', JSON.stringify(user));
    } else {
      localStorage.removeItem('user');
    }
  }

  clearSession() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }

  async request(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    const token = this.getToken();

    const headers = {
      'Content-Type': 'application/json',
      ...options.headers
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers
      });

      if (response.status === 401) {
        this.clearSession();
        window.dispatchEvent(new Event('auth-expired'));
      }

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.error || `HTTP ${response.status}: Request failed`);
      }

      return data;
    } catch (err) {
      throw err;
    }
  }

  // --- Auth Endpoints ---
  async login(email, password) {
    const data = await this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    this.setToken(data.token);
    this.setUser(data.user);
    return data;
  }

  async getMe() {
    return this.request('/auth/me');
  }

  // --- User Management (Admin Only) ---
  async getUsers() {
    if (IS_STATIC_MODE) return staticBackend.getUsers();
    return this.request('/users');
  }

  async createUser(userData) {
    if (IS_STATIC_MODE) return staticBackend.createUser(userData);
    return this.request('/users', {
      method: 'POST',
      body: JSON.stringify(userData)
    });
  }

  async updateUser(id, userData) {
    if (IS_STATIC_MODE) return staticBackend.updateUser(id, userData);
    return this.request(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(userData)
    });
  }

  async deleteUser(id) {
    if (IS_STATIC_MODE) return staticBackend.deleteUser(id);
    return this.request(`/users/${id}`, {
      method: 'DELETE'
    });
  }

  // --- Vehicle Management & Search/Filter ---
  async getVehicles(filters = {}) {
    if (IS_STATIC_MODE) return staticBackend.getVehicles(filters);
    const params = new URLSearchParams();
    if (filters.search) params.append('search', filters.search);
    if (filters.status && filters.status !== 'All') params.append('status', filters.status);
    if (filters.type && filters.type !== 'All') params.append('type', filters.type);
    
    const query = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/vehicles${query}`);
  }

  async getVehicle(id) {
    if (IS_STATIC_MODE) return staticBackend.getVehicle(id);
    return this.request(`/vehicles/${id}`);
  }

  async createVehicle(vehicleData) {
    if (IS_STATIC_MODE) return staticBackend.createVehicle(vehicleData);
    return this.request('/vehicles', {
      method: 'POST',
      body: JSON.stringify(vehicleData)
    });
  }

  async updateVehicle(id, vehicleData) {
    if (IS_STATIC_MODE) return staticBackend.updateVehicle(id, vehicleData);
    return this.request(`/vehicles/${id}`, {
      method: 'PUT',
      body: JSON.stringify(vehicleData)
    });
  }

  async deleteVehicle(id) {
    if (IS_STATIC_MODE) return staticBackend.deleteVehicle(id);
    return this.request(`/vehicles/${id}`, {
      method: 'DELETE'
    });
  }

  // --- Live Vehicle Tracking & History ---
  async getLiveTracking() {
    if (IS_STATIC_MODE) return staticBackend.getLiveTracking();
    return this.request('/tracking/live');
  }

  async getTrackingHistory(vehicleId, startDate, endDate) {
    if (IS_STATIC_MODE) return staticBackend.getTrackingHistory(vehicleId, startDate, endDate);
    const params = new URLSearchParams({ vehicleId });
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    return this.request(`/tracking/history?${params.toString()}`);
  }

  async ingestGps(gpsPayload) {
    if (IS_STATIC_MODE) return staticBackend.ingestGps(gpsPayload);
    return this.request('/tracking/gps', {
      method: 'POST',
      body: JSON.stringify(gpsPayload)
    });
  }

  // --- Route Management ---
  async getRoutes() {
    if (IS_STATIC_MODE) return staticBackend.getRoutes();
    return this.request('/routes');
  }

  async createRoute(routeData) {
    if (IS_STATIC_MODE) return staticBackend.createRoute(routeData);
    return this.request('/routes', {
      method: 'POST',
      body: JSON.stringify(routeData)
    });
  }

  async updateRoute(id, routeData) {
    if (IS_STATIC_MODE) return staticBackend.updateRoute(id, routeData);
    return this.request(`/routes/${id}`, {
      method: 'PUT',
      body: JSON.stringify(routeData)
    });
  }

  async deleteRoute(id) {
    if (IS_STATIC_MODE) return staticBackend.deleteRoute(id);
    return this.request(`/routes/${id}`, {
      method: 'DELETE'
    });
  }

  // --- Alerts & Notifications ---
  async getAlerts(filters = {}) {
    if (IS_STATIC_MODE) return staticBackend.getAlerts(filters);
    const params = new URLSearchParams();
    if (filters.vehicleId) params.append('vehicleId', filters.vehicleId);
    if (filters.alertType) params.append('alertType', filters.alertType);
    if (filters.unreadOnly) params.append('unreadOnly', 'true');
    const query = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/alerts${query}`);
  }

  async markAlertRead(id) {
    if (IS_STATIC_MODE) return staticBackend.markAlertRead(id);
    return this.request(`/alerts/${id}/read`, { method: 'PUT' });
  }

  async markAllAlertsRead() {
    if (IS_STATIC_MODE) return staticBackend.markAllAlertsRead();
    return this.request('/alerts/mark-all-read', { method: 'POST' });
  }

  async deleteAlert(id) {
    if (IS_STATIC_MODE) return staticBackend.deleteAlert(id);
    return this.request(`/alerts/${id}`, { method: 'DELETE' });
  }

  // --- Reports ---
  async getReportSummary() {
    if (IS_STATIC_MODE) return staticBackend.getReportSummary();
    return this.request('/reports/summary');
  }

  async generateReport(reportType, vehicleId, startDate, endDate) {
    if (IS_STATIC_MODE) return staticBackend.generateReport(reportType, vehicleId, startDate, endDate);
    const params = new URLSearchParams({ reportType });
    if (vehicleId) params.append('vehicleId', vehicleId);
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    return this.request(`/reports/generate?${params.toString()}`);
  }

  getExportCsvUrl(reportType, vehicleId, startDate, endDate) {
    const params = new URLSearchParams({ reportType });
    if (vehicleId) params.append('vehicleId', vehicleId);
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    return `${API_BASE_URL}/reports/export-csv?${params.toString()}`;
  }

  // --- GPS Simulator Controls ---
  async getSimulatorStatus() {
    if (IS_STATIC_MODE) return staticBackend.getSimulatorStatus();
    return this.request('/simulator/status');
  }

  async toggleSimulator() {
    if (IS_STATIC_MODE) return staticBackend.toggleSimulator();
    return this.request('/simulator/toggle', { method: 'POST' });
  }

  async triggerAnomaly(type, vehicleId) {
    if (IS_STATIC_MODE) return staticBackend.triggerAnomaly(type, vehicleId);
    return this.request('/simulator/trigger', {
      method: 'POST',
      body: JSON.stringify({ type, vehicleId })
    });
  }
}

export const api = new ApiService();
export default api;
