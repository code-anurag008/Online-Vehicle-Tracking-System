const express = require('express');
const cors = require('cors');
const path = require('node:path');
const { initDatabase } = require('./db');
const { simulator } = require('./simulator');

// Route modules
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const vehicleRoutes = require('./routes/vehicles');
const trackingRoutes = require('./routes/tracking');
const routeRoutes = require('./routes/routes');
const alertRoutes = require('./routes/alerts');
const reportRoutes = require('./routes/reports');
const simulatorRoutes = require('./routes/simulatorRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS for frontend development
app.use(cors());
app.use(express.json());

// Initialize SQLite database and tables
initDatabase();

// Mount REST API endpoints matching DFD Architecture
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/vehicles', vehicleRoutes);
app.use('/api/tracking', trackingRoutes);
app.use('/api/routes', routeRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/simulator', simulatorRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ONLINE',
    system: 'Online Vehicle Tracking System',
    timestamp: new Date().toISOString()
  });
});

// Serve frontend static build if built
const clientDist = path.join(__dirname, '..', 'client', 'dist');
app.use(express.static(clientDist));

// Catch-all handler for SPA fallback in Express 5
app.use((req, res, next) => {
  if (req.method === 'GET' && !req.path.startsWith('/api')) {
    const indexPath = path.join(clientDist, 'index.html');
    return res.sendFile(indexPath, (err) => {
      if (err) {
        res.status(200).send('Online Vehicle Tracking System Backend API is running on port ' + PORT);
      }
    });
  }
  next();
});

// Start simulated GPS movement
simulator.start();

const server = app.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(` Online Vehicle Tracking System Server Started `);
  console.log(` Port: http://localhost:${PORT} `);
  console.log(` Default Admin: admin@fleet.com / admin123 `);
  console.log(` Default User:  operator@fleet.com / user123 `);
  console.log(`=======================================================`);
});

module.exports = { app, server };
