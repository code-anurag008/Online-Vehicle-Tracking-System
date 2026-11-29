const { DatabaseSync } = require('node:sqlite');
const path = require('node:path');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, 'tracking_system.db');
const db = new DatabaseSync(dbPath);

// Enable foreign keys
db.exec('PRAGMA foreign_keys = ON;');

// Initialize tables as per SRS & DFD specifications:
// D1: User Database
// D2: Vehicle Database
// D3: Route Database
// D4: Tracking Database
// Alerts & Notifications
function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin', 'user')),
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS vehicles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reg_no TEXT UNIQUE NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('Truck', 'Van', 'Car', 'Bus')),
      driver_name TEXT NOT NULL,
      driver_phone TEXT,
      status TEXT NOT NULL DEFAULT 'Active' CHECK(status IN ('Active', 'Inactive', 'Maintenance', 'Moving', 'Stopped')),
      speed_threshold REAL DEFAULT 70.0,
      current_latitude REAL,
      current_longitude REAL,
      current_speed REAL DEFAULT 0.0,
      heading REAL DEFAULT 0.0,
      last_updated DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS routes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      vehicle_id INTEGER REFERENCES vehicles(id) ON DELETE SET NULL,
      origin TEXT NOT NULL,
      destination TEXT NOT NULL,
      waypoints TEXT NOT NULL, -- JSON string of [{lat, lng, name}]
      route_tolerance_meters REAL DEFAULT 200.0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS tracking_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      vehicle_id INTEGER NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      speed REAL NOT NULL,
      status TEXT NOT NULL,
      heading REAL DEFAULT 0,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS alerts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      vehicle_id INTEGER NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
      alert_type TEXT NOT NULL, -- 'Overspeed', 'Route Deviation', 'Offline / No Tracking'
      message TEXT NOT NULL,
      latitude REAL,
      longitude REAL,
      speed REAL,
      severity TEXT DEFAULT 'warning', -- 'info', 'warning', 'critical'
      is_read INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Seed default data if users table is empty
  const countUsersStmt = db.prepare('SELECT COUNT(*) as count FROM users');
  const userCount = countUsersStmt.get().count;

  if (userCount === 0) {
    seedInitialData();
  }
}

function seedInitialData() {
  console.log('Seeding initial admin and operator user accounts...');

  // 1. Seed Users (1 Admin & 1 User only)
  const salt = bcrypt.genSaltSync(10);
  const adminPass = bcrypt.hashSync('admin123', salt);
  const userPass = bcrypt.hashSync('user123', salt);

  const insertUser = db.prepare(`
    INSERT INTO users (name, email, password, role, is_active)
    VALUES (?, ?, ?, ?, ?)
  `);

  insertUser.run('System Administrator', 'admin@fleet.com', adminPass, 'admin', 1);
  insertUser.run('Operations Operator', 'operator@fleet.com', userPass, 'user', 1);

  console.log('Database initialized with 1 Admin and 1 User. All vehicles/routes/alerts empty.');
}

// Auto-initialize tables on startup
initDatabase();

module.exports = {
  db,
  initDatabase
};
