# NRW Monitoring App

Sistem monitoring **Non-Revenue Water (NRW)** untuk PDAM — memantau aliran air dari hulu (mata air) hingga hilir (konsumen), menghitung kehilangan air, dan menampilkan data telemetry IoT secara real-time.

---

## Tech Stack

| Layer | Teknologi |
|-------|-----------|
| Frontend | React 19, Vite 8, TailwindCSS 3 |
| Diagram | @xyflow/react 12 (React Flow), @dagrejs/dagre (auto-layout) |
| Grafik | Recharts 3 |
| Backend | Express 5, Prisma 5 (ORM), MySQL |
| Real-time | Socket.IO 4 (zone-scoped rooms) |
| Autentikasi | JWT (access + refresh token), role-based access |
| Dokumentasi | Swagger UI (OpenAPI 3.0) |
| Keamanan | helmet, express-rate-limit, CORS |
| Testing | Vitest, Supertest, Playwright |

---

## Getting Started

### Prerequisites

- Node.js >= 18
- MySQL >= 8
- npm atau pnpm

### Instalasi

```bash
# Clone repo
git clone <repo-url>
cd nrw-monitor-app

# Install dependencies
cd server && npm install
cd ../client && npm install
```

### Konfigurasi

Buat file `.env` di folder `server/`:

```env
DATABASE_URL="mysql://root:password@localhost:3306/nrw_monitor"
PORT=3001
CLIENT_URL="http://localhost:5173"
SIMULATOR_API_KEY=your-secret-api-key
```

Buat file `.env` di folder `client/` (opsional):

```env
VITE_API_URL=http://localhost:3001
```

### Database Setup

```bash
cd server

# Push schema ke database
npx prisma db push

# Seed data (33 nodes, 30 edges, 6 tipe node, 3 tipe meter)
npx prisma db seed
```

### Menjalankan

```bash
# Terminal 1 — Backend (port 3001)
cd server && npm run dev

# Terminal 2 — Frontend (port 5173)
cd client && npm run dev

# Terminal 3 — Simulator IoT (opsional)
cd simulator && npm start
```

Buka http://localhost:5173

---

## Project Structure

```
nrw-monitor-app/
├── client/                     # React frontend
│   ├── src/
│   │   ├── api/                # Axios instance, useSocket hook
│   │   ├── components/         # UI components
│   │   │   ├── FlowDiagram/    # React Flow diagram + NRWNode
│   │   │   ├── FlowEdge.jsx    # Animated edge (requestAnimationFrame)
│   │   │   ├── CanvasToolbar   # Auto-layout + export PNG
│   │   │   ├── EdgeEditModal   # Edit edge properties
│   │   │   ├── NodeFormModal   # Multi-step node CRUD wizard
│   │   │   ├── NodeListPanel   # Daftar node + zoom-to-node
│   │   │   ├── ReadingFormModal# Input data pembacaan air
│   │   │   ├── TotalsPanel     # Agregasi metrik NRW
│   │   │   ├── MasterManagementModal # CRUD Node/Meter Types
│   │   │   └── ui/             # Reusable primitives (Button, Input, Modal, etc.)
│   │   ├── context/            # SocketContext provider
│   │   ├── hooks/              # useSocketEvent custom hook
│   │   ├── pages/              # Dashboard.jsx
│   │   └── styles/             # Tailwind + CSS custom properties
│   ├── vite.config.js
│   └── tailwind.config.js
├── server/                     # Express backend
│   ├── src/
│   │   ├── config/             # Swagger config
│   │   ├── lib/                # Prisma client singleton
│   │   ├── middleware/          # Auth (JWT, API key, RBAC)
│   │   ├── routes/             # 14 route groups
│   │   ├── services/           # Business logic
│   │   ├── sockets/            # Socket.IO handler
│   │   └── utils/              # Formatters, helpers
│   ├── prisma/
│   │   ├── schema.prisma       # 17 models
│   │   └── seed.js             # Seed data
│   └── .env
├── simulator/                  # External IoT simulator (CLI)
│   ├── simulator.js            # Entry point
│   ├── deviceProfiles.js       # HULU/PIPA/HILIR profiles
│   └── apiClient.js            # HTTP client + API key auth
├── plan2.md                    # Documentation
└── architecture.md             # Mermaid diagrams
```

---

## Database Models (17 Models)

| Model | Deskripsi |
|-------|-----------|
| **Zone** | Zona distribusi air (code, name, DMA config) |
| **DmaConfig** | Konfigurasi DMA per zona (target NRW, pressure threshold, jam operasi) |
| **NodeType** | Tipe node — code, name, color, category, icon |
| **MeterType** | Tipe meter — code, name, icon, category |
| **Node** | Node jaringan distribusi (ID unik, posisi, tipe, zona, SCADA code,SR, flow meter, telemetry real-time) |
| **Reading** | Data pembacaan air per node per periode (produksi, distribusi, billed, pemakaian) |
| **SensorDevice** | Perangkat IoT sensor (device ID, tipe, protokol, firmware, baterai) |
| **TelemetryLog** | Log telemetry real-time (flowRate, pressure, temperature, pumpStatus, quality) |
| **TelemetryAggregate** | Agregasi telemetry per periode (avg/min/max flow/pressure, uptime) |
| **ManualReading** | Input manual operator (override flow/pressure, alasan, catatan) |
| **AuditLog** | Jejak audit (entity, action, old/new data, actor, IP) |
| **ApiToken** | Token API untuk service-to-service |
| **User** | Pengguna sistem (username, password, role ADMIN) |
| **Session** | Sesi refresh token |
| **Edge** | Koneksi pipa antar node (label, kapasitas, diameter, arah) |
| **Annotation** | Anotasi visual di diagram |
| **NrwCalculation** | Hasil perhitungan NRW per zona per periode |

---

## API Reference

**Base URL:** `http://localhost:3001/api`

**Swagger UI:** http://localhost:3001/api/docs

### Routes

| Endpoint | Methods | Auth | Deskripsi |
|----------|---------|------|-----------|
| `/api/auth` | POST `/login`, `/refresh`, `/logout`, `/change-password`, GET `/me` | Public + JWT | Autentikasi |
| `/api/zones` | GET, POST, PUT /:id, DELETE /:id | Optional | CRUD zona |
| `/api/nodes` | GET, POST, PUT /:id, DELETE /:id, PUT /:id/position | Optional | CRUD node + position |
| `/api/node-types` | GET, POST, PUT /:id, DELETE /:id | Optional | CRUD tipe node |
| `/api/meter-types` | GET, POST, PUT /:id, DELETE /:id | Optional | CRUD tipe meter |
| `/api/edges` | GET, POST, PUT /:id, DELETE /:id | Optional | CRUD koneksi pipa |
| `/api/readings` | GET /:nodeId, PUT /:nodeId | Optional | Data pembacaan |
| `/api/totals` | GET | Optional | Agregasi NRW |
| `/api/annotations` | GET, POST, PUT /:id, DELETE /:id | Optional | Anotasi visual |
| `/api/positions` | POST | Optional | Batch update posisi |
| `/api/telemetry` | POST `/ingest`, GET `/history/:nodeId` | API Key / Optional | Telemetry IoT |
| `/api/nrw-calculations` | POST `/compute`, GET `/history`, GET `/thresholds/status` | ADMIN / Public | Perhitungan NRW |
| `/api/audit` | GET | ADMIN | Jejak audit |
| `/api/import` | POST `/nodes` | ADMIN | Import CSV node |
| `/api/export` | GET `/readings`, GET `/nrw-history` | Public | Export CSV/Excel |
| `/api/health` | GET | Public | Health check |

### Socket.IO Events

| Event | Direction | Payload | Deskripsi |
|-------|-----------|---------|-----------|
| `join:zone` | Client → Server | zoneId | Masuk room zona |
| `leave:zone` | Client → Server | zoneId | Keluar room zona |
| `telemetry:update` | Server → Client | { nodeId, flowRate, pressure, pumpStatus } | Data telemetry real-time |
| `node:created/updated/deleted` | Server → Client | Node object | Perubahan node |
| `edge:created/updated/deleted` | Server → Client | Edge object | Perubahan edge |
| `reading:updated` | Server → Client | Reading object | Pembacaan diperbarui |

---

## Konfigurasi

### Environment Variables (Server)

| Variable | Default | Deskripsi |
|----------|---------|-----------|
| `DATABASE_URL` | — | MySQL connection string |
| `PORT` | 3001 | Port server |
| `CLIENT_URL` | http://localhost:5173 | CORS origin |
| `SIMULATOR_API_KEY` | — | API key untuk simulator |
| `JWT_SECRET` | — | Secret key JWT |
| `JWT_REFRESH_SECRET` | — | Secret key refresh token |

### Environment Variables (Simulator)

| Variable | Default | Deskripsi |
|----------|---------|-----------|
| `API_URL` | http://localhost:3001 | Backend URL |
| `SIMULATOR_API_KEY` | — | API key (match server) |
| `SIMULATION_INTERVAL` | 3000 | Interval ms antar telemetry |
| `ZONE_IDS` | (all) | Filter zona (comma-separated) |

---

## Features

### 1. Diagram Interaktif
- Drag-and-drop node, tarik edge untuk koneksi
- Auto-layout via Dagre (top-bottom / left-right)
- Export PNG
- Click edge untuk edit label/kapasitas/diameter
- Keyboard shortcut: Delete/Backspace hapus node terpilih

### 2. NRW Monitoring
- Aggregasi: Produksi, Distribusi, Billed, Pemakaian
- Breakdown kehilangan: Prod-Dist, Dist-Pemakaian, Prod-Pemakaian
- NRW Rasio (%) per node type dan keseluruhan
- Filter per zona
- Threshold alert (DMA config)

### 3. IoT Telemetry Simulation
- Simulator mandiri (external CLI script)
- Device profiles: HULU (sumber), PIPA (pipa), HILIR (konsumen)
- Generate data realistis: flowRate, pressure, pumpStatus
- Daily pattern (peak hours 6-18)
- Configurable interval (1s/3s/5s/10s)
- Visual: node badge ON/OFF/ERROR, edge animation

### 4. Node Detail Panel
- Hover/select node → toolbar detail
- Tipe badge, nama, SR, flow meter, SCADA code
- Upstream/downstream relationships
- Inline SCADA code edit

### 5. Master Data Management
- Node Types: code, name, color (warna di diagram), category
- Meter Types: code, name, icon (emoji), category
- CRUD via MasterManagementModal

### 6. Authentication & Authorization
- JWT access + refresh token
- Role-based: ADMIN only untuk write operations
- Password change, session management

### 7. Import/Export
- Import: CSV bulk node creation
- Export: readings (CSV), NRW history (Excel .xlsx)

### 8. Real-time Updates
- Socket.IO zone-scoped rooms
- CRUD node/edge/annotation → auto-refresh diagram
- Telemetry → live update NRWNode display
- Zone persistence via localStorage

---

## Architecture

Lihat [architecture.md](architecture.md) untuk diagram Mermaid lengkap.

```
[Browser :5173]
    ├── React SPA (Socket.IO client)
    │   ├── Dashboard → FlowDiagram (React Flow + Dagre)
    │   ├── NRWNode (telemetry badge)
    │   └── FlowEdge (animated)
    └── Vite Proxy → [Server :3001]
                        ├── Express + Middleware
                        ├── 14 API Route Groups
                        ├── Socket.IO (zone rooms)
                        └── Prisma → MySQL
```

---

## Testing

```bash
# Server tests
cd server
npm test                    # Run all
npm run test:unit           # Unit only
npm run test:integration    # Integration
npm run test:coverage       # With coverage

# Client lint
cd client
npm run lint
```

---

## License

ISC
