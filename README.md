# GigShield Pro 🛡️ - AI-Powered Parametric Insurance for Gig Workers

**GigShield Pro** is a cutting-edge, production-ready insurance platform designed specifically for the gig economy (Swiggy, Zomato, Blinkit riders). It automates income loss protection against environmental disruptions like extreme weather and air quality issues, with **zero manual claims** and **instant payouts**.

---

## 🚀 Key Features

### 🧠 Smart Risk Engine
- **Visible AI Math**: Calculates risk scores (0-100) using a real-time normalized formula:  
  `score = (AQI / 500 * 40) + (Rainfall / 100 * 30) + (Temp / 50 * 30)`
- **Dynamic Pricing**: Premium adjustments happen in real-time based on your specific city's risk profile.

### ⚡ Automated Parametric Triggers
- **Sensor Telemetry**: Connects directly to **OpenWeatherMap API** to monitor AQI, Rainfall, and Temperature.
- **Auto-Payouts**: Claims are triggered automatically when limits are breached:
  - 🌫️ **AQI > 300**
  - 🌧️ **Rainfall > 50mm**
  - 🌡️ **Temperature > 45°C**
- **Transparent Ledger**: Every payout is logged with the exact formula used: `Payout = Hourly Rate × Hours Lost`.

### 🚨 Native Fraud Detection
- **Smart Cooldowns**: Flags suspicious activity (e.g., multiple claims within 5 minutes).
- **Audit Trails**: Every claim is analyzed for GPS anomalies and rule-matching accuracy.

---

## 📸 Presentation / UI

![Dashboard Screenshot](./screenshots/media__1775167082549.png)
*(Live Monitoring, Risk Engine, and Automated Claim Ledger)*

---

## 🛠️ Technology Stack

- **Frontend**: React.js, Tailwind CSS (v3), Framer Motion, Recharts, Lucide Icons.
- **Backend**: Node.js, Express.
- **Database**: MongoDB (Local / In-Memory Fallback).
- **APIs**: OpenWeatherMap (Geocoding, Weather, Air Pollution).

---

## 🚀 Quick Setup for Judges

The project is unified into a single monorepo for effortless local testing.

1.  **Clone and Install**:
    ```bash
    npm run install-all
    ```
2.  **Setup API Key**:
    Add your OpenWeatherMap API key to `server/.env`:
    `OPENWEATHER_API_KEY=your_key_here`
3.  **Build and Start**:
    ```bash
    npm run build && npm start
    ```
4.  **Access**: Open **[http://localhost:5001](http://localhost:5001)**

---

## 🌍 Deployment

You can deploy this repository instantly to **Render** or **Railway**. 
- The backend serves the frontend production build automatically from the `/client/dist` directory.
- Use the `npm start` command for the Web Service.

---

*Built with ❤️ for the Gig Economy.*
