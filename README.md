# Wakafin

Aplikasi web penyaluran dan transparansi siklus hidup dana **Wakaf Melalui Uang** khusus Nazhir lokal (*Wakaf-First / Sharia-by-Design*) — Proyek Mata Kuliah **ICT dan Islam** (Kelompok 4, Semester 7 Tahun 2026).

---

## Status Pengembangan (Sprint 1–3 Selesai)

- **Sprint 1 (Selesai):** Pondasi monorepo (`backend/` + `frontend/`), Prisma Schema 6 tabel PostgreSQL + seeder, REST API Auth & RBAC (`WAKIF`/`NAZHIR`), serta antarmuka publik & Auth (React Vite + Tailwind v4).
- **Sprint 2 (Selesai):** CRUD Kampanye + Upload Banner Supabase Storage, Kalkulator Paket Aset, Checkout Ikrar Wakaf + Midtrans Snap Sandbox + Webhook SHA-512 + Fallback *Cek Status* + ACID Settlement Idempoten (`SELECT ... FOR UPDATE`).
- **Sprint 3 (Selesai):** Sertifikat Ikrar Digital (`qrcode.react` + CSS `@media print`), Verifikasi QR Publik (`/verify/:code`), Buku Kas Transparansi + Upload Nota, Timeline Siklus Hidup Aset + Upload Foto, Penanganan Deadline (`closure_note`), **Pembaruan Otomatis Near Real-Time (*Short Polling* 15 detik + *Page Visibility API*)** via `useLiveCampaignUpdates`, serta Dashboard Analitik Nazhir (**Recharts**).

---

## Tech Stack

- **Frontend (`frontend/`):** React 19 (Vite) · Tailwind CSS v4 · React Router · Axios · Recharts · `qrcode.react` · `@phosphor-icons/react` · Vitest
- **Backend (`backend/`):** Node.js (ESM) · Express.js · Prisma ORM · Zod · `bcryptjs` · JWT · `multer` (`memoryStorage`) · Vitest + Supertest
- **Database & Storage:** Supabase (PostgreSQL + Storage REST API)
- **Payment Gateway:** Midtrans Snap Sandbox (Webhook SHA-512 + Fallback API *Cek Status*)

---

## Struktur Folder

```text
Wakafin/
├── backend/
│   ├── prisma/           # schema.prisma (6 tabel + 5 composite index) & seed.js
│   ├── src/              # config, lib (prisma, supabase, midtrans), middlewares, validators,
│   │                     # repositories, services, controllers, routes, utils
│   └── tests/            # Automated tests T1–T10 (Vitest + Supertest)
├── frontend/
│   ├── src/              # pages, components (layout, campaign, checkout, certificate, nazhir),
│   │                     # hooks (useLiveCampaignUpdates), context, services, mocks, utils
│   └── tests/            # Unit tests formatters, UnitCalculator, & T11 Short Polling (Vitest)
├── .gitignore            # Mengabaikan docs/, .env, node_modules/, dist/
└── README.md
```

---

## Cara Menjalankan di Lokal (Quick Start)

### 1. Menjalankan Backend API

```powershell
cd backend
Copy-Item .env.example .env
npm install
npx prisma generate
```

Edit `backend/.env` dan isi `DATABASE_URL`, `DIRECT_URL`, `SUPABASE_*`, serta `MIDTRANS_*`, lalu jalankan:

```powershell
npx prisma migrate dev --name init
npm run db:seed
npm run dev
```

Verifikasi: `http://localhost:5000/api/health`

### 2. Menjalankan Frontend

```powershell
cd frontend
Copy-Item .env.example .env
npm install
npm run dev
```

Buka browser: `http://localhost:5173`

---

## Koreografi Demo 2 Perangkat (Gelar Karya)

1. **Perangkat 1 (Layar Publik / Wakif):** Buka halaman detail program (`/campaigns/<slug>`), masuk ke tab **Buku Kas Transparansi** atau **Timeline Siklus Aset**. Pastikan indikator **`Pembaruan Otomatis Aktif`** terlihat.
2. **Perangkat 2 (Panel Admin / Nazhir):** Login sebagai Nazhir (`nazhir@wakafin.id`), buka `/nazhir`, lalu unggah **Catat Pengeluaran + Foto Nota** atau **Update Milestone + Foto Lapangan**.
3. **Hasil Live (Tanpa F5):** Dalam **≤ 15 detik**, layar Perangkat 1 otomatis menampilkan data baru beserta banner notifikasi pembaruan — dan berhenti polling saat tab browser tidak aktif (*Page Visibility API*).
4. **Demo QR Sertifikat:** Buka `/dashboard` Wakif → klik **Cetak Sertifikat** → scan QR Code dari HP untuk membuka `/verify/:code` secara publik (< 2 detik tanpa login).

---

## Akun Contoh (Setelah `npm run db:seed`)

| Role | Email | Password |
|---|---|---|
| **Admin / Nazhir** | `nazhir@wakafin.id` | `Nazhir123!` |
| **Wakif 1** | `wakif1@wakafin.id` | `Wakif123!` |
| **Wakif 2** | `wakif2@wakafin.id` | `Wakif123!` |

---

## Pengujian Otomatis (`T1–T11`) & Build Verification

```powershell
# Backend tests (T1–T10 — tidak butuh koneksi DB)
cd backend
npm test

# Frontend tests (formatters, UnitCalculator, T11 Short Polling) & Build
cd frontend
npm test
npm run build
```

> **Keamanan:** Jangan pernah menaruh file `.env` atau kredensial asli ke dalam Git.
