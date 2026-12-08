/**
 * Mock data Sprint 1 — 100% mengikuti skema Prisma & kontrak API (PRD Bagian 5 & 6).
 * Diganti otomatis oleh GET /api/campaigns di Sprint 2.
 */
export const MOCK_CAMPAIGNS = [
  {
    id: '11111111-1111-4111-8111-111111111111',
    title: 'Wakaf Sumur Bor Air Bersih Desa Sukamaju',
    slug: 'wakaf-sumur-bor-desa-sukamaju',
    description:
      'Pengadaan sumur bor kedalaman 60 meter lengkap dengan pompa submersible dan tandon 5.000 liter untuk melayani 180 kepala keluarga di Desa Sukamaju.',
    banner_url: 'https://picsum.photos/seed/wakafin-sumur-bor/1200/750',
    target_amount: 45000000,
    collected_amount: 28500000,
    unit_name: '1 Meter Pengeboran & Pipa',
    unit_price: 150000,
    status: 'PENGGALANGAN',
    deadline: '2026-12-31T23:59:59.000Z',
    closure_note: null,
    nazhir_contact: 'nazhir.sukamaju@wakafin.id | WA 0812-3456-7890',
    wakif_count: 64,
    created_at: '2026-12-01T08:00:00.000Z',
  },
  {
    id: '22222222-2222-4222-8222-222222222222',
    title: 'Wakaf Renovasi Tempat Wudhu & Sanitasi Masjid Al-Ikhlas',
    slug: 'wakaf-tempat-wudhu-masjid-al-ikhlas',
    description:
      'Pembangunan ulang 16 keran wudhu ramah lansia dan saluran drainase permanen di Masjid Al-Ikhlas agar jamaah dapat beribadah dengan nyaman.',
    banner_url: 'https://picsum.photos/seed/wakafin-masjid-wudhu/1200/750',
    target_amount: 25000000,
    collected_amount: 25000000,
    unit_name: '1 Sak Semen & Material Keramik',
    unit_price: 50000,
    status: 'TERDANAI',
    deadline: '2026-12-20T23:59:59.000Z',
    closure_note: null,
    nazhir_contact: 'dkm.alikhlas@wakafin.id | WA 0813-9876-5432',
    wakif_count: 112,
    created_at: '2026-11-20T08:00:00.000Z',
  },
  {
    id: '33333333-3333-4333-8333-333333333333',
    title: 'Wakaf Perpustakaan & Meja Belajar Madrasah Nurul Huda',
    slug: 'wakaf-perpustakaan-madrasah-nurul-huda',
    description:
      'Pengadaan 20 set meja belajar kayu jati, 4 rak buku permanen, dan koleksi buku referensi Islam-sains untuk 120 santri Madrasah Nurul Huda.',
    banner_url: 'https://picsum.photos/seed/wakafin-madrasah-buku/1200/750',
    target_amount: 30000000,
    collected_amount: 30000000,
    unit_name: '1 Paket Rak & Buku Referensi',
    unit_price: 100000,
    status: 'AKTIF',
    deadline: '2026-11-30T23:59:59.000Z',
    closure_note: null,
    nazhir_contact: 'madrasah.nurulhuda@wakafin.id | WA 0815-1122-3344',
    wakif_count: 89,
    created_at: '2026-11-05T08:00:00.000Z',
  },
];
