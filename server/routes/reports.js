const express = require('express');
const router = express.Router();
const { db } = require('../db');
const { authenticateToken } = require('../middleware/auth');
const { getDistanceInMeters } = require('../simulator');

// GET /api/reports/summary - Fleet Overview Statistics
router.get('/summary', authenticateToken, (req, res) => {
  try {
    const totalVehicles = db.prepare('SELECT COUNT(*) as count FROM vehicles').get().count;
    const movingVehicles = db.prepare("SELECT COUNT(*) as count FROM vehicles WHERE status = 'Moving'").get().count;
    const stoppedVehicles = db.prepare("SELECT COUNT(*) as count FROM vehicles WHERE status = 'Stopped'").get().count;
    const maintenanceVehicles = db.prepare("SELECT COUNT(*) as count FROM vehicles WHERE status = 'Maintenance'").get().count;
    const inactiveVehicles = db.prepare("SELECT COUNT(*) as count FROM vehicles WHERE status = 'Inactive'").get().count;
    const totalRoutes = db.prepare('SELECT COUNT(*) as count FROM routes').get().count;
    const totalAlerts = db.prepare('SELECT COUNT(*) as count FROM alerts').get().count;
    const activeAlerts = db.prepare('SELECT COUNT(*) as count FROM alerts WHERE is_read = 0').get().count;

    res.json({
      totalVehicles,
      movingVehicles,
      stoppedVehicles,
      maintenanceVehicles,
      inactiveVehicles,
      totalRoutes,
      totalAlerts,
      activeAlerts
    });
  } catch (err) {
    console.error('Report summary error:', err);
    res.status(500).json({ error: 'Failed to generate fleet summary.' });
  }
});

// GET /api/reports/generate - Comprehensive Report Generator
// Query params: reportType, vehicleId, startDate, endDate
router.get('/generate', authenticateToken, (req, res) => {
  const { reportType, vehicleId, startDate, endDate } = req.query;

  try {
    const vId = vehicleId && vehicleId !== 'All' ? parseInt(vehicleId, 10) : null;

    let timeFilter = '';
    const timeParams = [];

    if (startDate) {
      timeFilter += ` AND timestamp >= ?`;
      timeParams.push(startDate.includes(' ') || startDate.includes('T') ? startDate.replace('T', ' ') : `${startDate} 00:00:00`);
    }
    if (endDate) {
      timeFilter += ` AND timestamp <= ?`;
      timeParams.push(endDate.includes(' ') || endDate.includes('T') ? endDate.replace('T', ' ') : `${endDate} 23:59:59`);
    }

    // 1. Vehicle Usage & Distance Report
    if (reportType === 'usage' || !reportType) {
      let vehicleQuery = 'SELECT id, reg_no, type, driver_name, speed_threshold, status FROM vehicles';
      let vParams = [];
      if (vId) {
        vehicleQuery += ' WHERE id = ?';
        vParams.push(vId);
      }
      const vehicles = db.prepare(vehicleQuery).all(...vParams);

      const usageData = vehicles.map(v => {
        const points = db.prepare(`
          SELECT latitude, longitude, speed, status, timestamp
          FROM tracking_history
          WHERE vehicle_id = ? ${timeFilter}
          ORDER BY timestamp ASC
        `).all(v.id, ...timeParams);

        let distanceMeters = 0;
        let maxSpeed = 0;
        let speedSum = 0;
        let movingCount = 0;

        for (let i = 0; i < points.length; i++) {
          const pt = points[i];
          if (pt.speed > maxSpeed) maxSpeed = pt.speed;
          speedSum += pt.speed;
          if (pt.status === 'Moving') movingCount++;

          if (i > 0) {
            distanceMeters += getDistanceInMeters(points[i - 1].latitude, points[i - 1].longitude, pt.latitude, pt.longitude);
          }
        }

        const avgSpeed = points.length > 0 ? (speedSum / points.length).toFixed(1) : '0.0';
        const distanceKm = (distanceMeters / 1000).toFixed(2);
        const movingHours = ((movingCount * 3) / 3600).toFixed(2); // approximate based on 3s telemetry interval

        // Alert count for this vehicle
        const alertCount = db.prepare('SELECT COUNT(*) as count FROM alerts WHERE vehicle_id = ?').get(v.id).count;

        return {
          id: v.id,
          reg_no: v.reg_no,
          type: v.type,
          driver_name: v.driver_name,
          current_status: v.status,
          total_points: points.length,
          distance_km: parseFloat(distanceKm),
          max_speed_kmh: parseFloat(maxSpeed.toFixed(1)),
          avg_speed_kmh: parseFloat(avgSpeed),
          moving_hours: parseFloat(movingHours),
          total_alerts: alertCount
        };
      });

      return res.json({
        reportType: 'usage',
        generatedAt: new Date().toISOString(),
        data: usageData
      });
    }

    // 2. Alert & Speed Violations Report
    if (reportType === 'alerts') {
      let alertQuery = `
        SELECT a.id, a.vehicle_id, a.alert_type, a.message, a.speed, a.latitude, a.longitude, a.severity, a.created_at,
               v.reg_no, v.type as vehicle_type, v.driver_name
        FROM alerts a
        LEFT JOIN vehicles v ON v.id = a.vehicle_id
        WHERE 1=1
      `;
      const aParams = [];

      if (vId) {
        alertQuery += ' AND a.vehicle_id = ?';
        aParams.push(vId);
      }
      if (startDate) {
        alertQuery += ' AND a.created_at >= ?';
        aParams.push(startDate.includes(' ') || startDate.includes('T') ? startDate.replace('T', ' ') : `${startDate} 00:00:00`);
      }
      if (endDate) {
        alertQuery += ' AND a.created_at <= ?';
        aParams.push(endDate.includes(' ') || endDate.includes('T') ? endDate.replace('T', ' ') : `${endDate} 23:59:59`);
      }

      alertQuery += ' ORDER BY a.created_at DESC';

      const alertData = db.prepare(alertQuery).all(...aParams);

      return res.json({
        reportType: 'alerts',
        generatedAt: new Date().toISOString(),
        totalViolations: alertData.length,
        data: alertData
      });
    }

    // 3. Route Compliance Report
    if (reportType === 'routes') {
      const routes = db.prepare(`
        SELECT r.id, r.name as route_name, r.origin, r.destination, r.route_tolerance_meters,
               v.id as vehicle_id, v.reg_no, v.driver_name, v.status
        FROM routes r
        LEFT JOIN vehicles v ON v.id = r.vehicle_id
      `).all();

      const routeReport = routes.map(r => {
        const deviationCount = r.vehicle_id ? db.prepare(`
          SELECT COUNT(*) as count FROM alerts
          WHERE vehicle_id = ? AND alert_type = 'Route Deviation'
        `).get(r.vehicle_id).count : 0;

        return {
          route_id: r.id,
          route_name: r.route_name,
          origin: r.origin,
          destination: r.destination,
          tolerance_meters: r.route_tolerance_meters,
          assigned_vehicle: r.reg_no || 'Unassigned',
          driver: r.driver_name || 'N/A',
          deviations_detected: deviationCount,
          compliance_status: deviationCount === 0 ? 'Compliant' : `${deviationCount} Deviations Noted`
        };
      });

      return res.json({
        reportType: 'routes',
        generatedAt: new Date().toISOString(),
        data: routeReport
      });
    }

    res.status(400).json({ error: 'Unknown report type. Supported: usage, alerts, routes' });
  } catch (err) {
    console.error('Generate report error:', err);
    res.status(500).json({ error: 'Failed to generate report.' });
  }
});

// GET /api/reports/export-csv - Export Report as CSV string
router.get('/export-csv', authenticateToken, (req, res) => {
  const { reportType, vehicleId, startDate, endDate } = req.query;

  try {
    // Generate usage data
    const vId = vehicleId && vehicleId !== 'All' ? parseInt(vehicleId, 10) : null;
    let vehicleQuery = 'SELECT id, reg_no, type, driver_name, status FROM vehicles';
    let vParams = [];
    if (vId) {
      vehicleQuery += ' WHERE id = ?';
      vParams.push(vId);
    }
    const vehicles = db.prepare(vehicleQuery).all(...vParams);

    const rows = [
      ['Vehicle ID', 'Registration No', 'Type', 'Driver Name', 'Current Status', 'Total Distance (km)', 'Max Speed (km/h)', 'Total Alerts']
    ];

    for (const v of vehicles) {
      const points = db.prepare('SELECT latitude, longitude, speed FROM tracking_history WHERE vehicle_id = ?').all(v.id);
      let dist = 0;
      let maxSpd = 0;
      for (let i = 0; i < points.length; i++) {
        if (points[i].speed > maxSpd) maxSpd = points[i].speed;
        if (i > 0) dist += getDistanceInMeters(points[i - 1].latitude, points[i - 1].longitude, points[i].latitude, points[i].longitude);
      }
      const alertCount = db.prepare('SELECT COUNT(*) as count FROM alerts WHERE vehicle_id = ?').get(v.id).count;

      rows.push([
        v.id,
        v.reg_no,
        v.type,
        `"${v.driver_name}"`,
        v.status,
        (dist / 1000).toFixed(2),
        maxSpd.toFixed(1),
        alertCount
      ]);
    }

    const csvContent = rows.map(r => r.join(',')).join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="fleet_tracking_report.csv"');
    res.send(csvContent);
  } catch (err) {
    res.status(500).send('Failed to export CSV report.');
  }
});

module.exports = router;
