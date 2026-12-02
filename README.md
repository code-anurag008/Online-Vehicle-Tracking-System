<img width="960" height="476" alt="Screenshot 2026-12-02 131136" src="https://github.com/user-attachments/assets/6fdeafe3-c91f-4dd7-a848-e56a2d8de13a" /><img width="960" height="476" alt="image" src="https://github.com/user-attachments/assets/4cef7182-70ca-4e21-8566-35f37da43923" /># FleetTrack – Online Vehicle Tracking System

A web app to track vehicles on a map in real time. See where each vehicle is, how fast it is going, review its past trips, and get alerts when something goes wrong.

**🌐 Live demo:** https://code-anurag008.github.io/Online-Vehicle-Tracking-System/


## Features

- **Live tracking:** vehicles move on a map with their speed and status. Switch between street and satellite view.
- **Vehicle management:** register, edit, delete, search and filter vehicles.
- **Route management:** create routes with waypoints and a ±200 m tolerance corridor.
- **Tracking history:** pick a vehicle and dates to see its path, distance, max speed and average speed.
- **Alerts:** get notified about overspeeding and leaving the route.
- **Reports:** mileage and usage, alerts and route reports. Print them or export CSV.
- **User management:** admins can add, edit, disable and delete users.
- **GPS simulator:** try everything without a real GPS device.

## Screenshots

**Vehicle management**

![Vehicles](docs/screenshots/vehicles.png)

**Route management**

![Routes](docs/screenshots/routes.png)

**Tracking history**

![History](docs/screenshots/history.png)

**Reports**

![Reports](docs/screenshots/reports.png)

## Two ways to use it

**1. Online demo (GitHub Pages).** Just open the link above. Everything runs in your browser and the data is saved in your browser's local storage. No server or login is needed.

**2. Full version (Node.js + SQLite).** Run it on your own computer with a real backend, a database and a login system.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.5 or newer.

```bash
git clone https://github.com/code-anurag008/Online-Vehicle-Tracking-System.git
cd Online-Vehicle-Tracking-System
npm install
npm --prefix client install
npm run build
npm start
```

Open **http://localhost:5000**

### Demo logins (full version only)

- Admin: `admin@fleet.com` / `admin123`
- Operator: `operator@fleet.com` / `user123`

### Who can do what

- **Admin:** everything, including vehicles, routes and users.
- **Operator:** view the map, history, alerts and reports, and use the simulator. Cannot change vehicles, routes or users.

## Deploy online (optional)

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/code-anurag008/Online-Vehicle-Tracking-System)

## Built with

- **Frontend:** React, Vite, Leaflet
- **Backend:** Node.js, Express
- **Database:** SQLite
- **Login:** JWT and bcrypt
- **Maps:** Google Maps street tiles and Esri satellite tiles
