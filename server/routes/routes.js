const express = require('express');
const router = express.Router();
const { db } = require('../db');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

// GET /api/routes - View all routes
router.get('/', authenticateToken, (req, res) => {
  try {
    const routes = db.prepare(`
      SELECT r.*, v.reg_no as vehicle_reg_no, v.type as vehicle_type, v.driver_name
      FROM routes r
      LEFT JOIN vehicles v ON v.id = r.vehicle_id
      ORDER BY r.id ASC
    `).all();

    // Parse JSON waypoints for convenience
    const formatted = routes.map(r => ({
      ...r,
      waypoints: typeof r.waypoints === 'string' ? JSON.parse(r.waypoints || '[]') : r.waypoints
    }));

    res.json(formatted);
  } catch (err) {
    console.error('Fetch routes error:', err);
    res.status(500).json({ error: 'Failed to retrieve routes.' });
  }
});

// POST /api/routes - Create new route (Admin only)
router.post('/', authenticateToken, requireAdmin, (req, res) => {
  const { name, vehicle_id, origin, destination, waypoints, route_tolerance_meters } = req.body;

  if (!name || !origin || !destination) {
    return res.status(400).json({ error: 'Route name, origin, and destination are required.' });
  }

  let waypointsJson = '[]';
  if (waypoints) {
    waypointsJson = typeof waypoints === 'string' ? waypoints : JSON.stringify(waypoints);
  }

  const tolerance = route_tolerance_meters ? parseFloat(route_tolerance_meters) : 200.0;
  const vId = vehicle_id ? parseInt(vehicle_id, 10) : null;

  try {
    const result = db.prepare(`
      INSERT INTO routes (name, vehicle_id, origin, destination, waypoints, route_tolerance_meters)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(name.trim(), vId, origin.trim(), destination.trim(), waypointsJson, tolerance);

    const newRoute = db.prepare('SELECT * FROM routes WHERE id = ?').get(result.lastInsertRowid);
    newRoute.waypoints = JSON.parse(newRoute.waypoints || '[]');

    res.status(201).json({
      message: 'Route created successfully.',
      route: newRoute
    });
  } catch (err) {
    console.error('Create route error:', err);
    res.status(500).json({ error: 'Failed to create route.' });
  }
});

// PUT /api/routes/:id - Edit route (Admin only)
router.put('/:id', authenticateToken, requireAdmin, (req, res) => {
  const routeId = parseInt(req.params.id, 10);
  const { name, vehicle_id, origin, destination, waypoints, route_tolerance_meters } = req.body;

  try {
    const route = db.prepare('SELECT * FROM routes WHERE id = ?').get(routeId);
    if (!route) {
      return res.status(404).json({ error: 'Route not found.' });
    }

    const updatedName = name ? name.trim() : route.name;
    const updatedOrigin = origin ? origin.trim() : route.origin;
    const updatedDest = destination ? destination.trim() : route.destination;
    const updatedVId = vehicle_id !== undefined ? (vehicle_id ? parseInt(vehicle_id, 10) : null) : route.vehicle_id;
    const updatedTolerance = route_tolerance_meters !== undefined ? parseFloat(route_tolerance_meters) : route.route_tolerance_meters;
    
    let updatedWaypoints = route.waypoints;
    if (waypoints !== undefined) {
      updatedWaypoints = typeof waypoints === 'string' ? waypoints : JSON.stringify(waypoints);
    }

    db.prepare(`
      UPDATE routes
      SET name = ?, vehicle_id = ?, origin = ?, destination = ?, waypoints = ?, route_tolerance_meters = ?
      WHERE id = ?
    `).run(updatedName, updatedVId, updatedOrigin, updatedDest, updatedWaypoints, updatedTolerance, routeId);

    const updated = db.prepare('SELECT * FROM routes WHERE id = ?').get(routeId);
    updated.waypoints = JSON.parse(updated.waypoints || '[]');

    res.json({
      message: 'Route updated successfully.',
      route: updated
    });
  } catch (err) {
    console.error('Update route error:', err);
    res.status(500).json({ error: 'Failed to update route.' });
  }
});

// DELETE /api/routes/:id - Delete route (Admin only)
router.delete('/:id', authenticateToken, requireAdmin, (req, res) => {
  const routeId = parseInt(req.params.id, 10);

  try {
    const result = db.prepare('DELETE FROM routes WHERE id = ?').run(routeId);
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Route not found.' });
    }
    res.json({ message: 'Route deleted successfully.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete route.' });
  }
});

module.exports = router;
