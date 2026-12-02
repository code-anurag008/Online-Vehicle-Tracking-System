// In-browser localStorage backend & 10-second GPS simulator for static GitHub Pages deployment

const STORAGE_KEY = 'ovts_static_db_v2';

function getDistanceInMeters(lat1, lon1, lat2, lon2) {
  const R = 6371e3;
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
  const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function calculateHeading(lat1, lon1, lat2, lon2) {
  const y = Math.sin(((lon2 - lon1) * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180);
  const x =
    Math.cos((lat1 * Math.PI) / 180) * Math.sin((lat2 * Math.PI) / 180) -
    Math.sin((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.cos(((lon2 - lon1) * Math.PI) / 180);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

function seedData() {
  const now = Date.now();
  const fmt = (ms) => new Date(ms).toISOString().replace('T', ' ').substring(0, 19);

  const routes = [
    {
      id: 1,
      name: 'Sector V to Techno Main Salt Lake',
      vehicle_id: 1,
      origin: 'College More, Sector V',
      destination: 'Techno Main Salt Lake, Kolkata',
      waypoints: [
        { name: 'College More, Sector V', lat: 22.5735, lng: 88.4331 },
        { name: 'Sector V Ring Rd', lat: 22.5743, lng: 88.4322 },
        { name: 'Wipro More, Sector V', lat: 22.5753, lng: 88.4311 },
        { name: 'Webel More, Sector V', lat: 22.5755, lng: 88.4292 },
        { name: 'Techno Main Salt Lake', lat: 22.5757, lng: 88.4274 },
      ],
      route_tolerance_meters: 200,
    },
    {
      id: 2,
      name: 'Karunamoyee to City Centre Salt Lake',
      vehicle_id: 2,
      origin: 'Karunamoyee Bus Stand',
      destination: 'City Centre, Salt Lake',
      waypoints: [
        { name: 'Karunamoyee Bus Stand', lat: 22.5838, lng: 88.4193 },
        { name: 'Salt Lake Main Rd', lat: 22.5846, lng: 88.4171 },
        { name: 'Central Park Metro', lat: 22.5855, lng: 88.4150 },
        { name: 'City Centre Approach Rd', lat: 22.5873, lng: 88.4120 },
        { name: 'City Centre, Salt Lake', lat: 22.5892, lng: 88.4090 },
      ],
      route_tolerance_meters: 200,
    },
  ];

  const trackingHistory = [];
  let histId = 1;

  for (const r of routes) {
    const pts = r.waypoints;
    const totalSteps = (pts.length - 1) * 10;
    let prevLat = pts[0].lat;
    let prevLng = pts[0].lng;
    let lastHeading = 0;

    for (let step = 0; step <= totalSteps; step++) {
      const seg = Math.min(Math.floor(step / 10), pts.length - 2);
      const frac = step === totalSteps ? 1 : (step % 10) / 10;
      const p1 = pts[seg];
      const p2 = pts[seg + 1];
      const lat = p1.lat + (p2.lat - p1.lat) * frac;
      const lng = p1.lng + (p2.lng - p1.lng) * frac;
      const speed = Math.max(18, 42 + Math.sin(step * 0.5) * 18);
      const heading = lat !== prevLat || lng !== prevLng ? calculateHeading(prevLat, prevLng, lat, lng) : lastHeading;
      trackingHistory.push({
        id: histId++,
        vehicle_id: r.vehicle_id,
        latitude: lat,
        longitude: lng,
        speed,
        status: 'Moving',
        heading,
        timestamp: fmt(now - (totalSteps - step) * 10000),
      });
      prevLat = lat;
      prevLng = lng;
      lastHeading = heading;
    }
  }

  const last1 = trackingHistory.filter((h) => h.vehicle_id === 1).slice(-1)[0];
  const last2 = trackingHistory.filter((h) => h.vehicle_id === 2).slice(-1)[0];

  const vehicles = [
    {
      id: 1,
      reg_no: 'WB-02-TR-1001',
      type: 'Truck',
      driver_name: 'Aarya Raj',
      driver_phone: '+91 98300 11223',
      status: 'Moving',
      speed_threshold: 70,
      current_latitude: last1.latitude,
      current_longitude: last1.longitude,
      current_speed: last1.speed,
      heading: last1.heading,
      last_updated: last1.timestamp,
    },
    {
      id: 2,
      reg_no: 'WB-06-VN-2042',
      type: 'Van',
      driver_name: 'Anurag Kumar',
      driver_phone: '+91 98300 44556',
      status: 'Moving',
      speed_threshold: 65,
      current_latitude: last2.latitude,
      current_longitude: last2.longitude,
      current_speed: last2.speed,
      heading: last2.heading,
      last_updated: last2.timestamp,
    },
    {
      id: 3,
      reg_no: 'WB-10-CR-3089',
      type: 'Car',
      driver_name: 'Deepak Kumar',
      driver_phone: '+91 98300 77889',
      status: 'Maintenance',
      speed_threshold: 80,
      current_latitude: 22.5555,
      current_longitude: 88.3513,
      current_speed: 0,
      heading: 0,
      last_updated: fmt(now),
    },
    {
      id: 4,
      reg_no: 'WB-14-BS-4055',
      type: 'Bus',
      driver_name: 'Suman Das',
      driver_phone: '+91 98300 99001',
      status: 'Inactive',
      speed_threshold: 60,
      current_latitude: 22.5819,
      current_longitude: 88.4655,
      current_speed: 0,
      heading: 0,
      last_updated: fmt(now),
    },
  ];

  const alerts = [
    {
      id: 1,
      vehicle_id: 2,
      alert_type: 'Overspeed',
      message: 'Vehicle WB-06-VN-2042 exceeded speed threshold! Driving at 74.5 km/h (Limit: 65 km/h)',
      latitude: last2.latitude,
      longitude: last2.longitude,
      speed: 74.5,
      severity: 'critical',
      is_read: 0,
      created_at: fmt(now - 60000),
    },
  ];

  const users = [
    { id: 1, name: 'System Administrator', email: 'admin@fleet.com', role: 'admin', is_active: 1 },
    { id: 2, name: 'Operations Operator', email: 'operator@fleet.com', role: 'user', is_active: 1 },
  ];

  return { vehicles, routes, trackingHistory, alerts, users, nextId: { vehicle: 5, route: 3, alert: 2, history: histId, user: 3 } };
}

function loadDb() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  const initial = seedData();
  saveDb(initial);
  return initial;
}

function saveDb(db) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {}
}

// In-browser 10-second simulator state
let simRunning = true;
let simTimer = null;
const simStates = new Map();

function ensureSimStarted() {
  if (simTimer) return;
  simTimer = setInterval(() => {
    if (simRunning) tickSimulator();
  }, 10000);
}

function processGps(db, { vehicle_id, latitude, longitude, speed }) {
  const vId = parseInt(vehicle_id, 10);
  const v = db.vehicles.find((item) => item.id === vId);
  if (!v) throw new Error('Vehicle not found');
  const lat = parseFloat(latitude);
  const lng = parseFloat(longitude);
  const spd = parseFloat(speed);
  const ts = new Date().toISOString().replace('T', ' ').substring(0, 19);
  const heading =
    v.current_latitude && v.current_longitude && getDistanceInMeters(v.current_latitude, v.current_longitude, lat, lng) > 2
      ? calculateHeading(v.current_latitude, v.current_longitude, lat, lng)
      : v.heading || 0;
  const status = spd > 3 ? 'Moving' : 'Stopped';

  v.current_latitude = lat;
  v.current_longitude = lng;
  v.current_speed = spd;
  v.heading = heading;
  v.status = status;
  v.last_updated = ts;

  db.trackingHistory.push({
    id: db.nextId.history++,
    vehicle_id: vId,
    latitude: lat,
    longitude: lng,
    speed: spd,
    status,
    heading,
    timestamp: ts,
  });

  if (db.trackingHistory.length > 1000) {
    db.trackingHistory = db.trackingHistory.slice(-1000);
  }

  if (spd > (v.speed_threshold || 70)) {
    db.alerts.unshift({
      id: db.nextId.alert++,
      vehicle_id: vId,
      alert_type: 'Overspeed',
      message: `Vehicle ${v.reg_no} exceeded speed threshold! Driving at ${spd.toFixed(1)} km/h (Limit: ${v.speed_threshold} km/h)`,
      latitude: lat,
      longitude: lng,
      speed: spd,
      severity: 'critical',
      is_read: 0,
      created_at: ts,
    });
  }

  return { success: true, vehicle_id: vId, reg_no: v.reg_no, latitude: lat, longitude: lng, speed: spd, status, heading, timestamp: ts };
}

function tickSimulator() {
  const db = loadDb();
  for (const v of db.vehicles) {
    if (v.status === 'Inactive' || v.status === 'Maintenance') continue;
    let state = simStates.get(v.id);
    if (!state) {
      state = { stepIndex: 0, direction: 1, speedModifier: 1.0, deviationOffset: 0, offline: false };
      simStates.set(v.id, state);
    }
    if (state.offline) continue;

    const route = db.routes.find((r) => Number(r.vehicle_id) === v.id);
    if (!route || !Array.isArray(route.waypoints) || route.waypoints.length < 2) continue;

    const pts = route.waypoints;
    const totalSteps = (pts.length - 1) * 10;
    state.stepIndex += state.direction;
    if (state.stepIndex >= totalSteps) {
      state.direction = -1;
      state.stepIndex = totalSteps - 1;
    } else if (state.stepIndex <= 0) {
      state.direction = 1;
      state.stepIndex = 0;
    }

    const seg = Math.floor(state.stepIndex / 10);
    const frac = (state.stepIndex % 10) / 10;
    const p1 = pts[seg];
    const p2 = pts[Math.min(seg + 1, pts.length - 1)];
    const lat = p1.lat + (p2.lat - p1.lat) * frac + state.deviationOffset;
    const lng = p1.lng + (p2.lng - p1.lng) * frac + state.deviationOffset * 1.2;
    const speed = Math.max(15, (45 + Math.sin(state.stepIndex * 0.5) * 20) * state.speedModifier);

    processGps(db, { vehicle_id: v.id, latitude: lat, longitude: lng, speed });
  }
  saveDb(db);
}

ensureSimStarted();

export const staticBackend = {
  async getUsers() {
    return loadDb().users;
  },
  async createUser(data) {
    const db = loadDb();
    const user = { id: db.nextId.user++, ...data, is_active: 1 };
    db.users.push(user);
    saveDb(db);
    return user;
  },
  async updateUser(id, data) {
    const db = loadDb();
    const idx = db.users.findIndex((u) => u.id === Number(id));
    if (idx !== -1) db.users[idx] = { ...db.users[idx], ...data };
    saveDb(db);
    return db.users[idx];
  },
  async deleteUser(id) {
    const db = loadDb();
    db.users = db.users.filter((u) => u.id !== Number(id));
    saveDb(db);
    return { message: 'User deleted' };
  },

  async getVehicles(filters = {}) {
    let list = loadDb().vehicles;
    if (filters.search) {
      const q = filters.search.toLowerCase();
      list = list.filter((v) => v.reg_no.toLowerCase().includes(q) || v.driver_name.toLowerCase().includes(q));
    }
    if (filters.status && filters.status !== 'All') list = list.filter((v) => v.status === filters.status);
    if (filters.type && filters.type !== 'All') list = list.filter((v) => v.type === filters.type);
    return list;
  },
  async getVehicle(id) {
    return loadDb().vehicles.find((v) => v.id === Number(id));
  },
  async createVehicle(data) {
    const db = loadDb();
    const v = {
      id: db.nextId.vehicle++,
      reg_no: data.reg_no,
      type: data.type || 'Truck',
      driver_name: data.driver_name,
      driver_phone: data.driver_phone || '',
      status: data.status || 'Active',
      speed_threshold: Number(data.speed_threshold) || 70,
      current_latitude: 22.5726,
      current_longitude: 88.3639,
      current_speed: 0,
      heading: 0,
      last_updated: new Date().toISOString().replace('T', ' ').substring(0, 19),
    };
    db.vehicles.push(v);
    saveDb(db);
    return v;
  },
  async updateVehicle(id, data) {
    const db = loadDb();
    const idx = db.vehicles.findIndex((v) => v.id === Number(id));
    if (idx !== -1) db.vehicles[idx] = { ...db.vehicles[idx], ...data };
    saveDb(db);
    return db.vehicles[idx];
  },
  async deleteVehicle(id) {
    const db = loadDb();
    db.vehicles = db.vehicles.filter((v) => v.id !== Number(id));
    saveDb(db);
    return { message: 'Vehicle deleted' };
  },

  async getLiveTracking() {
    const db = loadDb();
    return db.vehicles.map((v) => {
      const r = db.routes.find((rt) => Number(rt.vehicle_id) === v.id);
      return {
        ...v,
        route_name: r ? r.name : null,
        origin: r ? r.origin : null,
        destination: r ? r.destination : null,
        waypoints: r ? r.waypoints : [],
        route_tolerance_meters: r ? r.route_tolerance_meters : 200,
      };
    });
  },

  async getTrackingHistory(vehicleId, startDate, endDate) {
    const db = loadDb();
    const vId = Number(vehicleId);
    const vehicle = db.vehicles.find((v) => v.id === vId);
    let points = db.trackingHistory.filter((p) => p.vehicle_id === vId);
    if (startDate) points = points.filter((p) => p.timestamp >= `${startDate} 00:00:00`);
    if (endDate) points = points.filter((p) => p.timestamp <= `${endDate} 23:59:59`);

    let totalDist = 0;
    let maxSpeed = 0;
    let speedSum = 0;
    points.forEach((p, i) => {
      if (p.speed > maxSpeed) maxSpeed = p.speed;
      speedSum += p.speed;
      if (i > 0) totalDist += getDistanceInMeters(points[i - 1].latitude, points[i - 1].longitude, p.latitude, p.longitude);
    });

    return {
      vehicle,
      metrics: {
        totalPoints: points.length,
        totalDistanceKm: parseFloat((totalDist / 1000).toFixed(2)),
        maxSpeed: parseFloat(maxSpeed.toFixed(1)),
        avgSpeed: points.length ? parseFloat((speedSum / points.length).toFixed(1)) : 0,
        startTime: points.length ? points[0].timestamp : null,
        endTime: points.length ? points[points.length - 1].timestamp : null,
      },
      points,
    };
  },

  async ingestGps(payload) {
    const db = loadDb();
    const res = processGps(db, payload);
    saveDb(db);
    return res;
  },

  async getRoutes() {
    const db = loadDb();
    return db.routes.map((r) => {
      const v = db.vehicles.find((veh) => veh.id === Number(r.vehicle_id));
      return { ...r, reg_no: v ? v.reg_no : null, driver_name: v ? v.driver_name : null };
    });
  },
  async createRoute(data) {
    const db = loadDb();
    const route = {
      id: db.nextId.route++,
      ...data,
      waypoints: typeof data.waypoints === 'string' ? JSON.parse(data.waypoints) : data.waypoints || [],
    };
    db.routes.push(route);
    saveDb(db);
    return route;
  },
  async updateRoute(id, data) {
    const db = loadDb();
    const idx = db.routes.findIndex((r) => r.id === Number(id));
    if (idx !== -1) {
      db.routes[idx] = {
        ...db.routes[idx],
        ...data,
        waypoints: typeof data.waypoints === 'string' ? JSON.parse(data.waypoints) : data.waypoints ?? db.routes[idx].waypoints,
      };
    }
    saveDb(db);
    return db.routes[idx];
  },
  async deleteRoute(id) {
    const db = loadDb();
    db.routes = db.routes.filter((r) => r.id !== Number(id));
    saveDb(db);
    return { message: 'Route deleted' };
  },

  async getAlerts(filters = {}) {
    const db = loadDb();
    let list = db.alerts.map((a) => {
      const v = db.vehicles.find((veh) => veh.id === a.vehicle_id);
      return { ...a, reg_no: v?.reg_no, vehicle_type: v?.type, driver_name: v?.driver_name };
    });
    if (filters.vehicleId) list = list.filter((a) => a.vehicle_id === Number(filters.vehicleId));
    if (filters.alertType && filters.alertType !== 'All') list = list.filter((a) => a.alert_type === filters.alertType);
    if (filters.unreadOnly) list = list.filter((a) => a.is_read === 0);

    return {
      alerts: list,
      counts: {
        total: db.alerts.length,
        unread: db.alerts.filter((a) => a.is_read === 0).length,
        overspeed: db.alerts.filter((a) => a.alert_type === 'Overspeed').length,
        deviation: db.alerts.filter((a) => a.alert_type === 'Route Deviation').length,
        offline: db.alerts.filter((a) => a.alert_type === 'Offline / No Tracking').length,
      },
    };
  },
  async markAlertRead(id) {
    const db = loadDb();
    const a = db.alerts.find((item) => item.id === Number(id));
    if (a) a.is_read = 1;
    saveDb(db);
    return { message: 'Alert marked as read.' };
  },
  async markAllAlertsRead() {
    const db = loadDb();
    db.alerts.forEach((a) => (a.is_read = 1));
    saveDb(db);
    return { message: 'All alerts marked as read.' };
  },
  async deleteAlert(id) {
    const db = loadDb();
    db.alerts = db.alerts.filter((a) => a.id !== Number(id));
    saveDb(db);
    return { message: 'Alert removed.' };
  },

  async getReportSummary() {
    const db = loadDb();
    return {
      totalVehicles: db.vehicles.length,
      movingVehicles: db.vehicles.filter((v) => v.status === 'Moving').length,
      stoppedVehicles: db.vehicles.filter((v) => v.status === 'Stopped').length,
      maintenanceVehicles: db.vehicles.filter((v) => v.status === 'Maintenance').length,
      inactiveVehicles: db.vehicles.filter((v) => v.status === 'Inactive').length,
      totalRoutes: db.routes.length,
      totalAlerts: db.alerts.length,
      activeAlerts: db.alerts.filter((a) => a.is_read === 0).length,
    };
  },
  async generateReport(reportType, vehicleId) {
    const db = loadDb();
    const vId = vehicleId && vehicleId !== 'All' ? Number(vehicleId) : null;
    if (reportType === 'alerts') {
      const list = (vId ? db.alerts.filter((a) => a.vehicle_id === vId) : db.alerts).map((a) => {
        const v = db.vehicles.find((veh) => veh.id === a.vehicle_id);
        return { ...a, reg_no: v?.reg_no, driver_name: v?.driver_name };
      });
      return { reportType: 'alerts', generatedAt: new Date().toISOString(), data: list };
    }
    const targetVehicles = vId ? db.vehicles.filter((v) => v.id === vId) : db.vehicles;
    const data = targetVehicles.map((v) => {
      const pts = db.trackingHistory.filter((p) => p.vehicle_id === v.id);
      let dist = 0;
      let maxSpeed = 0;
      let sum = 0;
      pts.forEach((p, i) => {
        if (p.speed > maxSpeed) maxSpeed = p.speed;
        sum += p.speed;
        if (i > 0) dist += getDistanceInMeters(pts[i - 1].latitude, pts[i - 1].longitude, p.latitude, p.longitude);
      });
      return {
        id: v.id,
        reg_no: v.reg_no,
        type: v.type,
        driver_name: v.driver_name,
        current_status: v.status,
        total_points: pts.length,
        distance_km: parseFloat((dist / 1000).toFixed(2)),
        max_speed_kmh: parseFloat(maxSpeed.toFixed(1)),
        avg_speed_kmh: pts.length ? parseFloat((sum / pts.length).toFixed(1)) : 0,
        moving_hours: parseFloat(((pts.length * 10) / 3600).toFixed(2)),
        total_alerts: db.alerts.filter((a) => a.vehicle_id === v.id).length,
      };
    });
    return { reportType: reportType || 'usage', generatedAt: new Date().toISOString(), data };
  },

  async getSimulatorStatus() {
    return { isRunning: simRunning, intervalMs: 10000 };
  },
  async toggleSimulator() {
    simRunning = !simRunning;
    return { isRunning: simRunning, message: simRunning ? 'GPS Simulation started' : 'GPS Simulation paused' };
  },
  async triggerAnomaly(type, vehicleId) {
    const vId = Number(vehicleId);
    const state = simStates.get(vId) || { stepIndex: 0, direction: 1, speedModifier: 1.0, deviationOffset: 0, offline: false };
    if (type === 'overspeed') {
      state.speedModifier = 2.2;
      simStates.set(vId, state);
      tickSimulator();
      setTimeout(() => { state.speedModifier = 1.0; }, 12000);
      return { success: true, message: `Vehicle #${vId} triggered overspeeding event.` };
    }
    if (type === 'deviation') {
      state.deviationOffset = 0.0055;
      simStates.set(vId, state);
      tickSimulator();
      setTimeout(() => { state.deviationOffset = 0; }, 15000);
      return { success: true, message: `Vehicle #${vId} deviated outside route corridor.` };
    }
    if (type === 'offline') {
      state.offline = !state.offline;
      simStates.set(vId, state);
      return { success: true, message: state.offline ? `Vehicle #${vId} GPS disconnected.` : `Vehicle #${vId} GPS re-established.` };
    }
    state.stepIndex = 0;
    state.deviationOffset = 0;
    state.speedModifier = 1.0;
    state.offline = false;
    simStates.set(vId, state);
    return { success: true, message: `Vehicle #${vId} simulation reset.` };
  },
};
