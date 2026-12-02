const { db } = require('./db');

// Haversine formula to compute distance between two coords in meters
function getDistanceInMeters(lat1, lon1, lat2, lon2) {
  const R = 6371e3; // Earth radius in meters
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
  const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

// Compute distance from point P to line segment AB
function distanceToSegment(latP, lngP, latA, lngA, latB, lngB) {
  const distAB = getDistanceInMeters(latA, lngA, latB, lngB);
  if (distAB === 0) return getDistanceInMeters(latP, lngP, latA, lngA);

  // Vector projection in flat approx
  const t = Math.max(0, Math.min(1,
    ((latP - latA) * (latB - latA) + (lngP - lngA) * (lngB - lngA)) /
    (Math.pow(latB - latA, 2) + Math.pow(lngB - lngA, 2) || 1e-10)
  ));

  const projLat = latA + t * (latB - latA);
  const projLng = lngA + t * (lngB - lngA);

  return getDistanceInMeters(latP, lngP, projLat, projLng);
}

// Calculate bearing/heading angle in degrees
function calculateHeading(lat1, lon1, lat2, lon2) {
  const y = Math.sin((lon2 - lon1) * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180);
  const x = Math.cos(lat1 * Math.PI / 180) * Math.sin(lat2 * Math.PI / 180) -
            Math.sin(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.cos((lon2 - lon1) * Math.PI / 180);
  const b = Math.atan2(y, x) * 180 / Math.PI;
  return (b + 360) % 360;
}

// Process 3.1 & 3.2 & 3.3 implementation
function processGpsData({ vehicle_id, latitude, longitude, speed, date, time }) {
  // Process 3.2: Validate GPS Data
  const lat = parseFloat(latitude);
  const lng = parseFloat(longitude);
  const spd = parseFloat(speed);
  const vId = parseInt(vehicle_id, 10);

  if (isNaN(lat) || lat < -90 || lat > 90) {
    throw new Error('Invalid GPS latitude. Must be between -90 and 90 degrees.');
  }
  if (isNaN(lng) || lng < -180 || lng > 180) {
    throw new Error('Invalid GPS longitude. Must be between -180 and 180 degrees.');
  }
  if (isNaN(spd) || spd < 0) {
    throw new Error('Invalid GPS speed. Must be greater than or equal to 0.');
  }

  // Check vehicle existence in D2 Vehicle Database
  const vehicle = db.prepare('SELECT * FROM vehicles WHERE id = ?').get(vId);
  if (!vehicle) {
    throw new Error(`Vehicle with ID ${vId} does not exist in Vehicle Database.`);
  }

  if (vehicle.status === 'Inactive') {
    throw new Error(`Vehicle ${vehicle.reg_no} is currently disabled/inactive.`);
  }

  const timestamp = (date && time) ? `${date} ${time}` : new Date().toISOString().replace('T', ' ').substring(0, 19);

  // Calculate heading based on previous position
  let heading = vehicle.heading || 0;
  if (vehicle.current_latitude && vehicle.current_longitude) {
    if (getDistanceInMeters(vehicle.current_latitude, vehicle.current_longitude, lat, lng) > 2) {
      heading = calculateHeading(vehicle.current_latitude, vehicle.current_longitude, lat, lng);
    }
  }

  const status = (spd > 3) ? 'Moving' : 'Stopped';

  // Process 3.3: Update D2 Vehicle status & location
  db.prepare(`
    UPDATE vehicles
    SET current_latitude = ?, current_longitude = ?, current_speed = ?, heading = ?, status = ?, last_updated = ?
    WHERE id = ?
  `).run(lat, lng, spd, heading, status, timestamp, vId);

  // Store in D4 Tracking Database
  db.prepare(`
    INSERT INTO tracking_history (vehicle_id, latitude, longitude, speed, status, heading, timestamp)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(vId, lat, lng, spd, status, heading, timestamp);

  // Process 6.0: Alerts and Notifications triggers
  const generatedAlerts = [];

  // 1. Overspeed check
  if (spd > vehicle.speed_threshold) {
    const msg = `Vehicle ${vehicle.reg_no} exceeded speed threshold! Driving at ${spd.toFixed(1)} km/h (Limit: ${vehicle.speed_threshold} km/h)`;
    const alertId = db.prepare(`
      INSERT INTO alerts (vehicle_id, alert_type, message, latitude, longitude, speed, severity, is_read, created_at)
      VALUES (?, 'Overspeed', ?, ?, ?, ?, 'critical', 0, ?)
    `).run(vId, msg, lat, lng, spd, timestamp).lastInsertRowid;
    generatedAlerts.push({ id: alertId, type: 'Overspeed', message: msg, severity: 'critical' });
  }

  // 2. Route tolerance deviation check
  const assignedRoute = db.prepare('SELECT * FROM routes WHERE vehicle_id = ?').get(vId);
  if (assignedRoute && assignedRoute.waypoints) {
    try {
      const waypoints = JSON.parse(assignedRoute.waypoints);
      if (Array.isArray(waypoints) && waypoints.length >= 2) {
        let minDeviation = Infinity;
        for (let i = 0; i < waypoints.length - 1; i++) {
          const segDist = distanceToSegment(
            lat, lng,
            waypoints[i].lat, waypoints[i].lng,
            waypoints[i + 1].lat, waypoints[i + 1].lng
          );
          if (segDist < minDeviation) {
            minDeviation = segDist;
          }
        }

        const tolerance = assignedRoute.route_tolerance_meters || 200.0;
        if (minDeviation > tolerance) {
          const msg = `Vehicle ${vehicle.reg_no} deviated ${Math.round(minDeviation)}m off '${assignedRoute.name}' (Tolerance: ${tolerance}m)`;
          const alertId = db.prepare(`
            INSERT INTO alerts (vehicle_id, alert_type, message, latitude, longitude, speed, severity, is_read, created_at)
            VALUES (?, 'Route Deviation', ?, ?, ?, ?, 'warning', 0, ?)
          `).run(vId, msg, lat, lng, spd, timestamp).lastInsertRowid;
          generatedAlerts.push({ id: alertId, type: 'Route Deviation', message: msg, severity: 'warning' });
        }
      }
    } catch (e) {
      console.error('Error parsing route waypoints for alert check:', e);
    }
  }

  return {
    success: true,
    vehicle_id: vId,
    reg_no: vehicle.reg_no,
    latitude: lat,
    longitude: lng,
    speed: spd,
    status,
    heading,
    timestamp,
    alerts: generatedAlerts
  };
}

// Background Simulated GPS Generator
class GpsSimulator {
  constructor() {
    this.isRunning = true;
    this.intervalId = null;
    this.intervalMs = 10 * 1000; // updates every 10 seconds
    this.simulatedState = new Map(); // vehicleId -> { stepIndex, direction, speedModifier, deviationOffset }
    this.initSimulatedVehicles();
  }

  initSimulatedVehicles() {
    try {
      const vehicles = db.prepare('SELECT id FROM vehicles').all();
      for (const v of vehicles) {
        this.simulatedState.set(v.id, {
          stepIndex: 0,
          direction: 1, // 1 forward, -1 backward
          speedModifier: 1.0,
          deviationOffset: 0,
          offline: false
        });
      }
    } catch (e) {
      // Table may not yet be initialized
    }
  }

  start() {
    if (this.intervalId) return;
    this.initSimulatedVehicles();
    this.isRunning = true;
    this.intervalId = setInterval(() => this.tick(), this.intervalMs);
    console.log('GPS Simulator started (Broadcasting every 10 seconds)...');
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.isRunning = false;
    console.log('GPS Simulator stopped.');
  }

  tick() {
    if (!this.isRunning) return;

    // Move active moving vehicles
    const vehicles = db.prepare(`
      SELECT v.*, r.waypoints, r.name as route_name, r.route_tolerance_meters
      FROM vehicles v
      LEFT JOIN routes r ON r.vehicle_id = v.id
      WHERE v.status != 'Inactive' AND v.status != 'Maintenance'
    `).all();

    for (const v of vehicles) {
      let state = this.simulatedState.get(v.id);
      if (!state) {
        state = {
          stepIndex: 0,
          direction: 1,
          speedModifier: 1.0,
          deviationOffset: 0,
          offline: false
        };
        this.simulatedState.set(v.id, state);
      }

      if (state.offline) {
        continue; // Skip transmitting GPS for offline vehicles
      }

      // If vehicle is stopped, occasional toggle or keep stopped
      if (v.status === 'Stopped' && state.speedModifier <= 0.1) {
        continue;
      }

      let lat = v.current_latitude || 22.5760;
      let lng = v.current_longitude || 88.4320;
      let speed = 40.0 * state.speedModifier;

      if (v.waypoints) {
        try {
          const pts = JSON.parse(v.waypoints);
          if (pts.length > 1) {
            const totalSteps = (pts.length - 1) * 10;
            state.stepIndex = (state.stepIndex + state.direction);

            if (state.stepIndex >= totalSteps) {
              state.direction = -1;
              state.stepIndex = totalSteps - 1;
            } else if (state.stepIndex <= 0) {
              state.direction = 1;
              state.stepIndex = 0;
            }

            const segment = Math.floor(state.stepIndex / 10);
            const fraction = (state.stepIndex % 10) / 10;

            const p1 = pts[segment];
            const p2 = pts[Math.min(segment + 1, pts.length - 1)];

            lat = p1.lat + (p2.lat - p1.lat) * fraction;
            lng = p1.lng + (p2.lng - p1.lng) * fraction;

            // Apply intentional deviation if triggered
            if (state.deviationOffset !== 0) {
              lat += state.deviationOffset;
              lng += state.deviationOffset * 1.2;
            }

            // Normal speed variation
            speed = Math.max(15, (45 + Math.sin(state.stepIndex * 0.5) * 20) * state.speedModifier);
          }
        } catch (e) {
          // fallback coordinate jitter
          lat += 0.0003 * state.direction;
          lng += 0.0003 * state.direction;
        }
      } else {
        // Vehicle has no assigned route; keep stationary at current coordinates
        speed = 0;
      }

      try {
        processGpsData({
          vehicle_id: v.id,
          latitude: lat,
          longitude: lng,
          speed: speed,
          date: null,
          time: null
        });
      } catch (err) {
        // ignore tick errors
      }
    }

    // Check offline status after updating active vehicles
    this.checkOfflineVehicles();
  }

  // Check vehicles with last_updated > 5 minutes (SRS 3.2.6 requirement)
  checkOfflineVehicles() {
    const offlineVehicles = db.prepare(`
      SELECT * FROM vehicles
      WHERE status NOT IN ('Inactive', 'Maintenance')
        AND last_updated IS NOT NULL
        AND (strftime('%s', 'now') - strftime('%s', last_updated)) > 300
    `).all();

    for (const ov of offlineVehicles) {
      // Only log once per offline episode (avoid repeating while unread or before vehicle updates again)
      const existingAlert = db.prepare(`
        SELECT id FROM alerts
        WHERE vehicle_id = ? AND alert_type = 'Offline / No Tracking'
          AND (is_read = 0 OR created_at >= ?)
      `).get(ov.id, ov.last_updated);

      if (!existingAlert) {
        db.prepare(`
          INSERT INTO alerts (vehicle_id, alert_type, message, latitude, longitude, speed, severity, is_read, created_at)
          VALUES (?, 'Offline / No Tracking', ?, ?, ?, 0.0, 'info', 0, datetime('now'))
        `).run(
          ov.id,
          `Vehicle ${ov.reg_no} has ceased transmitting tracking data for over 5 minutes.`,
          ov.current_latitude,
          ov.current_longitude
        );
      }
    }
  }

  // Trigger abnormal actions for demonstration purposes
  triggerAnomaly(type, vehicleId) {
    const vId = parseInt(vehicleId, 10);
    const state = this.simulatedState.get(vId) || {
      stepIndex: 0,
      direction: 1,
      speedModifier: 1.0,
      deviationOffset: 0,
      offline: false
    };

    if (type === 'overspeed') {
      state.speedModifier = 2.2; // Speed jumps above limit (e.g. 85-100 km/h)
      this.simulatedState.set(vId, state);
      // Immediately run a tick to register alert
      this.tick();
      setTimeout(() => {
        state.speedModifier = 1.0;
        this.simulatedState.set(vId, state);
      }, 12000);
      return { success: true, message: `Vehicle #${vId} triggered overspeeding event.` };
    }

    if (type === 'deviation') {
      state.deviationOffset = 0.0055; // roughly 600m off route
      this.simulatedState.set(vId, state);
      this.tick();
      setTimeout(() => {
        state.deviationOffset = 0;
        this.simulatedState.set(vId, state);
      }, 15000);
      return { success: true, message: `Vehicle #${vId} deviated outside route corridor.` };
    }

    if (type === 'offline') {
      state.offline = !state.offline;
      this.simulatedState.set(vId, state);
      if (state.offline) {
        // Set last_updated to 6 minutes ago to immediately trigger offline detection
        db.prepare(`
          UPDATE vehicles
          SET last_updated = datetime('now', '-6 minutes')
          WHERE id = ?
        `).run(vId);
        this.checkOfflineVehicles();
        return { success: true, message: `Vehicle #${vId} GPS disconnected (simulating >5min offline).` };
      } else {
        return { success: true, message: `Vehicle #${vId} GPS signal re-established.` };
      }
    }

    if (type === 'reset') {
      state.stepIndex = 0;
      state.deviationOffset = 0;
      state.speedModifier = 1.0;
      state.offline = false;
      this.simulatedState.set(vId, state);
      return { success: true, message: `Vehicle #${vId} simulation reset to route start.` };
    }

    return { success: false, message: 'Unknown anomaly type' };
  }
}

const simulator = new GpsSimulator();

module.exports = {
  processGpsData,
  simulator,
  getDistanceInMeters
};
