const express = require('express');
const router = express.Router();
const { simulator } = require('../simulator');
const { authenticateToken } = require('../middleware/auth');

// GET /api/simulator/status
router.get('/status', authenticateToken, (req, res) => {
  res.json({
    isRunning: simulator.isRunning,
    intervalMs: simulator.intervalMs
  });
});

// POST /api/simulator/toggle
router.post('/toggle', authenticateToken, (req, res) => {
  if (simulator.isRunning) {
    simulator.stop();
  } else {
    simulator.start();
  }
  res.json({
    isRunning: simulator.isRunning,
    message: simulator.isRunning ? 'GPS Simulation started' : 'GPS Simulation paused'
  });
});

// POST /api/simulator/trigger - Inject demonstration anomalies
// Body: { type: 'overspeed' | 'deviation' | 'offline' | 'reset', vehicleId: 1 }
router.post('/trigger', authenticateToken, (req, res) => {
  const { type, vehicleId } = req.body;
  if (!type || !vehicleId) {
    return res.status(400).json({ error: 'type and vehicleId are required' });
  }

  const result = simulator.triggerAnomaly(type, vehicleId);
  res.json(result);
});

module.exports = router;
