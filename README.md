# NRW Monitoring App

Sistem monitoring **Non-Revenue Water (NRW)** untuk PDAM — memantau aliran air dari hulu (mata air) hingga hilir (konsumen), menghitung kehilangan air, dan menampilkan data telemetry IoT secara real-time.

---

## Tech Stack

| Layer | Teknologi |
|-------|-----------|
| Frontend | React 19, Vite 8, TailwindCSS 3, TypeScript |
| Diagram | @xyflow/react 12 (React Flow), @dagrejs/dagre (auto-layout) |
| Grafik | Recharts 3 |
| Backend | Express 5 + TypeScript, Prisma 5 (ORM), MySQL |
| Real-time | Socket.IO 4 (zone-scoped rooms) |
| Autentikasi | Session-based (cookie httpOnly) + RBAC |
| Dokumentasi | Swagger UI (OpenAPI 3.0) |
| Keamanan | helmet, express-rate-limit, CORS |
| Testing | Vitest, Playwright |

---

## Instalasi dan Deployment

### Development dari source

Syarat: Node.js 20+, Docker Engine, dan Docker Compose. Jalankan dependency:

```bash
git clone https://github.com/MuhammadAqilAstagina/NRW-MONITOR.git
cd NRW-MONITOR
docker compose up -d
copy server\.env.example server\.env
cd server && npm install && npm run dev
```

Terminal kedua:

```bash
cd client
npm install
npm run dev
```

Buka `http://localhost:5174`. Vite mem-proxy `/api`, `/socket.io`, dan `/config.js` ke `VITE_PROXY_TARGET` (default `http://localhost:3001`). Atur target di `client/.env` bila backend berada di host lain. Runtime production memakai `/config.js`, sehingga URL API dapat diubah melalui env container tanpa rebuild frontend.

### Deployment LAN/WLAN dari Docker Hub

Production memakai satu image aplikasi (`astagina/nrw-monitor:latest`) dan Nginx sebagai reverse proxy HTTP. MySQL dan Redis tetap memakai image official. Tidak perlu domain atau HTTPS untuk akses WLAN.

```bash
git clone https://github.com/MuhammadAqilAstagina/NRW-MONITOR.git
cd NRW-MONITOR
cp .env.prod.example .env
```

Edit `.env`:

```env
CLIENT_URL=http://192.168.1.10
MYSQL_ROOT_PASSWORD=ganti-password-root
MYSQL_PASSWORD=ganti-password-aplikasi
COOKIE_SECURE=false
COOKIE_SAMESITE=lax
SIMULATOR_ENABLED=false
TELEMETRY_ENABLED=false
```

Jalankan image dan Nginx:

```bash
docker compose -f docker-compose.prod.yml pull
docker compose -f docker-compose.prod.yml up -d
docker compose -f docker-compose.prod.yml ps
```

Akses dari perangkat di WLAN yang sama melalui `http://192.168.1.10`. Buka port 80 pada firewall server dan gunakan IP LAN statis. Port MySQL, Redis, dan Node tidak dipublish ke host.

Import database hanya sekali. **Dump akan menimpa data** karena berisi `DROP TABLE`/`CREATE TABLE`/`INSERT`:

```bash
docker compose -f docker-compose.prod.yml exec -T mysql \
  mysql -unrw_user -pPASSWORD_APLIKASI nrw_monitor < deploy/dump.sql
docker compose -f docker-compose.prod.yml exec app npx prisma migrate deploy
```

Endpoint operasional:

- Aplikasi: `http://192.168.1.10`
- Health: `http://192.168.1.10/api/health`
- Swagger: `http://192.168.1.10/api/docs`
- Runtime config: `http://192.168.1.10/config.js`
- Log: `docker compose -f docker-compose.prod.yml logs -f app nginx`

Ganti password admin setelah login pertama. `TELEMETRY_SOURCE_URL` hanya dapat dipakai jika server berada di jaringan yang bisa mengakses sumber sensor.

### Build dan publish image

Dari root repository:

```bash
docker build -f server/Dockerfile -t astagina/nrw-monitor:latest .
docker push astagina/nrw-monitor:latest
```

CI publish otomatis direncanakan melalui tag release `v*`; source code dan dokumentasi tetap berada di GitHub.

---

## Project Structure

```
nrw-monitor-app/
├── client/                     # React 19 + Vite (TypeScript)
│   ├── src/
│   │   ├── api/                # Axios instance + socket helpers
│   │   ├── components/         # diagram/, ui/, panels/, forms/, charts/, import/, ...
│   │   ├── context/            # Auth, Socket, Theme, Toast context
│   │   ├── hooks/              # useNodes, useTotals, useSocketEvent, ...
│   │   ├── pages/              # FlowMonitorPage, AnalyticsPage, MasterDataPage, ...
│   │   └── styles/             # Tailwind + CSS custom properties
│   ├── e2e/                    # Playwright (auth.spec.js)
│   └── vite.config.js          # dev port 5174 + configurable proxy
├── server/                     # Express 5 + TypeScript
│   ├── src/
│   │   ├── config/             # swagger.ts
│   │   ├── lib/                # prisma.ts, redis.ts
│   │   ├── middleware/         # auth.ts, errorHandler.ts
│   │   ├── repositories/       # layer akses data (base + barrel)
│   │   ├── routes/             # 14 route groups
│   │   ├── services/           # business logic
│   │   ├── simulator/          # status-simulator.ts (built-in)
│   │   ├── sockets/            # socketHandler.ts
│   │   ├── types/, utils/      # shared types, formatters, errors
│   │   └── test/               # Vitest unit tests
│   ├── prisma/
│   │   ├── schema.prisma       # 10 models
│   │   ├── seed.all.ts         # entry seed
│   │   └── seed.users.ts       # seed user admin
│   └── .env
├── deploy/nginx/nrw.conf       # Reverse proxy HTTP untuk deployment LAN
├── docker-compose.yml          # Dependency development: MySQL + Redis
├── docker-compose.prod.yml     # App image + Nginx + MySQL + Redis
└── AGENTS.md                   # Panduan proyek untuk AI agents
```

---

## Database Models (10 Models)

| Model | Deskripsi |
|-------|-----------|
| **Zone** | Zona distribusi air (code, name, DMA config) |
| **NodeType** | Tipe node — code, name, color, category, icon |
| **MeterType** | Tipe meter — code, name, icon, category |
| **Node** | Node jaringan distribusi (ID unik, posisi, tipe, zona, SCADA code, SR, flow meter) |
| **Reading** | Data pembacaan air per node per periode (produksi, distribusi, billed, pemakaian) |
| **Edge** | Koneksi pipa antar node (label, kapasitas, diameter, arah) |
| **Annotation** | Anotasi visual di diagram |
| **NrwCalculation** | Hasil perhitungan NRW per zona per periode |
| **User** | Pengguna sistem (username, password, role) |
| **Session** | Sesi login (cookie httpOnly) |

---

## API Reference

**Base URL:** `http://localhost:3001/api`

**Swagger UI:** http://localhost:3001/api/docs

### Routes

| Endpoint | Methods | Auth | Deskripsi |
|----------|---------|------|-----------|
| `/api/auth` | POST `/login`, `/logout`, `/change-password`, `/admin/reset-password` (opsional `forceChange`), GET `/me`, GET `/users` (ADMIN) | Public + Session + RBAC | Autentikasi & daftar user |
| `/api/zones` | GET, POST, PUT /:id, DELETE /:id | Optional | CRUD zona |
| `/api/nodes` | GET, POST, PUT /:id, DELETE /:id, PUT /:id/position, POST /positions/batch | Optional | CRUD node + position |
| `/api/node-types` | GET, POST, PUT /:id, DELETE /:id | Optional | CRUD tipe node |
| `/api/meter-types` | GET, POST, PUT /:id, DELETE /:id | Optional | CRUD tipe meter |
| `/api/edges` | GET, POST, PUT /:id, DELETE /:id | Optional | CRUD koneksi pipa |
| `/api/readings` | GET /:nodeId, PUT /:nodeId | Optional | Data pembacaan |
| `/api/totals` | GET | Optional | Agregasi NRW |
| `/api/annotations` | GET, POST, PUT /:id, DELETE /:id | Optional | Anotasi visual |
| `/api/nrw-calculations` | POST `/compute` (ADMIN), GET `/history`, GET `/thresholds/status` | Mixed | Perhitungan NRW |
| `/api/validation` | POST `/check`, GET `/data-quality/summary` | ADMIN | Validasi kualitas data |
| `/api/import` | POST `/nodes` | ADMIN | Import CSV node |
| `/api/export` | GET `/readings`, `/nrw-history`, `/nodes`, `/zones` | Session | Export CSV/Excel |
| `/api/health` | GET | Public | Health check |

### Socket.IO Events

| Event | Direction | Payload | Deskripsi |
|-------|-----------|---------|-----------|
| `join:zone` / `leave:zone` | Client → Server | zoneId | Masuk/keluar room zona |
| `node:reconnect` / `nodes:reconnect` | Client → Server | nodeId(s) | Minta update ulang node |
| `node:created/updated/deleted` | Server → Client | Node object | Perubahan node |
| `node:position` / `nodes:positions` | Server → Client | posisi node | Update posisi diagram |
| `edge:created/updated/deleted` | Server → Client | Edge object | Perubahan edge |
| `annotation:created/updated/deleted` | Server → Client | Annotation | Anotasi visual |
| `reading:updated` | Server → Client | Reading object | Pembacaan diperbarui |
| `totals:update` | Server → Client | — | Agregasi totals berubah |
| `status:update` | Server → Client | { nodeId, status, isLocked, currentFlowRate, lastDataAt } | Status node berubah (simulator) |

---

## Konfigurasi

### Environment Variables (Server)

| Variable | Default | Deskripsi |
|----------|---------|-----------|
| `DATABASE_URL` | — | MySQL connection string (port **3307**) |
| `PORT` | 3001 | Port server |
| `CLIENT_URL` | http://localhost:5174 | CORS origin |
| `REDIS_URL` | redis://localhost:6379 | Redis connection |
| `SIMULATOR_ENABLED` | — | `true` = aktifkan simulator status built-in |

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

### 3. Status Simulation (Built-in)
- Simulator di `server/src/simulator/status-simulator.ts`, aktif via `SIMULATOR_ENABLED=true`
- Node dengan `isLocked=false` diacak statusnya: ONLINE / OFFLINE / ERROR
- Update dikirim via Socket.IO event `status:update` + invalidasi cache Redis
- Interval fleksibel (default 90s; dev 15s)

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
- Session-based auth (cookie httpOnly) + RBAC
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

```
[Browser :5174]
    ├── React SPA (Socket.IO client)
    │   ├── Pages (FlowMonitor, Analytics, MasterData)
    │   ├── FlowDiagram (React Flow + Dagre)
    │   └── NRWNode (status badge)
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
npm run test:coverage       # With coverage

# Client lint
cd client
npm run lint
```

---

## License

ISC

---

## Overview dan Deployment Production

Project ini memakai dua sumber distribusi:

- **GitHub**: source code, dokumentasi, dan CI.
- **Docker Hub**: image aplikasi siap jalan: `astagina/nrw-monitor:latest`.

Image aplikasi bersifat all-in-one: Express menyajikan API, Socket.IO, dan frontend React dari port `3001`. Nginx menjadi reverse proxy pada port `80`. MySQL dan Redis tetap memakai image official dan menyimpan data di Docker volume.

### Menjalankan dari source code

```bash
git clone https://github.com/MuhammadAqilAstagina/NRW-MONITOR.git
cd NRW-MONITOR
copy server\.env.example server\.env
cd server && npm install && npm run dev
```

Di terminal kedua:

```bash
cd client
npm install
npm run dev
```

Development membutuhkan MySQL dan Redis dari `docker compose up -d mysql redis`.

### Deployment VPS dari Docker Hub

```bash
git clone https://github.com/MuhammadAqilAstagina/NRW-MONITOR.git
cd NRW-MONITOR
cp .env.prod.example .env
```

Edit `.env`, terutama tiga password dan `CLIENT_URL`, lalu jalankan:

```bash
docker compose -f docker-compose.prod.yml pull
docker compose -f docker-compose.prod.yml up -d
```

Import database hanya saat instalasi pertama. File dump tidak dibawa ke dalam image:

```bash
docker compose -f docker-compose.prod.yml exec -T mysql \
  mysql -u"$MYSQL_USER" -p"$MYSQL_PASSWORD" "$MYSQL_DATABASE" < deploy/dump.sql
docker compose -f docker-compose.prod.yml exec app npx prisma migrate deploy
```

Setelah container sehat:

- Aplikasi: `http://<IP-VPS>`
- Health check: `http://<IP-VPS>/api/health`
- API docs: `http://<IP-VPS>/api/docs`
- Log: `docker compose -f docker-compose.prod.yml logs -f app`

Ganti password admin setelah login pertama. Jika telemetry digunakan, isi `TELEMETRY_SOURCE_URL` dan pastikan VPS dapat mengakses alamat sumber sensor. Jangan mengaktifkan `SIMULATOR_ENABLED` dan `TELEMETRY_ENABLED` bersamaan.

### Build dan publish image aplikasi

Dari root repository:

```bash
docker build -f server/Dockerfile -t astagina/nrw-monitor:latest .
docker push astagina/nrw-monitor:latest
```

Jangan memakai image `astagina/nrw-server` atau `astagina/nrw-client` untuk deployment all-in-one. `mysql:8.0` dan `redis:7-alpine` ditarik otomatis dari registry official oleh Compose.
