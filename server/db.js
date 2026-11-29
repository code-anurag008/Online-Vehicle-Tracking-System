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
  console.log('Seeding initial data into SQLite database...');

  // 1. Seed Users (Admin & User)
  const salt = bcrypt.genSaltSync(10);
  const adminPass = bcrypt.hashSync('admin123', salt);
  const userPass = bcrypt.hashSync('user123', salt);

  const insertUser = db.prepare(`
    INSERT INTO users (name, email, password, role, is_active)
    VALUES (?, ?, ?, ?, ?)
  `);

  insertUser.run('System Administrator', 'admin@fleet.com', adminPass, 'admin', 1);
  insertUser.run('Operations Operator', 'operator@fleet.com', userPass, 'user', 1);

  // 2. Seed Sample Fleet Vehicles (around Kolkata / Salt Lake Sector V)
  const insertVehicle = db.prepare(`
    INSERT INTO vehicles (reg_no, type, driver_name, driver_phone, status, speed_threshold, current_latitude, current_longitude, current_speed, heading, last_updated)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
  `);

  // Coordinates around Kolkata: Techno Main Salt Lake / Sector V: 22.5760, 88.4320
  const vehiclesData = [
    { reg: 'WB-01-TK-1082', type: 'Truck', driver: 'Rajesh Sharma', phone: '+91 98301 22345', status: 'Moving', speed: 52.0, lat: 22.5760, lng: 88.4320, heading: 45, limit: 65 },
    { reg: 'WB-02-VN-3391', type: 'Van', driver: 'Amit Das', phone: '+91 98311 44556', status: 'Moving', speed: 44.5, lat: 22.5835, lng: 88.4230, heading: 90, limit: 60 },
    { reg: 'WB-03-BS-7720', type: 'Bus', driver: 'Subhash Roy', phone: '+91 98322 66778', status: 'Stopped', speed: 0.0, lat: 22.5695, lng: 88.4110, heading: 180, limit: 50 },
    { reg: 'WB-04-CR-9045', type: 'Car', driver: 'Priya Mukherjee', phone: '+91 98333 88990', status: 'Moving', speed: 78.0, lat: 22.5640, lng: 88.4410, heading: 270, limit: 70 },
    { reg: 'WB-05-TK-5511', type: 'Truck', driver: 'Bikram Sen', phone: '+91 98344 11223', status: 'Maintenance', speed: 0.0, lat: 22.5890, lng: 88.4480, heading: 0, limit: 65 },
  ];

  for (const v of vehiclesData) {
    insertVehicle.run(v.reg, v.type, v.driver, v.phone, v.status, v.limit, v.lat, v.lng, v.speed, v.heading);
  }

  // 3. Seed Defined Routes
  const insertRoute = db.prepare(`
    INSERT INTO routes (name, vehicle_id, origin, destination, waypoints, route_tolerance_meters)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  // Route 1: Sector V Tech Hub to Newtown Eco Park
  const waypointsRoute1 = JSON.stringify([
    { lat: 22.5725, lng: 88.4310, name: 'Salt Lake Sector V Central' },
    { lat: 22.5760, lng: 88.4320, name: 'Techno Main Salt Lake' },
    { lat: 22.5830, lng: 88.4450, name: 'Mahisbathan Junction' },
    { lat: 22.5950, lng: 88.4680, name: 'Newtown Major Arterial Road' },
    { lat: 22.6050, lng: 88.4710, name: 'Eco Park Gate 1' },
    { lat: 22.6180, lng: 88.4650, name: 'Chinar Park Crossing' }
  ]);
  insertRoute.run('Route A - Sector V to Newtown Express', 1, 'Salt Lake Sector V', 'Chinar Park', waypointsRoute1, 200.0);

  // Route 2: City Center 1 to Salt Lake Stadium Corridor
  const waypointsRoute2 = JSON.stringify([
    { lat: 22.5880, lng: 88.4080, name: 'City Centre 1 Salt Lake' },
    { lat: 22.5835, lng: 88.4230, name: 'Karunamoyee Bus Terminus' },
    { lat: 22.5730, lng: 88.4180, name: 'Central Park East Gate' },
    { lat: 22.5695, lng: 88.4110, name: 'Salt Lake Stadium Metro' },
    { lat: 22.5640, lng: 88.4020, name: 'EM Bypass Connector' }
  ]);
  insertRoute.run('Route B - City Centre to EM Bypass Corridor', 2, 'City Centre 1', 'EM Bypass', waypointsRoute2, 150.0);

  // Route 3: Howrah Station to Sector V Shuttle
  const waypointsRoute3 = JSON.stringify([
    { lat: 22.5840, lng: 88.3430, name: 'Howrah Railway Station' },
    { lat: 22.5850, lng: 88.3750, name: 'Sealdah Flyover' },
    { lat: 22.5720, lng: 88.3980, name: 'Ultadanga Bypass' },
    { lat: 22.5695, lng: 88.4110, name: 'Salt Lake Stadium' },
    { lat: 22.5760, lng: 88.4320, name: 'Techno Main Campus' }
  ]);
  insertRoute.run('Route C - Howrah to Sector V Metro Shuttle', 3, 'Howrah Station', 'Techno Main Salt Lake', waypointsRoute3, 250.0);

  // Route 4: Airport to Science City Rapid Corridor
  const waypointsRoute4 = JSON.stringify([
    { lat: 22.6450, lng: 88.4410, name: 'Kolkata International Airport' },
    { lat: 22.6100, lng: 88.4280, name: 'VIP Road Kaikhali' },
    { lat: 22.5835, lng: 88.4230, name: 'Salt Lake Bypass' },
    { lat: 22.5640, lng: 88.4410, name: 'EM Bypass South' },
    { lat: 22.5400, lng: 88.3950, name: 'Science City' }
  ]);
  insertRoute.run('Route D - Airport to Science City Express', 4, 'NSCBI Airport', 'Science City', waypointsRoute4, 300.0);

  // 4. Seed Historical Tracking Points for Vehicles (past 24 hours)
  const insertHistory = db.prepare(`
    INSERT INTO tracking_history (vehicle_id, latitude, longitude, speed, status, heading, timestamp)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const now = Date.now();
  // Generate 15 historical points for vehicle 1 along Route A
  const r1Points = JSON.parse(waypointsRoute1);
  for (let i = 0; i < 15; i++) {
    const fraction = i / 14;
    const pIndex = Math.min(Math.floor(fraction * (r1Points.length - 1)), r1Points.length - 2);
    const subFraction = (fraction * (r1Points.length - 1)) - pIndex;
    const lat = r1Points[pIndex].lat + (r1Points[pIndex + 1].lat - r1Points[pIndex].lat) * subFraction;
    const lng = r1Points[pIndex].lng + (r1Points[pIndex + 1].lng - r1Points[pIndex].lng) * subFraction;
    const speed = 40 + Math.sin(i) * 15;
    const time = new Date(now - (15 - i) * 8 * 60 * 1000).toISOString().replace('T', ' ').substring(0, 19);
    insertHistory.run(1, lat, lng, Math.max(0, speed), speed > 5 ? 'Moving' : 'Stopped', 45, time);
  }

  // Generate 12 historical points for vehicle 2 along Route B
  const r2Points = JSON.parse(waypointsRoute2);
  for (let i = 0; i < 12; i++) {
    const fraction = i / 11;
    const pIndex = Math.min(Math.floor(fraction * (r2Points.length - 1)), r2Points.length - 2);
    const subFraction = (fraction * (r2Points.length - 1)) - pIndex;
    const lat = r2Points[pIndex].lat + (r2Points[pIndex + 1].lat - r2Points[pIndex].lat) * subFraction;
    const lng = r2Points[pIndex].lng + (r2Points[pIndex + 1].lng - r2Points[pIndex].lng) * subFraction;
    const speed = 35 + Math.cos(i) * 12;
    const time = new Date(now - (12 - i) * 10 * 60 * 1000).toISOString().replace('T', ' ').substring(0, 19);
    insertHistory.run(2, lat, lng, Math.max(0, speed), speed > 5 ? 'Moving' : 'Stopped', 90, time);
  }

  // 5. Seed Alerts (DFD 6.0 requirement: Overspeed, Route Deviation, Offline)
  const insertAlert = db.prepare(`
    INSERT INTO alerts (vehicle_id, alert_type, message, latitude, longitude, speed, severity, is_read, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now', '-25 minutes'))
  `);

  insertAlert.run(
    4,
    'Overspeed',
    'Vehicle WB-04-CR-9045 exceeded speed threshold: 78.0 km/h (Limit: 70 km/h)',
    22.5640,
    88.4410,
    78.0,
    'critical',
    0
  );

  insertAlert.run(
    2,
    'Route Deviation',
    'Vehicle WB-02-VN-3391 moved 265m outside defined Route B tolerance (200m limit)',
    22.5850,
    88.4270,
    42.0,
    'warning',
    0
  );

  insertAlert.run(
    5,
    'Offline / No Tracking',
    'Vehicle WB-05-TK-5511 has not transmitted tracking data for over 5 minutes (Last seen in Salt Lake Sector V)',
    22.5890,
    88.4480,
    0.0,
    'info',
    1
  );

  console.log('Database initialized and seed data loaded successfully.');
}

// Auto-initialize tables on startup
initDatabase();

module.exports = {
  db,
  initDatabase
};
