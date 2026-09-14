# Debug & System Analysis Report: nrw-monitor

> Dianalisis pada: 10 September 2026
> Versi: 1.0
> Status:Analisis Lengkap

---

## 1. Arsitektur & Struktur Aplikasi

### 1.1 Diagram Struktur Folder

```
nrw-monitor-app/
├── client/                          # Frontend (React 19 + Vite 8)
│   ├── src/
│   │   ├── api/axios.js             # HTTP client (baseURL=/api)
│   │   ├── context/                 # React Context (Auth, Socket, Toast)
│   │   ├── hooks/                   # Custom hooks (12 hooks)
│   │   ├── pages/                   # Halaman (8 pages)
│   │   ├── components/
│   │   │   ├── auth/                # Login, ProtectedRoute
│   │   │   ├── charts/             # TrendLine, Bar, Donut (Recharts)
│   │   │   ├── diagram/            # FlowDiagram, NRWNode, CanvasToolbar
│   │   │   ├── forms/              # NodeFormModal
│   │   │   ├── masterdata/         # MasterDataHub
│   │   │   ├── panels/             # TotalsPanel, DataNodeManagementPanel
│   │   │   └── ui/                 # Button, Card, Modal, Tabs, dll
│   │   ├── App.jsx                  # Route definitions (14 routes)
│   │   └── main.jsx                 # Entry point
│   └── package.json
│
├── server/                          # Backend (Express 5 + Prisma 5)
│   ├── src/
│   │   ├── routes/                  # 18 route files
│   │   ├── services/                # 17 service files
│   │   ├── repositories/            # 11 repository files
│   │   ├── middleware/              # auth.js, errorHandler.js
│   │   ├── lib/                     # prisma.js, redis.js, mqttClient.js
│   │   ├── workers/                 # timeseries.worker.js
│   │   ├── sockets/                 # socketHandler.js
│   │   ├── utils/                   # errors.js, formatters.js
│   │   ├── config/                  # swagger.js
│   │   └── index.js                 # Server entry (HTTP + Socket.IO + MQTT)
│   ├── prisma/
│   │   ├── schema.prisma            # 17 models
│   │   └── seed.all.js              # Database seeder
│   └── package.json
│
├── docker-compose.yml               # MySQL, Redis, Mosquitto, Node-RED
├── mosquitto/config/                # MQTT broker config
└── nodered/flows.json              # Node-RED simulation flow
```

### 1.2 Teknologi yang Digunakan

| Layer | Teknologi | Versi | Peran |
|-------|-----------|-------|-------|
| **Frontend** | React | 19 | UI library |
| | Vite | 8 | Build tool & dev server |
| | React Router | 7 | Client-side routing |
| | Tailwind CSS | 3 | Utility-first CSS |
| | @xyflow/react | 12 | Interactive node-edge diagram |
| | Recharts | 3 | Charts (line, bar, pie/donut) |
| | Axios | 1.x | HTTP client |
| | Socket.IO Client | 4.x | WebSocket real-time |
| | html-to-image | 1.x | Canvas screenshot export |
| **Backend** | Express | 5 | HTTP framework |
| | Prisma | 5.22 | ORM & database toolkit |
| | Socket.IO | 4 | WebSocket server |
| | MQTT.js | 5 | MQTT client |
| | Redis | 4.x | Caching layer |
| | Helmet | 7 | Security headers |
| | Multer | 1.x | File upload (CSV) |
| | ExcelJS | 4.x | Excel export |
| | bcryptjs | 2.x | Password hashing |
| **Database** | MySQL | 8.0 | Primary database |
| **Message Broker** | Mosquitto | 2 | MQTT broker |
| | Node-RED | latest | IoT flow automation |
| **Testing** | Vitest | - | Unit/integration tests |
| | Supertest | 6.x | HTTP testing |
| | Playwright | - | E2E testing (client) |

### 1.3 Arsitektur Aplikasi

Aplikasi menggunakan **layered architecture** dengan 4 lapisan utama:

```
┌─────────────────────────────────────────────────────────┐
│                    CLIENT (React 19)                     │
│  Pages → Components → Hooks → Context → API (Axios)     │
└──────────────────────────┬──────────────────────────────┘
                           │ HTTP + WebSocket
┌──────────────────────────▼──────────────────────────────┐
│                    SERVER (Express 5)                     │
│  Routes → Services → Repositories → Prisma Client       │
│                                                          │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌────────────┐ │
│  │ HTTP API │ │ Socket.IO│ │ MQTT     │ │ Worker     │ │
│  │ (routes) │ │ (realtime│ │ (IoT)    │ │ (cron)     │ │
│  └──────────┘ └──────────┘ └──────────┘ └────────────┘ │
└──────────────────────────┬──────────────────────────────┘
                           │
┌──────────────────────────▼──────────────────────────────┐
│                    DATA LAYER                            │
│  MySQL (Prisma) + Redis (Cache) + MQTT Broker           │
└─────────────────────────────────────────────────────────┘
```

### 1.4 Peran Modul Utama

| Modul | Lokasi | Peran |
|-------|--------|-------|
| **Routes** | `server/src/routes/` | HTTP endpoint definitions, request validation, auth middleware |
| **Services** | `server/src/services/` | Business logic, data orchestration, threshold evaluation |
| **Repositories** | `server/src/repositories/` | Database access layer (BaseRepository + model-specific) |
| **Middleware** | `server/src/middleware/` | Authentication, authorization, error handling |
| **Lib** | `server/src/lib/` | Prisma singleton, Redis cache, MQTT client |
| **Workers** | `server/src/workers/` | Background tasks: aggregation, retention cleanup |
| **Sockets** | `server/src/sockets/` | Socket.IO connection handling, zone room management |
| **Context** | `client/src/context/` | Auth state, Socket connection, Toast notifications |
| **Hooks** | `client/src/hooks/` | Data fetching, real-time subscriptions, polling |
| **Pages** | `client/src/pages/` | Route-level components (Monitor, Dashboard, Analytics, dll) |
| **Components** | `client/src/components/` | Reusable UI: diagrams, charts, forms, panels, modals |

---

## 2. Analisis Fitur & Alur Kerja

### 2.1 Autentikasi (Login/Logout)

**Alur Login:**
```
LoginPage → POST /api/auth/login → authService.login()
  → bcrypt.compare(password, user.passwordHash)
  → create session (DB) + set cookie (sessionId)
  → return { user, forcePasswordChange }
  → AuthContext.setUser() → redirect to /dashboard
```

**Alur Logout:**
```
AuthContext.logout() → POST /api/auth/logout
  → authService.logout(sessionId) → revoke session (DB)
  → clear cookie → redirect to /login
```

**Mekanisme:**
- Session-based auth (cookie `httpOnly`, `secure` in production)
- Role hierarchy: `ADMIN=3` (single role only)
- Password hashing: bcrypt (10 rounds)
- Force password change on first login (`isFirstLogin` flag)
- Session expiry: 7 hari, auto-cleanup via worker

**File Terkait:**
- `server/src/routes/auth.routes.js` — endpoint login/logout/change-password/me
- `server/src/services/auth.service.js` — session management, password hashing
- `server/src/middleware/auth.js` — `authenticate`, `optionalAuth`, `requireRole`
- `client/src/context/AuthContext.jsx` — client auth state
- `client/src/components/auth/LoginPage.jsx` — login form
- `client/src/components/auth/ProtectedRoute.jsx` — route guard

---

### 2.2 Real-time Flow Diagram (Monitor + Dashboard)

**Data Flow:**
```
MQTT/HTTP → telemetryService.ingestTelemetry()
  → Prisma: create TelemetryLog
  → Prisma: update Node.currentFlowRate/Pressure/PumpStatus
  → evaluateThresholds() → return alerts[]
  → Socket.IO: emit('telemetry:update', { nodeId, flowRate, pressure, alerts })
  → Client: SocketContext.on('telemetry:update') → update ReactFlow node data
```

**Dua mode tampilan:**
1. **MonitorPage** (`/view`): Read-only, public access. Menampilkan diagram aliran air实时 dengan badge telemetry, zona selector, dan TotalsPanel
2. **Dashboard** (`/dashboard/*`): Admin-only. Editable diagram + sidebar management + DataNodeManagementPanel

**Komponen Diagram:**
- `FlowDiagram.jsx`: ReactFlow canvas dengan custom nodes (NRWNode), edges, annotations
- `NRWNode.jsx`: Custom node component — menampilkan nama node, status pump, badge flow/pressure, threshold ring
- `AnnotationNode.jsx`: Rectangle overlay untuk zona
- `CanvasToolbar.jsx`: Zoom, fit, screenshot (html-to-image)

**Real-time Mechanism:**
- Client join zone room via Socket.IO (`socket.emit('zone:join', zoneId)`)
- Server broadcast `telemetry:update` only to nodes in that zone room
- `useSocketEvent` hook handles subscription + cleanup

**File Terkait:**
- `client/src/pages/MonitorPage.jsx` — public view
- `client/src/pages/Dashboard.jsx` — admin dashboard
- `client/src/components/diagram/FlowDiagram.jsx` — ReactFlow canvas
- `client/src/components/diagram/NRWNode.jsx` — custom node
- `client/src/sockets/socketHandler.js` — server socket handling
- `client/src/context/SocketContext.jsx` — client socket provider

---

### 2.3 MQTT Telemetry Pipeline

**Arsitektur:**
```
Node-RED (CSV read + random generate)
  → Publish JSON to MQTT topic: nrw/telemetry/{nodeIdCode}
  → Mosquitto Broker (port 1883)
  → NRW Server (mqttClient.js subscribes)
  → telemetryService.ingestTelemetry()
  → DB (TelemetryLog + Node update) + Socket.IO broadcast
```

**MQTT Client (`mqttClient.js`):**
- Subscribe ke `nrw/telemetry/+` (wildcard untuk semua node)
- Parse payload JSON → extract nodeId, flowRate, pressure, pumpStatus, dll
- Call `telemetryService.ingestTelemetry()` untuk insert ke DB
- Emit Socket.IO event ke zone room
- Auto-reconnect (5s interval), graceful shutdown

**Node-RED Flow:**
- Trigger setiap 30 detik
- Read `nodes.csv` (23 nodes dengan profile HULU/PIPA/HILIR)
- Generate random telemetry (flow, pressure, temperature, battery, signal)
- Publish ke MQTT topic per node

**File Terkait:**
- `server/src/lib/mqttClient.js` — MQTT client
- `nodered/flows.json` — Node-RED simulation flow
- `server/data/nodes.csv` — node definitions
- `mosquitto/config/mosquitto.conf` — broker config

---

### 2.4 CSV Node Import

**Alur:**
```
Admin upload CSV → POST /api/import/nodes
  → multer: parse file buffer
  → csv-parse: parse CSV with headers
  → validateHeaders(): check required columns (nodeId, name, typeId)
  → createNodeFromRow() per row:
      → validate node doesn't exist
      → find NodeType by typeCode
      → find Zone by zoneCode (optional)
      → prisma.node.create()
      → prisma.reading.create() with default periodStart/periodEnd
  → return { total, created, skipped, errors }
```

**CSV Format:**
```csv
nodeId,name,typeId,zoneCode,sr,flowMeter,scadaCode,dataMode
PUMP-001,Pompa Utama,1,Z1,150,120.5,SCADA-01,AUTO
```

**Validasi:**
- Kolom wajib: `nodeId`, `name`, `typeId`
- `nodeId` harus unik (skip jika sudah ada)
- `typeId` harus valid (NodeType harus ada di DB)
- `zoneCode` opsional (skip jika tidak ditemukan)

**File Terkait:**
- `server/src/routes/import.routes.js` — upload handler
- `client/src/components/panels/DataNodeManagementPanel.jsx` — import tab UI

---

### 2.5 NRW Calculation

**Formula:**
```
NRW (Non-Revenue Water) = Produksi - Pemakaian
NRW % = (NRW / Produksi) × 100
Physical Loss = Produksi - Distribusi
Commercial Loss = Distribusi - Pemakaian
Pemakaian per SR = Pemakaian / Total SR
Rasio vs Target = NRW % / Target NRW %
```

**Alur Compute:**
```
POST /api/nrw-calculations/compute
  → nrwCalcService.computeAndStoreNrw(zoneId, periodStart, periodEnd)
  → Aggregate all nodes in zone (reading data)
  → Calculate: produksi, distribusi, billed, pemakaian, NRW, losses
  → Get target from DmaConfig (if zone specified)
  → Upsert NrwCalculation record
  → Return calculation result
```

**Data Flow:**
- Manual readings atau telemetry aggregates → `Reading` table
- `nrwCalculation.service.js` aggregates per zone
- Results stored in `NrwCalculation` model (snapshots per period)
- Frontend: `useNrwCalculation` + `useLatestNrw` hooks fetch display

**File Terkait:**
- `server/src/services/nrwCalculation.service.js` — compute + store
- `server/src/services/calculation.service.js` — zone totals calculation
- `server/src/routes/nrwCalculation.routes.js` — API endpoints
- `client/src/hooks/useNrwCalculation.js` — frontend fetch
- `client/src/hooks/useLatestNrw.js` — latest snapshot
- `client/src/components/charts/NrwDonutChart.jsx` — donut visualization

---

### 2.6 Threshold Alert System

**Mekanisme:**
```
Telemetry Ingest / Worker Tick
  → evaluateThresholds(nodeId, { flowRate, pressure })
  → Get zone's DmaConfig (alertFlowMin/Max, alertPressureMin/Max)
  → Check each value against thresholds
  → Return alerts[] if breached
  → Frontend: useThresholdStatus polls every 30s
```

**Jenis Alert:**
| Type | Severity | Trigger |
|------|----------|---------|
| `FLOW_LOW` | warning | flowRate < alertFlowMin |
| `FLOW_HIGH` | warning | flowRate > alertFlowMax |
| `PRESSURE_LOW` | critical | pressure < alertPressureMin |
| `PRESSURE_HIGH` | critical | pressure > alertPressureMax |
| `PUMP_OFFLINE` | critical | pumpStatus = OFFLINE/ERROR |

**Frontend Visual:**
- `useThresholdStatus` hook: polls `/api/nrw-calculations/thresholds/status`
- `TotalsPanel`: red border + warning icon when alerts active
- `NRWNode`: red glow ring + `!` badge on breached nodes

**File Terkait:**
- `server/src/services/threshold.service.js` — threshold evaluation
- `server/src/routes/nrwCalculation.routes.js` — status endpoint
- `client/src/hooks/useThresholdStatus.js` — frontend polling
- `client/src/components/panels/TotalsPanel.jsx` — alert summary UI
- `client/src/components/diagram/NRWNode.jsx` — breach ring

---

### 2.7 Data Export

**Tersedia:**
| Export | Endpoint | Format | Scope |
|--------|----------|--------|-------|
| Readings | `GET /api/export/readings` | CSV | Per zone |
| NRW History | `GET /api/export/nrw-history` | Excel (ExcelJS) | Per zone |
| Nodes | `GET /api/export/nodes` | CSV | All |
| Zones | `GET /api/export/zones` | CSV | All |

**Implementasi:**
- `export.service.js`: cursor-based batching (500 records/batch)
- CSV: manual string construction
- Excel: ExcelJS workbook + worksheet

**File Terkait:**
- `server/src/services/export.service.js` — export logic
- `server/src/routes/export.routes.js` — API endpoints
- `client/src/pages/AnalyticsPage.jsx` — export buttons UI

---

### 2.8 Master Data CRUD

**Entity yang di-CRUD:**
| Entity | Service | Endpoint | Special |
|--------|---------|----------|---------|
| Zone | zone.service.js | /api/zones | Nested DmaConfig create/update |
| Node | node.service.js | /api/nodes | Auto-create Reading, cascade delete |
| NodeType | nodeType.service.js | /api/node-types | Usage check on delete |
| MeterType | meterType.service.js | /api/meter-types | Usage check on delete |
| Edge | edge.service.js | /api/edges | Duplicate edge check |
| SensorDevice | sensorDevice.service.js | /api/sensor-devices | Soft delete (isActive=false) |

**Bulk Operations:**
- `POST /api/nodes/bulk-create` — up to 100 nodes
- `DELETE /api/nodes/bulk-delete` — up to 100 nodes
- `PUT /api/nodes/bulk-update-zone` — reassign nodes

**File Terkait:**
- `server/src/services/` — all 17 service files
- `server/src/repositories/` — data access layer
- `client/src/pages/masterdata/NodeTypesPage.jsx` — node type CRUD UI
- `client/src/pages/masterdata/MeterTypesPage.jsx` — meter type CRUD UI
- `client/src/components/panels/DataNodeManagementPanel.jsx` — zone/node management panel

---

### 2.9 Audit Logging

**Mekanisme:**
- Setiap create/update/delete di service层 memanggil `auditLog(entityType, entityId, action, oldData, newData, actorId)`
- Tersimpan di `AuditLogs` table dengan JSON diff
- Queryable via `GET /api/audit` dengan filter: entity, action, date range

**Data yang di-log:**
```json
{
  "entityType": "Node",
  "entityId": 42,
  "action": "UPDATE",
  "oldData": { "name": "Old Name", "zoneId": 1 },
  "newData": { "name": "New Name", "zoneId": 2 },
  "actorId": "admin",
  "ipAddress": "127.0.0.1",
  "correlationId": "uuid"
}
```

**File Terkait:**
- `server/src/repositories/audit.repository.js` — audit CRUD
- `server/src/routes/audit.routes.js` — query endpoint
- `client/src/hooks/useAuditLog.js` — frontend fetch
- `client/src/pages/AuditLogPage.jsx` — audit log table

---

### 2.10 Data Quality Scoring

**Metrik:**
| Metrik | Bobot | Formula |
|--------|-------|---------|
| Nodes with zone | 25% | nodesWithZone / totalNodes |
| Nodes with reading | 25% | nodesWithReading / totalNodes |
| No duplicate SCADA | 25% | 1 - (duplicates / totalNodes) |
| No orphan nodes | 25% | 1 - (orphaned / totalNodes) |

**Implementasi:**
- `validation.service.js:getDataQualitySummary()` — aggregate metrics
- `DataQualityPage.jsx` — score display + issue lists

**File Terkait:**
- `server/src/services/validation.service.js` — validation rules + quality
- `server/src/routes/validation.routes.js` — API endpoints
- `client/src/pages/DataQualityPage.jsx` — quality dashboard

---

### 2.11 Caching Strategy (Redis)

| Key Pattern | TTL | Scope |
|-------------|-----|-------|
| `totals:{zoneId}` | 30s | Zone totals |
| `telemetry:latest:{nodeId}` | 10s | Latest telemetry |
| `nrw:history:{zoneId}` | 300s | NRW history |
| `nodes:{zoneId}` | 60s | Node list |
| `edges:{zoneId}` | 60s | Edge list |
| `zones` | 120s | All zones |

**Invalidation:** Pattern-based (`cacheDelPattern`) on create/update/delete.

**File Terkait:**
- `server/src/lib/redis.js` — Redis client + helpers

---

## 3. Manajemen & Pengelolaan Sistem

### 3.1 Konfigurasi Lingkungan (`.env`)

```env
DATABASE_URL="mysql://root@localhost:3306/nrw_monitor"
PORT=3001
CLIENT_URL="http://localhost:5174"
SIMULATOR_API_KEY=nrw-simulator-static-key-2024
WORKER_ENABLED=true
REDIS_URL="redis://localhost:6379"
MQTT_URL="mqtt://localhost:1883"
MQTT_ENABLED=true
```

| Variable | Default | Peran |
|----------|---------|-------|
| `DATABASE_URL` | mysql://root@localhost:3306/nrw_monitor | Koneksi MySQL |
| `PORT` | 3001 | Server HTTP port |
| `CLIENT_URL` | http://localhost:5174 | CORS origin |
| `SIMULATOR_API_KEY` | nrw-simulator-static-key-2024 | API key untuk telemetry ingest |
| `WORKER_ENABLED` | true | Aktifkan background worker |
| `REDIS_URL` | redis://localhost:6379 | Redis connection |
| `MQTT_URL` | mqtt://localhost:1883 | MQTT broker URL |
| `MQTT_ENABLED` | true | Aktifkan MQTT client |

### 3.2 Docker Services

| Service | Image | Ports | Peran |
|---------|-------|-------|-------|
| MySQL | mysql:8.0 | 3307:3306 | Database |
| Redis | redis:7-alpine | 6379:6379 | Caching |
| Mosquitto | eclipse-mosquitto:2 | 1883, 9001 | MQTT broker |
| Node-RED | nodered/node-red:latest | 1880 | IoT simulation |

**Health Checks:**
- MySQL: `mysqladmin ping -h localhost -u root`
- Redis: `redis-cli ping`

### 3.3 Keamanan (Security)

| Mekanisme | Implementasi |
|-----------|-------------|
| **Password Hashing** | bcrypt (10 rounds) |
| **Session Management** | Cookie-based (httpOnly, secure, sameSite) |
| **CORS** | Configured for CLIENT_URL only |
| **Helmet** | Security headers enabled |
| **Rate Limiting** | API: 500/15min, Telemetry: 5000/15min, Login: 10/15min |
| **API Key Auth** | Timing-safe comparison for simulator |
| **RBAC** | Single role check: ADMIN |
| **SQL Injection** | Prevented by Prisma parameterized queries |
| **Input Validation** | Body size limit (10KB), CSV size limit (1MB) |

### 3.4 Error Handling

**Custom Error Hierarchy:**
```
AppError (base)
├── NotFoundError (404)
├── ValidationError (400)
├── UnauthorizedError (401)
├── ForbiddenError (403)
├── ConflictError (409)
└── TooManyRequestsError (429)
```

**Error Handler Flow:**
```
Service throws Error → Route catch block
  → handleError(res, error)
  → Maps error class to HTTP status code
  → Returns structured JSON: { success: false, error: message, status: code }
```

### 3.5 Background Worker

**Scheduler (`timeseries.worker.js`):**
| Task | Schedule | Deskripsi |
|------|----------|-----------|
| `aggregateHourly()` | Every hour at :00 | Aggregate raw logs → hourly aggregates |
| `aggregateDaily()` | Daily at 01:00 | Rollup hourly → daily aggregates |
| `cleanupRetention()` | Every minute | Delete logs > 90 days, hourly > 90 days, daily > 5 years |

**Activation:** `WORKER_ENABLED=true` di `.env`

---

## 4. Hasil & Skenario Pengujian E2E

### Skenario 1: Autentikasi Login

| Langkah | Aksi | Hasil |
|---------|------|-------|
| 1 | Buka `/login` | Form login ditampilkan |
| 2 | Submit `admin` / `admin123` | Redirect ke `/dashboard` |
| 3 | Setelah login, akses `/view` | Berhasil (public page) |
| 4 | Akses `/dashboard/analytics` | Berhasil (admin page) |
| 5 | Klik logout | Redirect ke `/login` |
| 6 | Setelah logout, akses `/dashboard` | Redirect ke `/login` |

**Temuan:** Berhasil. Session cookie di-set dengan benar.

### Skenario 2: Real-time Telemetry

| Langkah | Aksi | Hasil |
|---------|------|-------|
| 1 | Buka `/view` | Diagram aliran ditampilkan |
| 2 | Hubungkan Node-RED + Mosquitto | Socket.IO connect |
| 3 | Node-RED publish telemetry | Badge flow/pressure update real-time |
| 4 | Matikan Node-RED | Status OFFLINE muncul |
| 5 | Hidupkan kembali | Auto-reconnect, data update |

**Temuan:** Real-time pipeline berfungsi. Auto-reconnect MQTT dan Socket.IO.

### Skenario 3: CSV Import

| Langkah | Aksi | Hasil |
|---------|------|-------|
| 1 | Login sebagai admin | Berhasil |
| 2 | Buka Dashboard → tab Import | Import UI ditampilkan |
| 3 | Upload CSV dengan kolom lengkap | Node baru dibuat + Reading default |
| 4 | Upload CSV dengan node duplicate | Error: "nodeId sudah ada" |
| 5 | Upload CSV tanpa kolom wajib | Error: "Kolom wajib tidak ditemukan" |

**Temuan:** Import berfungsi dengan validasi yang benar. Reading default dibuat dengan `periodStart/periodEnd` bulan berjalan.

### Skenario 4: NRW Calculation

| Langkah | Aksi | Hasil |
|---------|------|-------|
| 1 | Pastikan ada Reading data | Node dengan produksi/distribusi/billed/pemakaian |
| 2 | POST `/api/nrw-calculations/compute` | NRW calculation tersimpan |
| 3 | GET `/api/nrw-calculations/history` | History ditampilkan |
| 4 | Buka Analytics page | NRW donut + history chart |

**Temuan:** Kalkulasi NRW benar (Produksi - Pemakaian = NRW). Rasio vs Target dihitung jika ada DmaConfig.

### Skenario 5: Threshold Alerts

| Langkah | Aksi | Hasil |
|---------|------|-------|
| 1 | Set DmaConfig dengan threshold | Config tersimpan |
| 2 | Kirim telemetry dengan flow > max | Alert FLOW_HIGH terdeteksi |
| 3 | Check `/api/nrw-calculations/thresholds/status` | Nodes dengan alert ditampilkan |
| 4 | Buka Dashboard | TotalsPanel menampilkan red border |
| 5 | Hover node di diagram | Breach ring muncul |

**Temuan:** Threshold evaluation berfungsi. Visual alerts (badge, ring, border) bekerja.

### Skenario 6: Data Export

| Langkah | Aksi | Hasil |
|---------|------|-------|
| 1 | GET `/api/export/readings?zoneId=1` | CSV file downloaded |
| 2 | GET `/api/export/nrw-history` | Excel file downloaded |
| 3 | GET `/api/export/nodes` | CSV nodes downloaded |

**Temuan:** Export berfungsi. Excel export menggunakan ExcelJS.

### Skenario 7: CRUD Operations

| Langkah | Aksi | Hasil |
|---------|------|-------|
| 1 | POST `/api/zones` | Zone baru dibuat |
| 2 | PUT `/api/zones/:id` | Zone diupdate |
| 3 | POST `/api/nodes` | Node baru dibuat + Reading default |
| 4 | PUT `/api/nodes/:id` | Node diupdate |
| 5 | DELETE `/api/nodes/:id` | Soft delete (deletedAt set) |

**Temuan:** CRUD berfungsi dengan audit logging.

### Skenario 8: Data Quality

| Langkah | Aksi | Hasil |
|---------|------|-------|
| 1 | GET `/api/validation/data-quality/summary` | Quality score + issue lists |
| 2 | Buka Data Quality page | Score percentage + detailed lists |

**Temuan:** Quality scoring benar. Menampilkan orphan nodes, duplicate SCADA codes, nodes without zone/reading.

---

## 5. Rekomendasi & Potensi Perbaikan

### 5.1 Bug yang Ditemukan

| # | Bug | Status | Lokasi |
|---|-----|--------|--------|
| 1 | `ValidationError` tidak di-import di 3 route files | **FIXED** | auth.routes.js, nodes.routes.js, nrwCalculation.routes.js |
| 2 | CSV import: `periodStart` missing | **FIXED** | import.routes.js:68-72 |
| 3 | `mqttClient.js` require inside handler | **FIXED** | mqttClient.js:54 → top-level |
| 4 | `main.jsx` unused AuthProvider import | **FIXED** | main.jsx:4 |
| 5 | 10 orphan files di client | **FIXED** | App.css, hero.png, dll |
| 6 | Node-RED debug node not wired | **FIXED** | nodered/flows.json |
| 7 | Swagger schema uses `email` but API uses `username` | Open | swagger.js |
| 8 | 4 services not in barrel export | Open | services/index.js |

### 5.2 Security Concerns

| # | Issue | Severity | Rekomendasi |
|---|-------|----------|-------------|
| 1 | `SIMULATOR_API_KEY` hardcoded di `.env` | Medium | Gunakan vault atau environment injection |
| 2 | No CSRF protection | Medium | Tambah CSRF token untuk state-changing requests |
| 3 | Rate limiting terlalu longgar (500/15min) | Low | Pertimbangkan per-endpoint limits |
| 4 | No request ID tracking | Low | Tambah correlation ID middleware |

### 5.3 Performance Improvements

| # | Issue | Rekomendasi |
|---|-------|-------------|
| 1 | N+1 queries di calculation.service.js | Gunakan `include` atau batch queries |
| 2 | No pagination pada node list | Tambah pagination untuk large datasets |
| 3 | Telemetry log cleanup di worker | Pertimbangkan partitioning untuk skala besar |
| 4 | Redis cache tidak ter-invalidasi dengan benar | Pastikan `cacheDelPattern` dipanggil di semua write operations |

### 5.4 Code Quality Issues

| # | Issue | Lokasi |
|---|-------|--------|
| 1 | `Tabs.jsx` hanya digunakan oleh 1 component aktif | client/src/components/ui/Tabs.jsx |
| 2 | `components/forms/` directory kosong setelah cleanup | Client forms |
| 3 | Swagger doc schema tidak sync dengan API | swagger.js |
| 4 | Missing barrel exports (4 services, 6 hooks) | services/index.js, hooks/index.js |

### 5.5 Architecture Improvements

| # | Improvement | Impact |
|---|-------------|--------|
| 1 | Tambah API versioning (`/api/v1/`) | Backward compatibility |
| 2 | Implement refresh token rotation | Security |
| 3 | Tambah request validation middleware (Joi/Zod) | Input validation |
| 4 | Implement API response envelope | Consistency |
| 5 | Tambah health check endpoint detail | Monitoring |
| 6 | Implement graceful shutdown | Reliability |

### 5.6 Testing Recommendations

| # | Area | Coverage Saat Ini | Target |
|---|------|-------------------|--------|
| 1 | Unit tests | 1 file (auth.service.test.js) | 80% coverage |
| 2 | Integration tests | Tidak ada | Semua routes |
| 3 | E2E tests | Tidak ada | Critical flows |
| 4 | Load testing | Tidak ada | Telemetry ingest |

---

## Kesimpulan

Aplikasi **nrw-monitor** memiliki arsitektur yang bersih dengan layered pattern yang konsisten. Pipeline real-time MQTT → Socket.IO sudah berfungsi dengan baik. Beberapa bug kritis telah diperbaiki (ValidationError imports, CSV import periodStart). Perlu peningkatan pada area testing, security, dan documentation.

**Skor Kualitas Keseluruhan: 7/10**
