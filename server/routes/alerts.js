const express = require('express');
const router = express.Router();
const { db } = require('../db');
const { authenticateToken } = require('../middleware/auth');

// GET /api/alerts - List all alerts
router.get('/', authenticateToken, (req, res) => {
  const { vehicleId, alertType, unreadOnly } = req.query;

  try {
    let query = `
      SELECT a.*, v.reg_no, v.type as vehicle_type, v.driver_name
      FROM alerts a
      LEFT JOIN vehicles v ON v.id = a.vehicle_id
      WHERE 1=1
    `;
    const params = [];

    if (vehicleId) {
      query += ` AND a.vehicle_id = ?`;
      params.push(parseInt(vehicleId, 10));
    }

    if (alertType && alertType !== 'All') {
      query += ` AND a.alert_type = ?`;
      params.push(alertType);
    }

    if (unreadOnly === 'true') {
      query += ` AND a.is_read = 0`;
    }

    query += ` ORDER BY a.created_at DESC LIMIT 150`;

    const alerts = db.prepare(query).all(...params);

    const counts = db.prepare(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN is_read = 0 THEN 1 ELSE 0 END) as unread,
        SUM(CASE WHEN alert_type = 'Overspeed' THEN 1 ELSE 0 END) as overspeed,
        SUM(CASE WHEN alert_type = 'Route Deviation' THEN 1 ELSE 0 END) as deviation,
        SUM(CASE WHEN alert_type = 'Offline / No Tracking' THEN 1 ELSE 0 END) as offline
      FROM alerts
    `).get();

    res.json({
      alerts,
      counts: {
        total: counts.total || 0,
        unread: counts.unread || 0,
        overspeed: counts.overspeed || 0,
        deviation: counts.deviation || 0,
        offline: counts.offline || 0
      }
    });
  } catch (err) {
    console.error('Fetch alerts error:', err);
    res.status(500).json({ error: 'Failed to retrieve alerts.' });
  }
});

// PUT /api/alerts/:id/read - Mark alert as read
router.put('/:id/read', authenticateToken, (req, res) => {
  const alertId = parseInt(req.params.id, 10);
  try {
    db.prepare('UPDATE alerts SET is_read = 1 WHERE id = ?').run(alertId);
    res.json({ message: 'Alert marked as read.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update alert.' });
  }
});

// POST /api/alerts/mark-all-read - Mark all as read
router.post('/mark-all-read', authenticateToken, (req, res) => {
  try {
    db.prepare('UPDATE alerts SET is_read = 1 WHERE is_read = 0').run();
    res.json({ message: 'All alerts marked as read.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update alerts.' });
  }
});

// DELETE /api/alerts/:id - Delete single alert
router.delete('/:id', authenticateToken, (req, res) => {
  const alertId = parseInt(req.params.id, 10);
  try {
    db.prepare('DELETE FROM alerts WHERE id = ?').run(alertId);
    res.json({ message: 'Alert removed.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete alert.' });
  }
});

module.exports = router;
