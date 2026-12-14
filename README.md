# SentinelGRC — Automated Compliance-as-Code Platform

SentinelGRC is a full-stack MERN **Compliance-as-Code** and Security Operations Center (SOC) platform that performs live technical audits against web applications and APIs, mapping real HTTP/TLS security findings to **ISO/IEC 27001:2022** and **India DPDPA (Section 8)** controls.

---

## Key Features

- **Live Compliance-as-Code Scanner Engine** using native Node.js `fetch`, `tls`, `https`, `dns`, and `URL` modules (zero paid APIs or external AI keys).
- **8 Automated Technical Security Controls** covering transport security, TLS certificate health, HTTP hardening headers, CORS policy enforcement, and sensitive artifact exposure (`/.env`, `/.git/config`).
- **SSRF-Hardened Target Validation** permitting only HTTP/HTTPS, blocking private RFC1918/loopback/link-local targets for user-registered endpoints, validating DNS resolution, and checking redirects manually while allowing the bundled `Local Test` demo target.
- **Persistent MongoDB Storage** for compliance control definitions, remediation guides, monitored targets, and chronological audit snapshots.
- **SOC Operations Dashboard** built with React, Vite, and Tailwind CSS featuring executive KPIs, radial compliance gauge, filter tabs, full-text evidence search, remediation slide-over drawer with one-click code copy, historical snapshot inspection, and multi-page **PDF Audit Report** generation.
- **Bundled Vulnerable Demo Target** (`demo-target`) with an explicit hardening block to demonstrate real-time compliance score improvement from vulnerable baseline to hardened posture.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite, Tailwind CSS, Lucide React, Axios, jsPDF, jspdf-autotable |
| **Backend** | Node.js, Express.js, Mongoose, dotenv, cors |
| **Database** | MongoDB |
| **Scanner** | Native Node.js `fetch` (`AbortController`), `tls`, `dns`, `net`, `URL` |
| **Demo Target** | Express.js, cors |

---

## Architecture Diagram

```
+-------------------------------+          +-----------------------------------+
|  React SOC Dashboard (5173)   |  Axios   |   SentinelGRC Express API (5000)  |
|  - KPI Cards & Radial Gauge   | <------> |   - /api/controls                 |
|  - Target Manager & History   |  JSON    |   - /api/targets                  |
|  - Remediation Drawer & PDF   |          |   - /api/scans/run/:targetId      |
+-------------------------------+          +-----------------+-----------------+
                                                             |
                                    +------------------------+------------------------+
                                    |                                                 |
                                    v                                                 v
                       +-------------------------+                      +-----------------------------+
                       |   MongoDB (27017)       |                      |  Scanner Engine             |
                       |   - controls            |                      |  - 8 Live HTTP/TLS Checks   |
                       |   - targets             |                      |  - 6s Timeout / SSRF Guard  |
                       |   - scanresults         |                      +--------------+--------------+
                       +-------------------------+                                     |
                                                                                       v
                                                                        +-----------------------------+
                                                                        |  Demo Target App (5001)     |
                                                                        |  or Public HTTPS Targets    |
                                                                        +-----------------------------+
```

---

## Folder Structure

```text
sentinel-grc/
├── server/
│   ├── config/db.js                # MongoDB connection setup
│   ├── models/
│   │   ├── Control.js              # Compliance control schema
│   │   ├── Target.js               # Monitored application schema
│   │   └── ScanResult.js           # Audit snapshot & evidence schema
│   ├── routes/
│   │   ├── controlRoutes.js        # GET /api/controls
│   │   ├── targetRoutes.js         # GET/POST/DELETE /api/targets
│   │   └── scanRoutes.js           # POST /api/scans/run/:targetId & history
│   ├── controllers/
│   │   ├── targetController.js
│   │   └── scanController.js
│   ├── services/
│   │   └── scannerEngine.js        # 8 real HTTP/TLS compliance checks
│   ├── seed/
│   │   └── seedControls.js         # Auto-seeds 8 controls & demo target
│   ├── middleware/
│   │   └── errorHandler.js         # Centralized JSON error handler
│   ├── utils/
│   │   └── validateTargetUrl.js    # URL validation & SSRF protection
│   ├── .env
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── client/
│   ├── src/
│   │   ├── components/             # SOC UI components
│   │   ├── hooks/useDashboard.js   # Centralized state & API hook
│   │   ├── services/api.js         # Axios API client
│   │   ├── utils/
│   │   │   ├── formatDate.js
│   │   │   └── exportPDF.js        # jsPDF + autoTable report builder
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── .env
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   └── package.json
├── demo-target/
│   ├── server.js                   # Intentionally vulnerable Express app
│   └── package.json
├── .gitignore
└── README.md
```

---

## Prerequisites

- **Node.js** v18+ (tested with Node.js v22.20.0)
- **npm** v9+
- **MongoDB** (Community Server or Docker container) running on `127.0.0.1:27017`

---

## MongoDB Setup

Start MongoDB locally using one of the following options:

- **Local MongoDB binary:**
  ```bash
  mongod
  ```
- **Docker:**
  ```bash
  docker run -d --name sentinel-mongo -p 27017:27017 mongo:7
  ```

---

## Installation Instructions

Install dependencies for each workspace package:

```bash
cd sentinel-grc/server
npm install

cd ../demo-target
npm install

cd ../client
npm install
```

---

## Environment Configuration

### Backend (`server/.env`)

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/sentinel_grc
```

### Frontend (`client/.env`)

```env
VITE_API_URL=http://localhost:5000/api
```

---

## Starting Each Service

Open separate terminals for each service:

1. **MongoDB**
   ```bash
   mongod
   ```
2. **Backend API & Scanner (`http://localhost:5000`)**
   ```bash
   cd sentinel-grc/server
   npm run dev
   ```
3. **Demo Target App (`http://localhost:5001`)**
   ```bash
   cd sentinel-grc/demo-target
   npm run dev
   ```
4. **Frontend SOC Dashboard (`http://localhost:5173`)**
   ```bash
   cd sentinel-grc/client
   npm run dev
   ```

---

## API Documentation

All responses use a consistent JSON envelope:

```json
{
  "success": true,
  "data": {},
  "message": "Operation completed successfully"
}
```

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Returns API and MongoDB connection status |
| `GET` | `/api/controls` | Returns all 8 seeded ISO 27001 / DPDPA controls |
| `GET` | `/api/targets` | Lists monitored targets sorted newest first |
| `POST` | `/api/targets` | Registers a new public HTTP/HTTPS target |
| `DELETE` | `/api/targets/:id` | Deletes a target and all associated scan history |
| `POST` | `/api/scans/run/:targetId` | Executes all 8 live checks, saves snapshot, updates target |
| `GET` | `/api/scans/target/:targetId` | Returns chronological scan history for a target |

---

## Security Scanner Controls

1. **`ISO-A.8.24` — HTTPS Enforcement**: Verifies direct HTTPS transport or HTTP `301`/`302`/`308` redirect upgrading to `https://`.
2. **`ISO-A.8.24-TLS` — TLS Certificate Validity**: Inspects X.509 peer certificate, issuer, hostname match, and verifies > 30 days remaining via Node `tls`. Plain HTTP fails.
3. **`ISO-A.8.20` — HSTS Header Enforcement**: Inspects `Strict-Transport-Security` for a valid positive `max-age` directive.
4. **`ISO-A.8.9-CF` — Clickjacking Protection**: Verifies `X-Frame-Options` (`DENY` / `SAMEORIGIN`) or `Content-Security-Policy` `frame-ancestors`.
5. **`ISO-A.8.9-MIME` — MIME Sniffing Protection**: Verifies `X-Content-Type-Options: nosniff`.
6. **`ISO-A.8.9-SRV` — Server Banner Suppression**: Checks that `X-Powered-By` is absent and `Server` does not expose detailed software versions.
7. **`DPDP-Sec.8-CORS` — CORS Policy Restriction**: Flags wildcard `*` or arbitrary origin reflection in `Access-Control-Allow-Origin`.
8. **`DPDP-Sec.8-PATH` — Sensitive File Exposure**: Probes `GET /.env` and `GET /.git/config`, passing only if both return `403` or `404` (never saves file contents).

### Security Limitations

- SentinelGRC is a **configuration-assessment tool**, not a full penetration-testing engine or vulnerability exploit scanner.
- User-registered targets reject `localhost`, private IPv4/IPv6 ranges, and link-local metadata endpoints to prevent SSRF. Only the seeded `Demo Vulnerable App` (`http://localhost:5001`, `Local Test`) is permitted to target loopback.
- HSTS headers sent over plaintext HTTP (`http://localhost:5001`) satisfy header inspection in the local demo, but browsers strictly ignore HSTS unless served over HTTPS.

---

## Live Demonstration Scenario

1. Start MongoDB, `server`, `demo-target`, and `client`.
2. Open `http://localhost:5173`. **Demo Vulnerable App** (`http://localhost:5001`) is pre-seeded.
3. Click **Run Audit**. All 8 checks run live against port `5001`, yielding **0%** (`0 / 8 Passed`, Non-Compliant).
4. Open `demo-target/server.js`, uncomment the `DEMO HARDENING CONFIGURATION` block, save, and restart `demo-target`.
5. Click **Run Audit** again. The 6 HTTP-layer controls now pass (`75%`, `6 / 8 Passed`, At Risk), while HTTPS/TLS checks accurately remain `FAIL` because the local demo runs over plain HTTP.
6. Click **View Fix** on any control to view MongoDB-backed remediation code, copy snippets with **Copy Code**, inspect earlier snapshots in **Audit History**, and click **Export Audit Report (PDF)** to download a formatted multi-page report.

---

## Troubleshooting

- **Server fails to start (`MongoServerSelectionError`)**: Ensure `mongod` is running on `127.0.0.1:27017` and `server/.env` matches your connection URI.
- **`POST /api/targets` returns HTTP 400 for localhost/private IP**: SSRF protection blocks private and loopback addresses for user-created targets; test public HTTPS domains or use the pre-seeded `Demo Vulnerable App`.
- **Port already in use (`EADDRINUSE`)**: Verify ports `5000`, `5001`, and `5173` are free before starting services.

---

## Screenshots

- `[Placeholder: Executive Dashboard & Active Scan Posture]`
- `[Placeholder: Compliance Controls Table & Remediation Drawer]`
- `[Placeholder: Exported PDF Audit Report]`
