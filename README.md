<div align="center">

<img src="frontend/public/logo-wakafin.png" alt="Wakafin Logo" height="58" />

# Wakafin

**Transparent End-to-End *Wakaf Melalui Uang* (Cash-to-Asset Endowment) Platform**  
*Dual-gate Nazhir governance, escrow-backed disbursement, ACID payment settlement, and verifiable digital endowment certificates.*

<p>
  <a href="https://wakafin.vercel.app"><strong>Live Application</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="https://wakafin-api.vercel.app/api/health"><strong>API Health Check</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="#live-demo-credentials"><strong>Demo Accounts</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="#local-development"><strong>Local Setup</strong></a>
</p>

<p>
  <img src="https://img.shields.io/badge/React-19-111111?style=flat-square&logo=react&logoColor=61DAFB" alt="React 19" />
  <img src="https://img.shields.io/badge/Vite-6-111111?style=flat-square&logo=vite&logoColor=646CFF" alt="Vite 6" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-111111?style=flat-square&logo=tailwindcss&logoColor=38BDF8" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Express-4-111111?style=flat-square&logo=express&logoColor=FFFFFF" alt="Express" />
  <img src="https://img.shields.io/badge/Prisma-6-111111?style=flat-square&logo=prisma&logoColor=2D3748" alt="Prisma 6" />
  <img src="https://img.shields.io/badge/Supabase-PostgreSQL_%26_Storage-111111?style=flat-square&logo=supabase&logoColor=3ECF8E" alt="Supabase" />
  <img src="https://img.shields.io/badge/Tests-95_Passing-15803D?style=flat-square" alt="95 Tests Passing" />
  <img src="https://img.shields.io/badge/Deployed-Vercel-111111?style=flat-square&logo=vercel&logoColor=FFFFFF" alt="Deployed on Vercel" />
</p>

</div>

---

## Overview

**Wakafin** is a production-deployed full-stack web application built around **Wakaf Melalui Uang** (*cash-to-asset Islamic endowment*), where funds raised from donors (**Wakif**) are strictly earmarked to build and preserve perpetual physical assets—such as clean water wells, prayer spaces, and educational facilities—managed by verified local trustees (**Nazhir**).

Unlike generic crowdfunding tools, Wakafin enforces **Sharia-by-Design accountability across the entire fund lifecycle**:
- **Zero unvetted campaigns:** Institutions must pass a two-stage governance gate before raising or withdrawing a single rupiah.
- **Escrow-backed fund flow:** Funds settle into a central escrow ledger and are released only after admin review with verifiable transfer proof.
- **Perpetual public auditability:** Every settled contribution, expense receipt, escrow disbursement, and physical asset milestone is publicly traceable—backed by an A4 digital certificate with QR verification.

---

## System Architecture

```mermaid
flowchart LR
    Client["React 19 SPA (Vercel)\nTailwind v4 · Leaflet · Recharts"]
    API["Express REST API (Vercel Serverless)\nJWT Auth · RBAC · Zod · Rate Limiter"]
    DB[("Supabase PostgreSQL\nPrisma ORM · 9 Tables · ACID Locks")]
    PubStorage["Supabase Storage (Public)\nBanners · Receipts · Milestones"]
    PrivStorage["Supabase Storage (Private)\nLegal Docs · 5-min Signed URL"]
    Midtrans["Midtrans Snap Sandbox\nCheckout · SHA-512 Webhook · Status API"]

    Client -- "HTTPS JSON + Bearer JWT\n(15s Visibility-Aware Polling)" --> API
    Client -- "Snap Popup Checkout" --> Midtrans
    Midtrans -- "POST Webhook (SHA-512)" --> API
    API -- "Verify / Cancel Status" --> Midtrans
    API -- "Row-Level Locks (FOR UPDATE)" --> DB
    API -- "Direct Upload (<= 3-4 MB)" --> PubStorage
    API -- "Admin-Only Signed URL" --> PrivStorage
```

---

## Core Capabilities by Role

| Role | Key Capabilities |
|---|---|
| **Public & Wakif** *(Endower)* | Browse & search live campaigns, explore the **Nusantara Interactive Map** (`/peta-program`), calculate endowments via **Multi-Package (1–4 options) or Micro-Waqf (from Rp 10,000)**, sign a digital **Ikrar Wakaf** pledge with optional prayer note & anonymous display (*Hamba Allah*), complete **Midtrans Snap** checkout, manage 24-hour `PENDING` sessions (resume / check status / cancel), print A4 Landscape certificates, and verify any certificate publicly via QR code (`/verify/:code`). |
| **Verified Nazhir** *(Local Trustee)* | Apply as an institutional Nazhir (`/ajukan-nazhir`) with official bank account & legal documents, create campaigns with an **Interactive Map Picker** (Nominatim search, Google Maps URL parser, drag-and-drop pin) and multi-package tiers, preview draft campaigns prior to central approval, submit **Escrow Disbursement Requests**, record expense ledger entries with receipts, update physical asset lifecycle milestones, and export CSV reports. |
| **Super Admin** *(Central Governance)* | Operate the `/admin` governance console: inspect private Nazhir legal documents via short-lived Signed URLs, approve/reject **Nazhir Applications** (atomically upgrading `WAKIF -> NAZHIR`), review & publish **Campaign Drafts**, approve **Escrow Disbursements** with mandatory transfer proof upload, manage/suspend accounts with live session revocation, monitor platform-wide transactions, and audit immutable **Audit Logs** (CSV exportable). |

---

## Engineering & Security Highlights

- **ACID Financial Integrity & Idempotent Settlement:** Payment settlement executes inside Prisma `$transaction` blocks with PostgreSQL row-level locking (`SELECT ... FOR UPDATE`), preventing double-settlement, duplicate certificates, and campaign overfunding. Midtrans webhooks verify SHA-512 signatures, handle dashboard test pings cleanly, and pair with an anti-race-condition cancellation endpoint (`POST /api/donations/:order_id/cancel`) that queries Midtrans live before cancelling.
- **Dual-Gate Governance & Escrow Accounting:** Institutional onboarding (**Gate 1**) and campaign publishing (**Gate 2**) are enforced server-side. Available escrow balance is computed strictly as `available_escrow = collected_amount - SUM(PENDING + DISBURSED)`, ensuring Nazhir requests can never exceed verified funds, while public displays mask institutional bank accounts (`••••••4412`).
- **Defense-in-Depth Security:**
  - **Private Document Isolation:** Legal documents upload to a private Supabase bucket (`wakafin-private`) and are served exclusively via 5-minute Signed URLs behind `SUPER_ADMIN` RBAC.
  - **BOLA / IDOR & Multi-Tenant Isolation:** Campaign mutations verify ownership (`403 FORBIDDEN_CAMPAIGN_OWNER`); private certificates, payment status checks, and cancellations enforce owner-or-admin authorization.
  - **Live Session Revocation & Rate Limiting:** Suspending an account immediately invalidates active JWTs on the next request; auth and password endpoints enforce rate limiting (`429`) alongside `helmet`, strict Zod schemas, MIME/size validation (`3 MB` images, `4 MB` documents), and CSV formula-injection neutralization.
- **Zero-API-Key Geospatial Stack:** Interactive Indonesia map (`/peta-program`) and campaign location picker run on **Leaflet + OpenStreetMap** (`maxZoom: 19`) + **Nominatim** geocoding and Google Maps URL parsing—with direct *"Open in Google Maps"* deep links.
- **Print-Ready A4 Digital Certificates:** Responsive container-query (`cqi`) A4 Landscape certificate renderer with custom calligraphy typography (`Alex Brush` + `Libre Baskerville`), embedded verification QR code, and `@media print` PDF export.
- **100% Database-Driven:** Zero hardcoded mock fallbacks in production; hero moments, live campaigns, prayers, map coordinates, ledgers, and analytics query PostgreSQL directly, refreshed via visibility-aware short polling (`useLiveCampaignUpdates`).

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite 6, Tailwind CSS v4, React Router 7, Axios, Recharts, Leaflet, Embla Carousel, `qrcode.react`, Phosphor Icons |
| **Backend** | Node.js (ESM), Express 4, Prisma ORM 6, Zod, Helmet, `bcryptjs`, `jsonwebtoken`, `multer` (`memoryStorage`) |
| **Database & Storage** | Supabase PostgreSQL (Transaction Pooler `6543` + Direct `5432`), Supabase Storage (`wakafin-assets` public + `wakafin-private` private) |
| **Payments** | Midtrans Snap Sandbox (Snap JS, SHA-512 Webhook Verification, Core Status & Cancel API) |
| **Testing & Deployment** | Vitest 3, Supertest 7, Vercel (2-project split: Static SPA + Serverless Express API) |

---

## Project Structure

```text
Wakafin/
├── backend/
│   ├── api/                  # Vercel Serverless entrypoint (index.js)
│   ├── prisma/               # schema.prisma (9 models), migrations/, seedData.js, seed.js
│   ├── src/
│   │   ├── config/           # Environment parsing & validation
│   │   ├── lib/              # Prisma singleton, Supabase Storage REST, Midtrans client
│   │   ├── middlewares/      # JWT auth + live suspend check, RBAC, rate limiter, multer, error handler
│   │   ├── validators/       # Zod request schemas
│   │   ├── repositories/     # Data-access layer (Prisma + in-memory test adapter)
│   │   ├── services/         # Domain logic (settlement, governance, escrow, analytics, audit)
│   │   ├── controllers/      # HTTP handlers
│   │   ├── routes/           # Modular Express routers
│   │   └── utils/            # CSV sanitizer, URL/masking helpers, formatters
│   ├── tests/                # 11 Vitest + Supertest integration & security suites (64 tests)
│   └── vercel.json
├── frontend/
│   ├── public/               # logo-wakafin.png, logo-wakafin2.png, images/bento/, images/template-sertif-wakafin.webp
│   ├── src/
│   │   ├── pages/            # Home, CampaignDetail, ProjectMap, WakifDashboard, NazhirDashboard, AdminDashboard, Verify, ApplyNazhir
│   │   ├── components/       # layout, home, campaign, checkout, certificate, analytics, nazhir, admin, common, profile
│   │   ├── hooks/            # useLiveCampaignUpdates (15s polling + Page Visibility API)
│   │   ├── context/          # AuthContext
│   │   ├── services/         # Axios API client
│   │   └── utils/            # Unit calculator, map helpers, payment session, security & CSV utilities
│   ├── tests/                # 7 Vitest unit test suites (31 tests)
│   └── vercel.json
└── README.md
```

---

## Live Demo Credentials

You can test the full 3-role workflow immediately on **[wakafin.vercel.app](https://wakafin.vercel.app)** (running on **Midtrans Sandbox**—no real money is charged):

| Role | Email | Password | What to Try |
|---|---|---|---|
| **Super Admin** | `superadmin@wakafin.id` | `SuperAdmin123!` | Open `/admin` to review pending Nazhir applications (with private Signed URL doc viewer), approve campaign drafts, approve escrow disbursements with transfer proof, and inspect Audit Logs. |
| **Verified Nazhir** | `nazhir@wakafin.id` | `Nazhir123!` | Open `/nazhir` to create a multi-package campaign with the Interactive Map Picker, preview pending drafts, submit an escrow disbursement request, log expenses, or update asset milestones. |
| **Wakif (Donor)** | `wakif1@wakafin.id` | `Wakif123!` | Explore `/dashboard`, resume/cancel pending payments, complete a Snap Sandbox endowment, and print/verify an A4 digital certificate. |
| **Wakif (Applicant)** | `wakif5@wakafin.id` | `Wakif123!` | Has a pre-seeded `PENDING` Nazhir application (*DKM Masjid Al-Hidayah Sleman*) ready for Super Admin review. |

**Public Certificate Verification (No Login Required):** Visit `/verify` and enter `WKF-2026-DEMO01` *(package endowment, anonymous publicly)* or `WKF-2026-DEMO17` *(Rp 10,000 micro-waqf)*.

---

## Database & API Reference

<details>
<summary><strong>Database Schema (9 PostgreSQL Models via Prisma)</strong></summary>

| Model | Responsibility |
|---|---|
| `User` | Accounts (`WAKIF`, `NAZHIR`, `SUPER_ADMIN`), domicile metadata, institution name, official bank account, active/suspended status |
| `Campaign` | Waqf programs, governance status (`MENUNGGU_PERSETUJUAN`, `DITOLAK`, `PENGGALANGAN`, `PENGADAAN`, `BEROPERASI`, `DITUTUP`), multi-package JSON (`unit_packages`), coordinates & region |
| `Donation` | Transactions (`PENDING`, `SETTLEMENT`, `EXPIRED`, `CANCELLED`, `FAILED`), Midtrans Snap token, `package_label`, `prayer_note`, anonymous flag |
| `Certificate` | Auto-issued on `SETTLEMENT` with unique verification code (`WKF-YYYY-XXXXXX`), donor legal name, and immutable pledge snapshot |
| `LedgerEntry` | Public cashbook (`INCOME` / `EXPENSE`) linked to donations or verified expense receipts |
| `AssetMilestone` | Physical asset lifecycle updates with field photos and timestamped descriptions |
| `NazhirApplication` | Gate 1 institutional verification queue, official bank details, private legal document path, review notes |
| `DisbursementRequest` | Escrow withdrawal requests (`PENDING`, `DISBURSED`, `REJECTED`), masked bank snapshots, and mandatory admin transfer proof |
| `AuditLog` | Immutable security & governance trail recording actor, action, target entity, and metadata |

</details>

<details>
<summary><strong>Key REST API Endpoints</strong></summary>

- **Auth & Profile:** `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `PATCH /api/users/profile`, `PATCH /api/users/password`
- **Public Catalog & Transparency:** `GET /api/campaigns`, `GET /api/campaigns/prayers`, `GET /api/campaigns/:slug`, `GET /api/campaigns/:slug/ledger`, `GET /api/campaigns/:slug/milestones`, `GET /api/campaigns/:slug/analytics`
- **Checkout, Payments & Certificates:** `POST /api/donations/checkout`, `GET /api/donations/me`, `POST /api/donations/:order_id/check-status`, `POST /api/donations/:order_id/cancel`, `POST /api/payments/midtrans-webhook` *(+ alias `/api/payments/midtrans/notification`)*, `GET /api/certificates/:code` *(public)*, `GET /api/certificates/:code/private` *(owner/admin)*
- **Dual-Gate Governance & Escrow:** `POST /api/nazhir-applications`, `GET /api/nazhir-applications/me`, `GET /api/admin/nazhir-applications`, `GET /api/nazhir-applications/:id/document` *(5-min Signed URL)*, `PATCH /api/admin/nazhir-applications/:id/review`, `PATCH /api/admin/campaigns/:id/review`, `POST /api/campaigns/:id/disbursements`, `PATCH /api/admin/disbursements/:id/review`
- **Nazhir & Admin Operations:** `POST/PATCH/DELETE /api/campaigns`, `POST /api/campaigns/:id/ledger`, `POST /api/campaigns/:id/milestones`, `GET /api/admin/overview`, `GET/PATCH /api/admin/users`, `GET /api/admin/donations`, `GET /api/admin/audit-logs`

</details>

---

## Testing & Verification

Automated tests run fast and deterministically without requiring a live database (backend suites run against an in-memory repository adapter via Vitest + Supertest).

| Suite | Files | Tests | Coverage Focus |
|---|---:|---:|---|
| **Backend (`backend/tests/`)** | 11 | 64 | Auth, RBAC, Campaign CRUD, Checkout, Idempotent Settlement & Cancel, Dual-Gate Governance, Multi-Package & Escrow, Transparency, Analytics, Admin, Security Hardening (BOLA/IDOR, Rate Limiting, Signed URLs, Live Suspend) |
| **Frontend (`frontend/tests/`)** | 7 | 31 | Hybrid Unit Calculator, Payment Session 24h Logic, Map & Google Maps URL Helpers, Visibility-Aware Polling Hook, CSV Formula Sanitizer, Formatters, Security Helpers |
| **Total** | **18** | **95** | **100% passing + zero-warning Vite production build** |

```bash
# Run backend test suite (64 tests)
cd backend && npm test

# Run frontend test suite (31 tests) & verify production build
cd frontend && npm test && npm run build
```

---

## Local Development

### Prerequisites

- **Node.js** `20 LTS` or `24 LTS` and **npm**
- **Supabase project** with PostgreSQL URLs (`6543` Transaction Pooler + `5432` Direct) and **two Storage buckets**:
  - `wakafin-assets` (**Public** — campaign banners, receipts, milestone photos)
  - `wakafin-private` (**Private** — institutional legal documents served via Signed URL)
- **Midtrans Sandbox account** (`Server Key` & `Client Key` from *Settings → Access Keys*)

### 1. Backend (`http://localhost:5000`)

```bash
cd backend
cp .env.example .env   # On Windows PowerShell: Copy-Item .env.example .env
# Fill in DATABASE_URL, DIRECT_URL, JWT_SECRET, Supabase, and Midtrans credentials

npm install
npm run db:generate
npx prisma migrate deploy
npm run db:seed        # Idempotent: safe to re-run
npm run dev
```

Verify the API is healthy at `http://localhost:5000/api/health` (`200 OK`).

### 2. Frontend (`http://localhost:5173`)

```bash
cd frontend
cp .env.example .env   # On Windows PowerShell: Copy-Item .env.example .env
# Set VITE_API_BASE_URL=http://localhost:5000/api and VITE_MIDTRANS_CLIENT_KEY

npm install
npm run dev
```

<details>
<summary><strong>Environment Variables Reference</strong></summary>

#### Backend (`backend/.env`)

| Variable | Description |
|---|---|
| `PORT` | Local API port (default `5000`) |
| `NODE_ENV` | `development` or `production` |
| `FRONTEND_URL` | Allowed CORS origin(s), comma-separated for multiple domains |
| `DATABASE_URL` | Supabase PostgreSQL Transaction Pooler URL (port `6543`, `?pgbouncer=true&connection_limit=1`) |
| `DIRECT_URL` | Supabase PostgreSQL Direct/Session URL (port `5432`, used by Prisma migrations) |
| `JWT_SECRET` | Cryptographically random secret (`>= 32` characters) |
| `JWT_EXPIRES_IN` | JWT expiration duration (default `7d`) |
| `SUPABASE_URL` | Supabase project URL (`https://<project-ref>.supabase.co`) |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key (server-side only, never expose to client) |
| `SUPABASE_BUCKET` | Public storage bucket name (`wakafin-assets`) |
| `SUPABASE_PRIVATE_BUCKET` | Private storage bucket name (`wakafin-private`) |
| `MIDTRANS_SERVER_KEY` | Midtrans Sandbox Server Key |
| `MIDTRANS_CLIENT_KEY` | Midtrans Sandbox Client Key |
| `MIDTRANS_SIGNATURE_KEY` | *(Optional)* Custom Signature Key if different from `MIDTRANS_SERVER_KEY` |
| `MIDTRANS_IS_PRODUCTION` | `false` for Midtrans Sandbox |

#### Frontend (`frontend/.env`)

| Variable | Description |
|---|---|
| `VITE_API_BASE_URL` | Backend base URL (e.g., `http://localhost:5000/api`) |
| `VITE_MIDTRANS_CLIENT_KEY` | Midtrans Sandbox Client Key |
| `VITE_MIDTRANS_SNAP_URL` | `https://app.sandbox.midtrans.com/snap/snap.js` |

</details>

<details>
<summary><strong>Vercel Deployment (2-Project Split from 1 Repository)</strong></summary>

1. **Backend Project (`Root Directory: backend`):** Import repository as a single project, configure all backend environment variables (`NODE_ENV=production`), and verify `GET https://<api-domain>.vercel.app/api/health`.
2. **Frontend Project (`Root Directory: frontend`):** Import the same repository as a single project and set `VITE_API_BASE_URL` to the deployed backend API URL.
3. **CORS & Midtrans Webhook Sync:** Update `FRONTEND_URL` in the backend Vercel project to match the deployed frontend origin and redeploy. Configure Midtrans *Payment Notification URL* to `https://<api-domain>.vercel.app/api/payments/midtrans-webhook`.

</details>

<details>
<summary><strong>Common Local Troubleshooting</strong></summary>

- **Prisma command fails from repo root:** Always run `npm run db:generate`, `npx prisma migrate deploy`, and `npm run db:seed` inside `backend/`.
- **`EPERM` renaming `query_engine-windows.dll.node` on Windows:** Stop the running backend dev server (`Ctrl + C`), run `npm run db:generate`, then start `npm run dev` again.
- **`EADDRINUSE` on port `5000`:** Terminate any existing backend process bound to port `5000` before restarting.
- **Midtrans webhook not reaching `localhost`:** Open `/dashboard` and click **Cek Status Pembayaran**—the backend queries Midtrans directly and settles the transaction atomically.

</details>

---

> **Security Note:** Never commit `.env` files or expose `SUPABASE_SERVICE_ROLE_KEY`, `JWT_SECRET`, or `MIDTRANS_SERVER_KEY` to client bundles or version control.
