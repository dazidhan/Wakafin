# Wakafin

Platform penyaluran dan pelaporan siklus hidup **Wakaf Melalui Uang** khusus Nazhir lokal (*Wakaf-First / Sharia-by-Design*) — Proyek Mata Kuliah **ICT dan Islam** (Kelompok 4, Semester 7 Tahun 2026).

---

## Fitur Utama yang Sudah Aktif

- **Beranda Editorial, Pencarian & Profil Lembaga:** Hero Momen Arch di awal halaman (15 slot momen program yang dapat diklik), Hero Spotlight Slider & Slider Testimoni Wakif bergaya *continuous auto-scroll* (berjalan mulus otomatis & tetap bisa digeser manual), katalog program wakaf dengan pencarian instan & filter status lintas 5 wilayah Nusantara, Bento Grid 3D *Mengapa Menunaikan Wakaf Bersama Wakafin*, serta halaman **Tentang Kami** (`/tentang-kami`) dan halaman **404** bermerek.
- **Tata Kelola 2 Gerbang (*Dual-Gate Governance*), Escrow Pencairan & Identitas Nazhir Terverifikasi:**
  - **Gerbang 1 — Seleksi Lembaga Nazhir & Rekening Lembaga (`/ajukan-nazhir`):** Wakif dapat mengajukan lembaga (DKM/Yayasan/Lembaga Wakaf) dengan menyertakan rekening bank resmi atas nama lembaga, mengunggah dokumen legalitas lembaga (`JPG`/`PNG`/`WEBP`/`PDF` maks 4 MB, **tanpa KTP pribadi**, tersimpan di bucket privat `wakafin-private` dengan akses Signed URL 5 menit), dan menyetujui Pakta Integritas Amanah; saat disetujui Super Admin, peran otomatis naik `WAKIF → NAZHIR` dalam transaksi ACID.
  - **Gerbang 2 — Persetujuan Tayang Program, Pratinjau Draf & Isolasi Multi-Nazhir:** Program buatan `NAZHIR` masuk status `MENUNGGU_PERSETUJUAN` (tersembunyi dari publik hingga disetujui pusat, namun dapat dipratinjau langsung lewat klik judul / tombol **Pratinjau Draf** di `/nazhir` dan diajukan ulang jika `DITOLAK`), sedangkan program buatan `SUPER_ADMIN` langsung tayang `PENGGALANGAN`. Setiap Nazhir terisolasi pada program miliknya sendiri (`403 FORBIDDEN_CAMPAIGN_OWNER`).
  - **Penyimpanan & Pencairan Dana Escrow (9 Tabel — `disbursement_requests`):** Dana wakaf ditampung aman di **Rekening Penampung Resmi (Escrow) Wakafin**; Nazhir mengajukan pencairan sesuai saldo Escrow tersedia (`available_escrow = terkumpul − SUM(PENDING + DISBURSED)`), Super Admin memverifikasi & mengunggah **bukti transfer resmi** (`JPG`/`PNG`/`WEBP`/`PDF` ≤ 4 MB) sebelum dana dicairkan, dan ringkasan Escrow + bukti transfer (dengan nomor rekening disamarkan `••••••4412`) terbuka di halaman detail program.
  - **Identitas Nazhir Publik:** Nama lembaga Nazhir + lencana **Terverifikasi** tampil jelas pada Kartu Program, Halaman Detail Program, Peta Sebaran, Sertifikat Ikrar Digital, dan Halaman Verifikasi QR Publik.
- **Peta Sebaran Program Nusantara (`/peta-program`) & Pemilih Lokasi Interaktif:** Peta Indonesia interaktif berbasis **Leaflet + OpenStreetMap** (gratis tanpa API key) dengan zoom presisi hingga level bangunan (`maxZoom: 19`), filter wilayah, popup kartu program, tautan **Buka di Google Maps**, serta **Interactive Map Picker** (pencarian Nominatim Indonesia, tempel tautan Google Maps, klik/seret pin, *reverse geocode* otomatis) di formulir program Nazhir menggantikan input koordinat manual.
- **Kalkulator Wakaf Hibrida (Multi-Paket 1–4 Opsi + Wakaf Mikro) & Berbagi Program:** Mendukung **Mode Nominal Bebas** (patungan mikro mulai **Rp 10.000** dengan tampilan ekuivalen paket real-time) dan **Mode Paket Aset** dengan pilihan **1 s.d. 4 opsi paket** per program (`unit_packages`), pencegahan *overfunding* (`sisa_target`), pencatatan `package_label` hingga Sertifikat & Buku Kas, serta tombol **Bagikan Program** (Salin Tautan + WhatsApp).
- **Akad Ikrar, Doa Wakif & Midtrans Snap Sandbox:** Persetujuan wajib Lafaz Ikrar Wakaf Digital, kolom opsional **Doa/Harapan Wakif** (`prayer_note`), opsi anonim publik (*Hamba Allah*, nama asli tetap sah di sertifikat), pembayaran Snap Sandbox, tombol **Lanjutkan Bayar** & **Cek Status Pembayaran** untuk transaksi `PENDING`, webhook SHA-512, serta transaksi ACID idempoten (`SELECT ... FOR UPDATE`).
- **Sertifikat Digital & Verifikasi QR Publik:** Terbit otomatis saat transaksi lunas (`SETTLEMENT`), cetak/simpan PDF via CSS `@media print`, dan verifikasi publik tanpa login di `/verify` atau `/verify/:code`.
- **Transparansi Program, Analitik Publik & Ekspor CSV:** Buku Kas masuk-keluar (+ bukti nota resmi di Supabase Storage & ekspor CSV 1-klik anti-*formula injection*), Timeline Siklus Hidup Aset (+ foto lapangan & catatan penyesuaian penutupan), **Pembaruan Otomatis (*Short Polling* 15 detik + *Page Visibility API*)**, serta tab **Analitik Program** (4 KPI kas program, Kesehatan & Realisasi Dana Program, serta Top-5 Sebaran Provinsi/Kota non-PII; sementara Tren Dana Masuk harian/mingguan berada di Panel Nazhir & Super Admin).
- **Keamanan & Panel 3-Role (`/dashboard`, `/ajukan-nazhir`, `/nazhir`, `/admin`):** Proteksi *rate limiting* (`429`) pada `/auth/login`, `/auth/register`, & `/users/password`, seluruh modal terstandarisasi `<ModalShell />` (*viewport-safe*), modal **Pengaturan Akun** (edit domisili & ubah password untuk semua role), modal konfirmasi & alasan penolakan bermerek (`ConfirmModal` & `RejectReasonModal`), Dashboard Wakif (`/dashboard`), Panel Pengelola Nazhir (`/nazhir` + **Ajukan Pencairan Escrow**, Riwayat Pencairan, & ekspor CSV program), serta **Panel Super Admin (`/admin`)** dengan tab antrean **Pengajuan Nazhir**, **Persetujuan Program**, & **Pencairan Dana** (wajib unggah bukti transfer), manajemen pengguna/Nazhir, *suspend* akun (*live session revocation*), monitor seluruh transaksi (+ ekspor CSV), dan **Log Audit** (+ ekspor CSV).

---

## Tech Stack

- **Frontend (`frontend/`):** React 19 (Vite 6) · Tailwind CSS v4 · React Router 7 · Axios · Recharts · Leaflet · `qrcode.react` · `@phosphor-icons/react` · Vitest
- **Backend (`backend/`):** Node.js v20+ / v24 (ESM) · Express.js · Prisma ORM v6 · Zod · `bcryptjs` · JWT · `multer` (`memoryStorage`) · Vitest + Supertest
- **Database & Storage:** Supabase (PostgreSQL + Storage REST API)
- **Payment Gateway:** Midtrans Snap Sandbox (Webhook SHA-512 + Fallback API *Cek Status*)

---

## Struktur Folder

```text
Wakafin/
├── backend/
│   ├── api/              # Entry point Vercel Serverless (index.js)
│   ├── prisma/           # schema.prisma, migrations/, seedData.js, seed.js
│   ├── src/              # config, lib (prisma, supabase, midtrans), middlewares,
│   │                     # validators, repositories, services, controllers, routes, utils
│   ├── tests/            # Automated tests backend (Vitest + Supertest)
│   └── vercel.json       # Konfigurasi routing & timeout Vercel Functions
├── frontend/
│   ├── public/           # favicon.svg & images/bento/
│   ├── src/              # pages, components (layout, home, campaign, checkout,
│   │                     # certificate, analytics, nazhir, admin, common, profile),
│   │                     # hooks, context, services, utils
│   ├── tests/            # Unit tests frontend (Vitest)
│   └── vercel.json       # Konfigurasi SPA rewrite & security headers Vercel
├── .gitignore
└── README.md
```

---

## Prasyarat Sebelum Menjalankan di Lokal

1. **Node.js** versi **20 LTS atau 24 LTS** (`node -v`) dan **npm** (`npm -v`).
2. **Proyek Supabase** aktif:
   - Salin **Transaction Pooler URL** (port `6543`, untuk `DATABASE_URL`) dan **Session Pooler / Direct URL** (port `5432`, untuk `DIRECT_URL`).
   - Buat 1 bucket Storage bernama **`wakafin-assets`** dengan visibilitas **Public** (untuk banner program, nota pengeluaran, dan foto milestone).
   - Salin **Project URL** (`SUPABASE_URL`) dan **Secret / Service Role Key** (`SUPABASE_SERVICE_ROLE_KEY`).
3. **Akun Midtrans Sandbox** (mode *Sandbox*):
   - Salin **Server Key** (`Mid-server-...`) dan **Client Key** (`Mid-client-...`) dari *Midtrans Dashboard → Settings → Access Keys*.

---

## Cara Menjalankan di Lokal (Setup Pertama Kali)

> **Penting:** Selalu pastikan Anda berada di dalam folder **`backend/`** saat menjalankan perintah Prisma atau seed, dan di dalam folder **`frontend/`** saat menjalankan Vite. Jangan menjalankan `npx prisma` dari folder root `Wakafin/`.

### Langkah 1 — Setup & Jalankan Backend (`http://localhost:5000`)

Buka **Terminal 1**, masuk ke folder `backend`:

```bash
cd backend
```

Salin file contoh environment:
- **Git Bash / macOS / Linux:**
  ```bash
  cp .env.example .env
  ```
- **Windows PowerShell:**
  ```powershell
  Copy-Item .env.example .env
  ```

Buka `backend/.env` dan lengkapi variabel berikut:

| Variabel | Keterangan |
|---|---|
| `PORT` | Port API lokal (default `5000`) |
| `FRONTEND_URL` | URL frontend untuk CORS (default `http://localhost:5173`) |
| `DATABASE_URL` | Connection string PostgreSQL Supabase port `6543` (`?pgbouncer=true`) |
| `DIRECT_URL` | Connection string PostgreSQL Supabase port `5432` (untuk migrasi Prisma) |
| `JWT_SECRET` | String acak minimal 32 karakter untuk token login |
| `SUPABASE_URL` | URL proyek Supabase (`https://<project-ref>.supabase.co`) |
| `SUPABASE_SERVICE_ROLE_KEY` | Secret key / service role key Supabase (hanya di backend, jangan ke frontend) |
| `SUPABASE_BUCKET` | Nama bucket public di Supabase Storage (`wakafin-assets`) |
| `MIDTRANS_SERVER_KEY` | Server Key Midtrans Sandbox (`Mid-server-...`) |
| `MIDTRANS_CLIENT_KEY` | Client Key Midtrans Sandbox (`Mid-client-...`) |
| `MIDTRANS_SIGNATURE_KEY` | *(Opsional)* Isi jika *Signature Secret Key* berbeda dari *Server Key* |
| `MIDTRANS_IS_PRODUCTION` | `false` untuk mode Sandbox |

Setelah `backend/.env` disimpan, jalankan perintah berikut **dari dalam folder `backend/`**:

```bash
npm install
npm run db:generate
npx prisma migrate deploy
npm run db:seed
npm run dev
```

Verifikasi backend menyala dengan membuka `http://localhost:5000/api/health` (harus mengembalikan status `200 OK`).

> **Catatan:** Perintah `npm run db:seed` bersifat **idempoten** (aman dijalankan ulang tanpa menduplikasi data). Dataset awal mengisi 9 akun (1 Super Admin, 1 Nazhir, 7 Wakif), 6 program wakaf (5 program publik lintas 5 wilayah Indonesia termasuk 3 program **Multi-Paket** + 1 draf antrean `MENUNGGU_PERSETUJUAN`), 2 data pengajuan Nazhir lengkap dengan rekening bank resmi lembaga (1 `APPROVED` + 1 antrean `PENDING`), 2 data pengajuan pencairan Escrow (1 `DISBURSED` lengkap bukti transfer resmi + 1 antrean `PENDING` untuk demo review di `/admin`), 20 transaksi (termasuk contoh wakaf mikro Rp 10.000 & Rp 25.000), 17 sertifikat, 23 entri Buku Kas, 10 milestone aset, dan 4 catatan awal Log Audit.

---

### Langkah 2 — Setup & Jalankan Frontend (`http://localhost:5173`)

Buka **Terminal 2** (biarkan Terminal 1 tetap berjalan), masuk ke folder `frontend`:

```bash
cd frontend
```

Salin file contoh environment:
- **Git Bash / macOS / Linux:**
  ```bash
  cp .env.example .env
  ```
- **Windows PowerShell:**
  ```powershell
  Copy-Item .env.example .env
  ```

Buka `frontend/.env` dan pastikan isinya sesuai:

```env
VITE_API_BASE_URL=http://localhost:5000/api
VITE_MIDTRANS_CLIENT_KEY=Mid-client-xxxx
VITE_MIDTRANS_SNAP_URL=https://app.sandbox.midtrans.com/snap/snap.js
```

*(Ganti `Mid-client-xxxx` dengan Client Key Midtrans Sandbox milik Anda.)*

Lalu install dependensi dan jalankan dev server:

```bash
npm install
npm run dev
```

Buka browser ke **`http://localhost:5173`**.

---

## Cara Menjalankan Harian (Setelah Setup Pertama Selesai)

Jika `.env`, migrasi, dan seed sudah pernah dijalankan sebelumnya, cukup buka **2 terminal** dari folder root `Wakafin/`:

**Terminal 1 — Backend:**
```bash
cd backend
npm run dev
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm run dev
```

---

## Akun Demo (Setelah `npm run db:seed`)

| Role | Email | Password | Akses Utama |
|---|---|---|---|
| **Super Admin** | `superadmin@wakafin.id` | `SuperAdmin123!` | Panel Super Admin (`/admin`: review antrean **Pengajuan Nazhir**, **Persetujuan Program**, & **Pencairan Dana Escrow**, kelola user & suspend akun, monitor transaksi, Log Audit) & pengawasan `/nazhir` |
| **Admin / Nazhir** | `nazhir@wakafin.id` | `Nazhir123!` | Panel Nazhir (`/nazhir`), kelola program milik lembaga sendiri (Multi-Paket, pratinjau draf, **Ajukan Pencairan Escrow**), Buku Kas, Milestone, Analitik |
| **Wakif 1** | `wakif1@wakafin.id` | `Wakif123!` | Dashboard Wakif (`/dashboard`), ajukan lembaga di `/ajukan-nazhir`, punya transaksi `PENDING` & sertifikat `WKF-2026-DEMO01` / `DEMO17` |
| **Wakif 5 (Contoh Pengaju Nazhir)** | `wakif5@wakafin.id` | `Wakif123!` | Memiliki 1 pengajuan Nazhir contoh (`PENDING` — *DKM Masjid Al-Hidayah Sleman*) yang siap ditinjau Super Admin di `/admin` |
| **Wakif 2 – 4, 6 – 7** | `wakif2@wakafin.id` s.d. `wakif7@wakafin.id` | `Wakif123!` | Simulasi Wakif lintas provinsi/kota |

**Contoh Kode Sertifikat Publik (tanpa login di `/verify`):**
- `WKF-2026-DEMO01` *(transaksi paket, anonim di daftar publik)*
- `WKF-2026-DEMO17` *(transaksi patungan mikro Rp 10.000)*

---

## Pengujian Otomatis & Build Verification

```bash
# Backend tests (11 file, 59 test — menggunakan in-memory store, tidak butuh koneksi DB)
cd backend
npm test

# Frontend tests (6 file, 26 test) & Production Build
cd frontend
npm test
npm run build
```

---

## Deploy Full Vercel (2 Project dari 1 Repo)

1. **Project Backend (`Root Directory: backend`):**
   - Import repo GitHub `Wakafin` di Vercel → pilih **Import single project** pada folder `backend`.
   - Isi seluruh Environment Variables backend (`NODE_ENV=production`, `FRONTEND_URL`, `DATABASE_URL` port `6543` + `?pgbouncer=true&connection_limit=1`, `DIRECT_URL` port `5432`, `JWT_SECRET` acak ≥ 32 karakter, kredensial Supabase & Midtrans Sandbox).
   - Verifikasi live: `GET https://<domain-backend>.vercel.app/api/health` → `200 OK`.
2. **Project Frontend (`Root Directory: frontend`):**
   - Import repo GitHub yang sama di Vercel → pilih **Import single project** pada folder `frontend`.
   - Isi `VITE_API_BASE_URL=https://<domain-backend>.vercel.app/api`, `VITE_MIDTRANS_CLIENT_KEY`, dan `VITE_MIDTRANS_SNAP_URL=https://app.sandbox.midtrans.com/snap/snap.js`.
3. **Sinkronisasi CORS & Midtrans Webhook:**
   - Perbarui `FRONTEND_URL` di Project Backend Vercel sesuai domain Frontend aktual, lalu klik **Redeploy**.
   - Di **Midtrans Dashboard Sandbox → Settings → Payment Notification URL**, isi `https://<domain-backend>.vercel.app/api/payments/midtrans/notification`.
4. **Rollback:** Jika terjadi kendala setelah rilis, buka tab **Deployments** pada project terkait di Vercel lalu pilih **Instant Rollback** ke rilis stabil sebelumnya.

---

## Troubleshooting Umum di Lokal

1. **Error `prisma@8` atau `Cannot find module .../Wakafin/prisma/seed.js`:**
   - Penyebab: Perintah dijalankan di folder root `Wakafin/`, bukan di dalam `backend/`.
   - Solusi: Jalankan `cd backend` terlebih dahulu, lalu pakai script lokal `npm run db:generate` dan `npm run db:seed`.
2. **Error `listen EADDRINUSE: address already in use :::5000`:**
   - Penyebab: Sudah ada server backend lain yang masih aktif di port `5000`.
   - Solusi: Tutup terminal backend sebelumnya (`Ctrl + C`) sebelum menjalankan `npm run dev` lagi.
3. **Error `EPERM: operation not permitted, rename ... query_engine-windows.dll.node` saat `db:generate` di Windows:**
   - Penyebab: Server `npm run dev` backend sedang berjalan dan mengunci file engine Prisma.
   - Solusi: Tekan `Ctrl + C` di terminal backend, jalankan `npm run db:generate`, lalu nyalakan lagi `npm run dev`.
4. **Status pembayaran Midtrans Sandbox masih `Menunggu Pembayaran` di `localhost`:**
   - Penyebab: Midtrans tidak bisa mengirim webhook langsung ke `localhost` tanpa tunnel (ngrok).
   - Solusi: Buka `/dashboard` → klik tombol **Cek Status Pembayaran** pada transaksi terkait; sistem langsung memverifikasi ke Midtrans API dan menerbitkan sertifikat secara atomik.

---

> **Keamanan:** Jangan pernah melakukan commit file `.env` atau menyebarkan kredensial Supabase/Midtrans ke repositori Git.
