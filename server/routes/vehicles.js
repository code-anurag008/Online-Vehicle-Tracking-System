const express = require('express');
const router = express.Router();
const { db } = require('../db');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

// GET /api/vehicles - View & Search/Filter Vehicles (DFD 2.0 & DFD 8.0)
// Open to all authenticated users
router.get('/', authenticateToken, (req, res) => {
  const { search, status, type } = req.query;

  try {
    let query = `
      SELECT v.*, r.name as route_name, r.id as route_id, r.origin, r.destination
      FROM vehicles v
      LEFT JOIN routes r ON r.vehicle_id = v.id
      WHERE 1=1
    `;
    const params = [];

    // Search by Reg No or Driver Name (DFD 8.0)
    if (search && search.trim()) {
      query += ` AND (v.reg_no LIKE ? OR v.driver_name LIKE ?)`;
      const term = `%${search.trim()}%`;
      params.push(term, term);
    }

    // Filter by Status (DFD 8.0)
    if (status && status !== 'All') {
      query += ` AND v.status = ?`;
      params.push(status);
    }

    // Filter by Type (DFD 8.0)
    if (type && type !== 'All') {
      query += ` AND v.type = ?`;
      params.push(type);
    }

    query += ` ORDER BY v.id ASC`;

    const vehicles = db.prepare(query).all(...params);
    res.json(vehicles);
  } catch (err) {
    console.error('Fetch vehicles error:', err);
    res.status(500).json({ error: 'Failed to retrieve vehicle data.' });
  }
});

// GET /api/vehicles/:id - Get single vehicle details
router.get('/:id', authenticateToken, (req, res) => {
  const vehicleId = parseInt(req.params.id, 10);
  try {
    const vehicle = db.prepare(`
      SELECT v.*, r.name as route_name, r.origin, r.destination, r.waypoints, r.route_tolerance_meters
      FROM vehicles v
      LEFT JOIN routes r ON r.vehicle_id = v.id
      WHERE v.id = ?
    `).get(vehicleId);

    if (!vehicle) {
      return res.status(404).json({ error: 'Vehicle not found.' });
    }

    res.json(vehicle);
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve vehicle details.' });
  }
});

// POST /api/vehicles - Create new vehicle (DFD 2.0 - Admin only)
router.post('/', authenticateToken, requireAdmin, (req, res) => {
  const { reg_no, type, driver_name, driver_phone, status, speed_threshold, current_latitude, current_longitude } = req.body;

  if (!reg_no || !type || !driver_name) {
    return res.status(400).json({ error: 'Registration number, type, and driver name are required.' });
  }

  const cleanRegNo = reg_no.trim().toUpperCase();
  const validTypes = ['Truck', 'Van', 'Car', 'Bus'];
  if (!validTypes.includes(type)) {
    return res.status(400).json({ error: `Type must be one of: ${validTypes.join(', ')}` });
  }

  const parsedLimit = speed_threshold !== undefined && speed_threshold !== '' ? Number(speed_threshold) : 70.0;
  if (!Number.isFinite(parsedLimit) || parsedLimit <= 0 || parsedLimit > 300) {
    return res.status(400).json({ error: 'Speed threshold must be between 1 and 300 km/h.' });
  }

  try {
    // Check duplicate registration number
    const existing = db.prepare('SELECT id FROM vehicles WHERE reg_no = ?').get(cleanRegNo);
    if (existing) {
      return res.status(409).json({ error: `A vehicle with registration number ${cleanRegNo} already exists.` });
    }

    const defaultLat = current_latitude ? parseFloat(current_latitude) : 22.5760;
    const defaultLng = current_longitude ? parseFloat(current_longitude) : 88.4320;
    const limit = parsedLimit;
    const initStatus = status || 'Active';

    const result = db.prepare(`
      INSERT INTO vehicles (reg_no, type, driver_name, driver_phone, status, speed_threshold, current_latitude, current_longitude, current_speed, last_updated)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0.0, datetime('now'))
    `).run(cleanRegNo, type, driver_name.trim(), driver_phone ? driver_phone.trim() : null, initStatus, limit, defaultLat, defaultLng);

    const newVehicle = db.prepare('SELECT * FROM vehicles WHERE id = ?').get(result.lastInsertRowid);

    res.status(201).json({
      message: 'Vehicle registered successfully.',
      vehicle: newVehicle
    });
  } catch (err) {
    console.error('Create vehicle error:', err);
    res.status(500).json({ error: 'Failed to create vehicle record.' });
  }
});

// PUT /api/vehicles/:id - Edit vehicle information (DFD 2.0 - Admin only)
router.put('/:id', authenticateToken, requireAdmin, (req, res) => {
  const vehicleId = parseInt(req.params.id, 10);
  const { reg_no, type, driver_name, driver_phone, status, speed_threshold } = req.body;

  try {
    const vehicle = db.prepare('SELECT * FROM vehicles WHERE id = ?').get(vehicleId);
    if (!vehicle) {
      return res.status(404).json({ error: 'Vehicle not found.' });
    }

    if (reg_no && reg_no.trim().toUpperCase() !== vehicle.reg_no) {
      const existing = db.prepare('SELECT id FROM vehicles WHERE reg_no = ? AND id != ?').get(reg_no.trim().toUpperCase(), vehicleId);
      if (existing) {
        return res.status(409).json({ error: 'Registration number already used by another vehicle.' });
      }
    }

    if (speed_threshold !== undefined && speed_threshold !== '') {
      const parsedLimit = Number(speed_threshold);
      if (!Number.isFinite(parsedLimit) || parsedLimit <= 0 || parsedLimit > 300) {
        return res.status(400).json({ error: 'Speed threshold must be between 1 and 300 km/h.' });
      }
    }

    const updatedRegNo = reg_no ? reg_no.trim().toUpperCase() : vehicle.reg_no;
    const updatedType = type || vehicle.type;
    const updatedDriver = driver_name ? driver_name.trim() : vehicle.driver_name;
    const updatedPhone = driver_phone !== undefined ? driver_phone.trim() : vehicle.driver_phone;
    const updatedStatus = status || vehicle.status;
    const updatedLimit = speed_threshold !== undefined && speed_threshold !== '' ? Number(speed_threshold) : vehicle.speed_threshold;

    db.prepare(`
      UPDATE vehicles
      SET reg_no = ?, type = ?, driver_name = ?, driver_phone = ?, status = ?, speed_threshold = ?
      WHERE id = ?
    `).run(updatedRegNo, updatedType, updatedDriver, updatedPhone, updatedStatus, updatedLimit, vehicleId);

    const updatedVehicle = db.prepare('SELECT * FROM vehicles WHERE id = ?').get(vehicleId);

    res.json({
      message: 'Vehicle information updated successfully.',
      vehicle: updatedVehicle
    });
  } catch (err) {
    console.error('Update vehicle error:', err);
    res.status(500).json({ error: 'Failed to update vehicle record.' });
  }
});

// DELETE /api/vehicles/:id - Delete vehicle (DFD 2.0 - Admin only)
router.delete('/:id', authenticateToken, requireAdmin, (req, res) => {
  const vehicleId = parseInt(req.params.id, 10);

  try {
    const result = db.prepare('DELETE FROM vehicles WHERE id = ?').run(vehicleId);
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Vehicle not found.' });
    }

    res.json({ message: 'Vehicle deleted successfully.' });
  } catch (err) {
    console.error('Delete vehicle error:', err);
    res.status(500).json({ error: 'Failed to delete vehicle.' });
  }
});

module.exports = router;
