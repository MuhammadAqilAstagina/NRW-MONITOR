# AGENTS.md — Panduan AI Agent (nrw-monitor-app)

Fakta spesifik repo yang tidak terlihat dari nama file. Dokumentasi fitur/API lengkap: baca `README.md`.

## Struktur & command

- **Dua paket npm terpisah** — tidak ada root package.json, pakai npm (bukan pnpm): `client/` (React 19 + Vite 8 + Tailwind 3.4 + TS 7 strict) dan `server/` (Express 5 + Prisma 5.22 + TS strict + ESM). Install/jalankan per-paket.
- Server: `npm run dev` (tsx watch), `npm run typecheck`, `npm run lint` (eslint — wajib bersih 0), `npm test` (vitest), `npm run format`, `npm run migrate`, `npm run seed`.
- Client: `npm run dev` (port 5174), `npm run typecheck`, `npm run lint` (oxlint), `npm run build`.
- Proxy Vite (`client/vite.config.js`): `/api` + `/socket.io` (ws) → `http://localhost:3001`. Client dev tanpa server = UI hidup tapi API mati.
- ⚠️ `npm run format` di **client rusak** (prettier hanya terpasang di server). Dari folder `client/` jalankan: `..\server\node_modules\.bin\prettier.cmd --write "src/**/*.{ts,tsx,json,css}"`.
- Guardrail client setiap perubahan, urutan: `npm run typecheck` (sendirian, percayai exit code) → `npm run lint` → `npm run build`.

## Baseline lint client (invarian keras)

- `npm run lint` harus selalu **tepat 28 warning**. File baru wajib nol warning; jangan "memperbaiki" warning lama, jangan tambah suppress comment.
- Hitung warning: `npm run lint 2>&1 | findstr /c:"warning" | find /c "warning"` → harus `28` (terverifikasi di cmd Windows).
- Jebakan terbesar: rule `react(set-state-in-effect)` menandai effect yang memanggil fungsi lokal berisi setState — pola `useEffect(() => { fetchFn(); })` **selalu kena**. Fetch data saat mount harus inline promise: `useEffect(() => { api.get(...).then(...) }, [])` (lihat pola di `client/src/hooks/useUsers.ts`).

## Konvensi kode

- Server ESM (`"type": "module"` + `allowImportingTsExtensions`): **semua import lokal wajib berekstensi `.ts`** (mis. `from "./services/index.ts"`) — tanpa ekstensi error tsc.
- Client: import tanpa ekstensi. Halaman baru = `lazy()` di `App.tsx`; route admin-only bungkus `ProtectedRoute requiredRole="ADMIN"` (pola `/dashboard/users`).
- Komponen React: arrow function `const Foo = () => {};` hook/api helper tetap `export function`. TypeScript strict, hindari `any`. Komentar hanya untuk logika kompleks/non-obvious.
- State management **hanya React Context** (`client/src/context/`) — jangan tambah Redux/Zustand/library lain.
- Envelope API: server `apiResponse(res, { data })`, interceptor axios membongkarnya → di client `res.data` = payload langsung (bukan `{ success, data }`).
- @xyflow/react: tipe data node harus `type` alias, bukan `interface` (interface tak punya implicit index signature → error di `Node<Data>`); `useNodesState`/`useReactFlow` butuh generic eksplisit. Ambient dagre: `client/src/components/diagram/dagre.d.ts`.
- Sebelum menulis helper baru, grep dulu — pola serupa kemungkinan sudah ada (mis. cast error `e as { response?: { data?: { error?: string } } }`).

## Backend facts

- Layer `routes/ → services/ → repositories/` + barrel (`services/index.ts`, `repositories/index.ts`). `base.repository` auto-filter `deletedAt: null` (soft delete).
- Auth: cookie `sessionId` httpOnly, RBAC via `requireRole("ADMIN")`. Endpoint admin: `GET /api/auth/users`, `POST /api/auth/admin/reset-password` (field opsional `forceChange`).
- Dev infra: `docker compose up` → MySQL :3307 + Redis :6379 (wajib untuk server). Server butuh `server/.env` (variabel terdokumentasi di README). Health: `GET /api/health`.
- Seed user `admin/admin123` — **password admin di DB dev kemungkinan sudah diganti; jangan reset password admin tanpa izin user**.
- `npm run dev` = `tsx watch` (reload otomatis), tapi `npm start` = sekali jalan **tanpa reload**. Kalau route/perubahan baru tidak muncul di :3001, restart instance (pernah terjadi: endpoint baru tetap 404 karena instance lama masih jalan).

## Testing

- Test hanya di server (vitest). Unit test **tidak butuh DB/Redis** — mock dependency dengan `vi.hoisted()` + `vi.mock("../../repositories/index.ts")` (pola: `server/src/test/unit/auth.service.test.ts`).
- Satu file test: `npx vitest run src/test/unit/auth.service.test.ts`.
- Client tanpa unit test → verifikasi cukup guardrail di atas. Integration test sudah dihapus dari repo.
- E2E: tidak ada script npm — jalankan `npx playwright test` dari `client/` (config `client/playwright.config.js` auto-start server+client via `webServer`, reuse yang sudah jalan; `workers: 1`; hanya `channel: "chrome"` → butuh Chrome asli terpasang).

## Aturan wajib (dari AGENTS.md sebelumnya)

- Jangan install/impor library baru tanpa izin eksplisit pengguna.
- Jika fungsi/helper yang dicari tidak ada di repo, **TANYAKAN** — jangan mengarang nama.
- Ikuti struktur folder yang ada; patuhi token warna/font/spacing di `tailwind.config.js` + custom property `client/src/index.css` (Tailwind utility dulu, bukan CSS vanilla).
- Commit hanya bila diminta; pesan commit informal campur Indonesia/Inggris (tanpa conventional commits).

## Aturan penulisan AI Agent

# PANDUAN FORMAT RESPON (ARSTEKTUR & DOKUMENTASI)

## 1. Pemisahan State dan Komunikasi

- Jangan pernah menampilkan internal state seperti "Objective - Fix...", "Work State Completed", atau "Guardrails invariant" langsung di dalam penjelasan arsitektur untuk pengguna. Itu adalah catatan internal kerja.
- Jika pengguna meminta penjelasan arsitektur atau rencana, sajikan dalam format dokumen teknis yang bersih, profesional, dan mudah dipahami manusia.

## 2. Struktur Penulisan Arsitektur (Wajib)

Setiap kali menjelaskan arsitektur atau alur perbaikan (seperti perbaikan _endpoint_ 404), gunakan struktur berikut:

### 🎯 1. Masalah Utama (Context)

- Tulis dalam 1-2 kalimat pendek menggunakan bahasa yang manusiawi. Gunakan Bullet Points tebal di awal kata kunci.

### 📐 2. Alur Integrasi (Data Flow)

- Gunakan tabel untuk membandingkan komponen yang terlibat (Client vs Server) atau gambarkan alur datanya dengan diagram teks sederhana (ASCII/Mermaid jika didukung).
- Batasi penjelasan dalam tabel maksimal 1 kalimat per baris.

### 🛠️ 3. Rencana Perubahan Code (Action Plan)

- Kelompokkan berdasarkan file yang akan diubah.
- Gunakan format checklist (`- [ ]`) yang rapi.

## 3. Gaya Bahasa

- Hindari kalimat bertele-tele dan paragraf yang menumpuk.
- Gunakan prinsip "Scannable text" (Teks yang mudah dipindai mata). Gunakan huruf tebal (`**`) hanya pada entitas penting seperti nama file, metode HTTP, atau nama fungsi.
