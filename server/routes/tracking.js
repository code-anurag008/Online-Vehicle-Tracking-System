const express = require('express');
const router = express.Router();
const { db } = require('../db');
const { authenticateToken } = require('../middleware/auth');
const { processGpsData, getDistanceInMeters } = require('../simulator');

// POST /api/tracking/gps - Ingest GPS data from hardware or simulator (Process 3.1 & 3.2 & 3.3)
// Can be called by device or with authentication
router.post('/gps', (req, res) => {
  const { vehicle_id, latitude, longitude, speed, date, time } = req.body;

  if (vehicle_id === undefined || latitude === undefined || longitude === undefined || speed === undefined) {
    return res.status(400).json({
      error: 'Missing required GPS data fields: vehicle_id, latitude, longitude, speed'
    });
  }

  try {
    const result = processGpsData({ vehicle_id, latitude, longitude, speed, date, time });
    res.json(result);
  } catch (err) {
    console.error('GPS Processing Error:', err.message);
    res.status(400).json({ error: err.message });
  }
});

// GET /api/tracking/live - Current location, speed and status of all vehicles (Process 3.4)
router.get('/live', authenticateToken, (req, res) => {
  try {
    const vehicles = db.prepare(`
      SELECT 
        v.id, v.reg_no, v.type, v.driver_name, v.driver_phone, v.status,
        v.speed_threshold, v.current_latitude, v.current_longitude,
        v.current_speed, v.heading, v.last_updated,
        r.name as route_name, r.origin, r.destination, r.waypoints, r.route_tolerance_meters
      FROM vehicles v
      LEFT JOIN routes r ON r.vehicle_id = v.id
      ORDER BY v.id ASC
    `).all();

    const formatted = vehicles.map(v => ({
      ...v,
      waypoints: typeof v.waypoints === 'string' ? JSON.parse(v.waypoints || '[]') : v.waypoints
    }));

    res.json(formatted);
  } catch (err) {
    console.error('Live tracking error:', err);
    res.status(500).json({ error: 'Failed to retrieve live tracking data.' });
  }
});

// GET /api/tracking/history - Tracking History (DFD 5.0)
// Input: vehicle_id, start_date, end_date
router.get('/history', authenticateToken, (req, res) => {
  const { vehicleId, startDate, endDate } = req.query;

  if (!vehicleId) {
    return res.status(400).json({ error: 'Vehicle ID is required to view tracking history.' });
  }

  const vId = parseInt(vehicleId, 10);

  try {
    const vehicle = db.prepare('SELECT id, reg_no, type, driver_name FROM vehicles WHERE id = ?').get(vId);
    if (!vehicle) {
      return res.status(404).json({ error: 'Vehicle not found.' });
    }

    let query = `
      SELECT id, latitude, longitude, speed, status, heading, timestamp
      FROM tracking_history
      WHERE vehicle_id = ?
    `;
    const params = [vId];

    if (startDate) {
      query += ` AND timestamp >= ?`;
      params.push(startDate.includes(' ') || startDate.includes('T') ? startDate.replace('T', ' ') : `${startDate} 00:00:00`);
    }

    if (endDate) {
      query += ` AND timestamp <= ?`;
      params.push(endDate.includes(' ') || endDate.includes('T') ? endDate.replace('T', ' ') : `${endDate} 23:59:59`);
    }

    query += ` ORDER BY timestamp ASC`;

    const points = db.prepare(query).all(...params);

    // Calculate metrics: total distance, max speed, average speed, duration
    let totalDistanceMeters = 0;
    let maxSpeed = 0;
    let speedSum = 0;

    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      if (p.speed > maxSpeed) maxSpeed = p.speed;
      speedSum += p.speed;

      if (i > 0) {
        const prev = points[i - 1];
        totalDistanceMeters += getDistanceInMeters(prev.latitude, prev.longitude, p.latitude, p.longitude);
      }
    }

    const avgSpeed = points.length > 0 ? (speedSum / points.length) : 0;
    const distanceKm = (totalDistanceMeters / 1000).toFixed(2);

    res.json({
      vehicle,
      metrics: {
        totalPoints: points.length,
        totalDistanceKm: parseFloat(distanceKm),
        maxSpeed: parseFloat(maxSpeed.toFixed(1)),
        avgSpeed: parseFloat(avgSpeed.toFixed(1)),
        startTime: points.length > 0 ? points[0].timestamp : null,
        endTime: points.length > 0 ? points[points.length - 1].timestamp : null
      },
      points
    });
  } catch (err) {
    console.error('Tracking history error:', err);
    res.status(500).json({ error: 'Failed to retrieve tracking history.' });
  }
});

module.exports = router;
