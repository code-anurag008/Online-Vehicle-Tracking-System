# Online Vehicle Tracking System

A full-stack, enterprise-grade fleet telematics and GPS vehicle tracking web application built to fulfill all functional and non-functional requirements specified in the **Software Requirements Specification (SRS)**, **Software Project Management Plan (SPMP)**, and **System Data Flow Diagrams (DFD Level 0, Level 1, and Level 2 for Process 3.0)**.

---

## 🛠️ Technology Stack

- **Frontend**: React 19, Vite, Leaflet, OpenStreetMap, Lucide Icons
- **Backend**: Node.js v24, Express.js 5
- **Database**: SQLite (`node:sqlite` DatabaseSync)
- **Security & Auth**: Role-Based Access Control (Admin & Authorised User), JWT (JSON Web Tokens), BCrypt Password Hashing
- **Mapping & Geolocation**: Leaflet.js with CartoDB Dark Matter & OpenStreetMap tiles, custom vehicle markers with heading arrows, route polyline corridors, and tolerance buffers
- **GPS Telemetry Simulation**: Built-in background GPS simulator with real-time route pathing, speed calculation, and anomaly injection (overspeed, route deviation, and signal loss)

---

## 📋 System Architecture & Functional Requirements Coverage

| SRS Requirement | DFD Process | Database Store | Implementation Details |
|---|---|---|---|
| **User Management (3.2.1)** | DFD 1.0 (User Management) | `D1 User Database` | Admin can Create, Edit, Disable/Enable accounts. Secure JWT authentication, bcrypt passwords, Role-Based Access Control (`admin` / `user`). |
| **Vehicle Management (3.2.2)** | DFD 2.0 (Vehicle Management) | `D2 Vehicle Database` | Admin CRUD for vehicles (Registration No, Type: Truck/Van/Car/Bus, Driver Name, Phone, Status, Speed Limit). Validation against duplicate registration numbers. |
| **Live Vehicle Tracking (3.2.3)** | DFD 3.0 (Live Vehicle Tracking), 3.1-3.4 | `D2 Vehicle DB`, `D4 Tracking DB` | Real-time Leaflet map displaying active fleet with custom icons, color-coded status, directional heading, live speed gauge, and automatic polling every 3s. |
| **Route Management (3.2.4)** | DFD 4.0 (Route Management) | `D3 Route Database` | Define routes with origin, destination, waypoints, vehicle assignment, and route tolerance corridor (in meters). Visualized on map. |
| **Tracking History (3.2.5)** | DFD 5.0 (Tracking History) | `D4 Tracking Database` | Historical vehicle route playback with animated scrubber (Play/Pause, 1x/2x/5x), distance calculations, max speed, average speed, and waypoint logs. |
| **Alerts & Notifications (3.2.6)** | DFD 6.0 (Alerts & Notifications) | `Alerts Table` | Automated real-time incident detection: **Overspeeding** (speed > threshold), **Route Deviation** (distance > tolerance corridor), and **GPS Offline** (no update > 5 min). |
| **Reports (3.2.7)** | DFD 7.0 (Reports) | `D4 Tracking DB`, `Alerts` | Multi-category reports: Vehicle Mileage & Usage Summary, Speed & Incident Violations, and Route Compliance. Export to CSV & Print support. |
| **Search & Filter Vehicles (3.2.8)** | DFD 8.0 (Search & Filter) | `D2 Vehicle Database` | Search by vehicle registration number or driver name, filter by status (Active, Moving, Stopped, Maintenance, Inactive) and type (Truck, Van, Car, Bus). |

---

## 🚀 Default Credentials

The system comes pre-seeded with sample users and fleet vehicles:

| Role | Email Address | Password | Permissions |
|---|---|---|---|
| **System Administrator** | `admin@fleet.com` | `admin123` | Full CRUD across Users, Vehicles, Routes, Alerts, Reports, and Live Tracking |
| **Authorised User (Operator)** | `operator@fleet.com` | `user123` | Live Fleet Tracking, Vehicle Search & Filter, Tracking History Playback, Alerts Review, and Reports Generation |

---

## 🏃 Running the Application

### 1. Start the Combined Server (Backend + Built Frontend)
```bash
npm start
```
The server will start on **`http://localhost:5000`** and serve both the REST API and the built React frontend application.

### 2. Development Mode
To run backend and Vite frontend separately with hot reloading:
```bash
# Terminal 1: Backend Server
npm run server

# Terminal 2: Vite React Frontend
npm run client
```

---

## 📡 REST API Reference

### Authentication
- `POST /api/auth/login` - Authenticate and receive JWT token
- `GET /api/auth/me` - Get current authenticated user profile

### User Management (Admin Only - DFD 1.0)
- `GET /api/users` - List all system users
- `POST /api/users` - Create a new user account
- `PUT /api/users/:id` - Edit user details, role, or toggle active status
- `DELETE /api/users/:id` - Delete user account

### Vehicle Management & Search (DFD 2.0 & 8.0)
- `GET /api/vehicles?search=&status=&type=` - List, search, and filter vehicles
- `GET /api/vehicles/:id` - Retrieve vehicle details with assigned route
- `POST /api/vehicles` - Register a new vehicle (Admin only)
- `PUT /api/vehicles/:id` - Edit vehicle details (Admin only)
- `DELETE /api/vehicles/:id` - Delete vehicle (Admin only)

### Live Tracking & GPS Telemetry (DFD 3.0, 3.1-3.4, 5.0)
- `GET /api/tracking/live` - Current coordinates, speed, heading, and status of fleet
- `POST /api/tracking/gps` - Direct GPS hardware ingestion endpoint (Validates latitude, longitude, speed, vehicle ID, updates vehicle status, records history point, evaluates alerts)
- `GET /api/tracking/history?vehicleId=&startDate=&endDate=` - Past route positions, total distance (km), max/average speed, and timeline

### Route Corridor Management (DFD 4.0)
- `GET /api/routes` - View all defined routes
- `POST /api/routes` - Create route with waypoints and tolerance corridor (Admin only)
- `PUT /api/routes/:id` - Update route (Admin only)
- `DELETE /api/routes/:id` - Delete route (Admin only)

### Alerts & Notifications (DFD 6.0)
- `GET /api/alerts?vehicleId=&alertType=&unreadOnly=` - List fleet alerts and statistics
- `PUT /api/alerts/:id/read` - Mark alert as read
- `POST /api/alerts/mark-all-read` - Mark all alerts as read
- `DELETE /api/alerts/:id` - Delete alert

### Reports & Export (DFD 7.0)
- `GET /api/reports/summary` - Fleet overview statistics
- `GET /api/reports/generate?reportType=&vehicleId=&startDate=&endDate=` - Generate reports (usage, alerts, routes)
- `GET /api/reports/export-csv?reportType=&vehicleId=&startDate=&endDate=` - Download real CSV file report

### GPS Telemetry Simulator
- `GET /api/simulator/status` - Check simulation status
- `POST /api/simulator/toggle` - Start or pause simulation
- `POST /api/simulator/trigger` - Inject anomalies (`overspeed`, `deviation`, `offline`, `reset`)
