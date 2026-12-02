A web app to track vehicles on a map in real time. See where each vehicle is, how fast it is going, review its past trips, and get alerts when something goes wrong.

**🌐 Live demo:** https://code-anurag008.github.io/Online-Vehicle-Tracking-System/

<img width="960" height="476" alt="Screenshot 2026-12-02 131136" src="https://github.com/user-attachments/assets/4415ef2e-93d6-4d5f-8276-188ecd37c774" />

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
<img width="956" height="474" alt="Screenshot 2026-12-02 131724" src="https://github.com/user-attachments/assets/bffc3989-d065-40dc-812e-21ba57c6ed56" />


**Route management**
<img width="960" height="474" alt="Screenshot 2026-12-02 131733" src="https://github.com/user-attachments/assets/e601b382-c42d-471e-8d69-530dacba9741" />


**Tracking history**
<img width="960" height="474" alt="Screenshot 2026-12-02 131747" src="https://github.com/user-attachments/assets/b2cf1e3a-6e35-4ea1-9fc8-ff0184cbec6c" />


**Reports**
<img width="960" height="424" alt="Screenshot 2026-12-02 131801" src="https://github.com/user-attachments/assets/27b6c3d1-a035-4c5d-a093-ecd1244b709e" />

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


## Built with

- **Frontend:** React, Vite, Leaflet
- **Backend:** Node.js, Express
- **Database:** SQLite
- **Login:** JWT and bcrypt
- **Maps:** Google Maps street tiles and Esri satellite tiles
