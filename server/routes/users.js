const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { db } = require('../db');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

// All endpoints in this route require Admin role
router.use(authenticateToken, requireAdmin);

// GET /api/users - List all users
router.get('/', (req, res) => {
  try {
    const users = db.prepare(`
      SELECT id, name, email, role, is_active, created_at, updated_at
      FROM users
      ORDER BY id ASC
    `).all();
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve users.' });
  }
});

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;

// POST /api/users - Create new user account
router.post('/', (req, res) => {
  const { name, email, password, role } = req.body;

  if (!name || !email || !password || !role) {
    return res.status(400).json({ error: 'All fields (name, email, password, role) are required.' });
  }

  const cleanEmail = email.trim().toLowerCase();
  if (!EMAIL_REGEX.test(cleanEmail)) {
    return res.status(400).json({ error: 'Please provide a valid email address.' });
  }

  if (String(password).trim().length < MIN_PASSWORD_LENGTH) {
    return res.status(400).json({ error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.` });
  }

  if (!['admin', 'user'].includes(role)) {
    return res.status(400).json({ error: 'Role must be either "admin" or "user".' });
  }

  try {
    // Check duplicate email
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
    if (existing) {
      return res.status(409).json({ error: 'A user with this email address already exists.' });
    }

    const salt = bcrypt.genSaltSync(10);
    const hash = bcrypt.hashSync(password, salt);

    const result = db.prepare(`
      INSERT INTO users (name, email, password, role, is_active)
      VALUES (?, ?, ?, ?, 1)
    `).run(name.trim(), cleanEmail, hash, role);

    const newUser = db.prepare(`
      SELECT id, name, email, role, is_active, created_at
      FROM users WHERE id = ?
    `).get(result.lastInsertRowid);

    res.status(201).json({
      message: 'User account created successfully.',
      user: newUser
    });
  } catch (err) {
    console.error('Create user error:', err);
    res.status(500).json({ error: 'Failed to create user account.' });
  }
});

// PUT /api/users/:id - Edit user account
router.put('/:id', (req, res) => {
  const userId = parseInt(req.params.id, 10);
  const { name, email, role, is_active, password } = req.body;

  try {
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    // Validate email format if provided
    if (email !== undefined) {
      const cleanEmail = email.trim().toLowerCase();
      if (!EMAIL_REGEX.test(cleanEmail)) {
        return res.status(400).json({ error: 'Please provide a valid email address.' });
      }
      if (cleanEmail !== user.email) {
        const existing = db.prepare('SELECT id FROM users WHERE email = ? AND id != ?').get(cleanEmail, userId);
        if (existing) {
          return res.status(409).json({ error: 'Email address already in use by another user.' });
        }
      }
    }

    if (password && password.trim().length > 0 && password.trim().length < MIN_PASSWORD_LENGTH) {
      return res.status(400).json({ error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.` });
    }

    const updatedName = name ? name.trim() : user.name;
    const updatedEmail = email ? email.trim().toLowerCase() : user.email;
    const updatedRole = role && ['admin', 'user'].includes(role) ? role : user.role;
    const updatedActive = typeof is_active === 'boolean' ? (is_active ? 1 : 0) : (is_active !== undefined ? Number(is_active) : user.is_active);

    if (password && password.trim().length > 0) {
      const salt = bcrypt.genSaltSync(10);
      const hash = bcrypt.hashSync(password.trim(), salt);
      db.prepare(`
        UPDATE users
        SET name = ?, email = ?, role = ?, is_active = ?, password = ?, updated_at = datetime('now')
        WHERE id = ?
      `).run(updatedName, updatedEmail, updatedRole, updatedActive, hash, userId);
    } else {
      db.prepare(`
        UPDATE users
        SET name = ?, email = ?, role = ?, is_active = ?, updated_at = datetime('now')
        WHERE id = ?
      `).run(updatedName, updatedEmail, updatedRole, updatedActive, userId);
    }

    const updatedUser = db.prepare(`
      SELECT id, name, email, role, is_active, updated_at
      FROM users WHERE id = ?
    `).get(userId);

    res.json({
      message: 'User account updated successfully.',
      user: updatedUser
    });
  } catch (err) {
    console.error('Update user error:', err);
    res.status(500).json({ error: 'Failed to update user account.' });
  }
});

// DELETE /api/users/:id - Delete user account (cannot delete self)
router.delete('/:id', (req, res) => {
  const userId = parseInt(req.params.id, 10);

  if (req.user.id === userId) {
    return res.status(400).json({ error: 'You cannot delete your own active administrator account.' });
  }

  try {
    const result = db.prepare('DELETE FROM users WHERE id = ?').run(userId);
    if (result.changes === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }
    res.json({ message: 'User account deleted successfully.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete user account.' });
  }
});

module.exports = router;
