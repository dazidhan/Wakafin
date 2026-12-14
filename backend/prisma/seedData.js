/**
 * Dataset demonstrasi Wakafin (100% konsisten secara akuntansi, UUID deterministik).
 * Dipakai oleh prisma/seed.js (idempoten via upsert) dan diverifikasi oleh tests/seedData.test.js.
 */

export const DEMO_ASSET_BASE =
  'https://wrkmcwwjekbycyehqyux.supabase.co/storage/v1/object/public/wakafin-assets/demo';

export const DEMO_USERS = [
  {
    id: '10000000-0000-4000-8000-000000000001',
    name: 'Nazhir Amanah Nusantara',
    email: 'nazhir@wakafin.id',
    role: 'NAZHIR',
    province: 'DKI Jakarta',
    city: 'Jakarta Selatan',
  },
  {
    id: '10000000-0000-4000-8000-000000000002',
    name: 'Ahmad Fauzi',
    email: 'wakif1@wakafin.id',
    role: 'WAKIF',
    province: 'Jawa Barat',
    city: 'Kota Bandung',
  },
  {
    id: '10000000-0000-4000-8000-000000000003',
    name: 'Siti Rahmawati',
    email: 'wakif2@wakafin.id',
    role: 'WAKIF',
    province: 'Banten',
    city: 'Kota Tangerang Selatan',
  },
  {
    id: '10000000-0000-4000-8000-000000000004',
    name: 'Hendra Wijaya',
    email: 'wakif3@wakafin.id',
    role: 'WAKIF',
    province: 'DKI Jakarta',
    city: 'Jakarta Timur',
  },
  {
    id: '10000000-0000-4000-8000-000000000005',
    name: 'Nurul Hidayah',
    email: 'wakif4@wakafin.id',
    role: 'WAKIF',
    province: 'Jawa Timur',
    city: 'Kota Surabaya',
  },
  {
    id: '10000000-0000-4000-8000-000000000006',
    name: 'Ridwan Pratama',
    email: 'wakif5@wakafin.id',
    role: 'WAKIF',
    province: 'DI Yogyakarta',
    city: 'Kabupaten Sleman',
  },
  {
    id: '10000000-0000-4000-8000-000000000007',
    name: 'Dewi Lestari',
    email: 'wakif6@wakafin.id',
    role: 'WAKIF',
    province: 'Jawa Barat',
    city: 'Kota Bogor',
  },
  {
    id: '10000000-0000-4000-8000-000000000008',
    name: 'Fajar Nugroho',
    email: 'wakif7@wakafin.id',
    role: 'WAKIF',
    province: 'Sumatera Barat',
    city: 'Kota Padang',
  },
  {
    id: '10000000-0000-4000-8000-000000000009',
    name: 'Super Admin Wakafin',
    email: 'superadmin@wakafin.id',
    role: 'SUPER_ADMIN',
    province: 'DKI Jakarta',
    city: 'Jakarta Selatan',
  },
];

export const DEMO_CAMPAIGNS = [
  {
    id: '20000000-0000-4000-8000-000000000001',
    title: 'Wakaf Sumur Bor Air Bersih Desa Sukamaju',
    slug: 'wakaf-sumur-bor-desa-sukamaju',
    description:
      'Pengadaan sumur bor kedalaman 60 meter lengkap dengan pompa submersible dan tandon 5.000 liter untuk melayani 180 kepala keluarga di Desa Sukamaju.',
    bannerUrl: `${DEMO_ASSET_BASE}/banner-sumur-bor.jpg`,
    targetAmount: 15000000,
    collectedAmount: 10225000,
    unitName: '1 Meter Pengeboran & Pipa',
    unitPrice: 150000,
    unitPackages: [
      { id: 'pkg-1', name: '1 Meter Pengeboran & Pipa', price: 150000 },
      { id: 'pkg-2', name: '1 Paket Semen & Sambungan Pipa', price: 300000 },
      { id: 'pkg-3', name: '1 Porsi Pompa Submersible', price: 750000 },
    ],
    status: 'PENGGALANGAN',
    deadline: '2026-12-31T23:59:59.000Z',
    closureNote: null,
    nazhirContact: 'nazhir.sukamaju@wakafin.id | WA 0812-3456-7890',
    locationName: 'Kabupaten Tanah Datar, Sumatera Barat',
    latitude: -0.4642,
    longitude: 100.588,
    createdById: DEMO_USERS[0].id,
    reviewedById: DEMO_USERS[8].id,
    reviewedAt: '2026-11-28T09:00:00.000Z',
    createdAt: '2026-11-28T08:00:00.000Z',
  },
  {
    id: '20000000-0000-4000-8000-000000000002',
    title: 'Wakaf Karpet & Sound System Musholla Al-Falah',
    slug: 'wakaf-karpet-musholla-al-falah',
    description:
      'Pengadaan karpet sajadah tebal 50 meter dan perangkat audio khutbah jernih untuk menunjang kenyamanan ibadah jamaah Musholla Al-Falah.',
    bannerUrl: `${DEMO_ASSET_BASE}/banner-musholla-alfalah.jpg`,
    targetAmount: 5000000,
    collectedAmount: 4510000,
    unitName: '1 Meter Karpet Sajadah',
    unitPrice: 100000,
    unitPackages: [
      { id: 'pkg-1', name: '1 Meter Karpet Sajadah', price: 100000 },
      { id: 'pkg-2', name: '1 Paket Mikrofon & Kabel Audio', price: 250000 },
      { id: 'pkg-3', name: '1 Unit Speaker Utama Musholla', price: 500000 },
    ],
    status: 'PENGGALANGAN',
    deadline: '2026-12-28T23:59:59.000Z',
    closureNote: null,
    nazhirContact: 'musholla.alfalah@wakafin.id | WA 0812-8899-1122',
    locationName: 'Kabupaten Bandung, Jawa Barat',
    latitude: -7.0128,
    longitude: 107.6144,
    createdById: DEMO_USERS[0].id,
    reviewedById: DEMO_USERS[8].id,
    reviewedAt: '2026-12-01T09:00:00.000Z',
    createdAt: '2026-12-01T08:00:00.000Z',
  },
  {
    id: '20000000-0000-4000-8000-000000000003',
    title: 'Wakaf Renovasi Tempat Wudhu & Sanitasi Masjid Al-Ikhlas',
    slug: 'wakaf-tempat-wudhu-masjid-al-ikhlas',
    description:
      'Pembangunan ulang 16 keran wudhu ramah lansia dan saluran drainase permanen di Masjid Al-Ikhlas agar jamaah dapat beribadah dengan nyaman.',
    bannerUrl: `${DEMO_ASSET_BASE}/banner-wudhu-alikhlas.jpg`,
    targetAmount: 10000000,
    collectedAmount: 10000000,
    unitName: '1 Sak Semen & Keramik',
    unitPrice: 50000,
    status: 'TERDANAI',
    deadline: '2026-12-20T23:59:59.000Z',
    closureNote: null,
    nazhirContact: 'dkm.alikhlas@wakafin.id | WA 0813-9876-5432',
    locationName: 'Kota Banjarmasin, Kalimantan Selatan',
    latitude: -3.3194,
    longitude: 114.5908,
    createdById: DEMO_USERS[0].id,
    reviewedById: DEMO_USERS[8].id,
    reviewedAt: '2026-11-24T09:00:00.000Z',
    createdAt: '2026-11-24T08:00:00.000Z',
  },
  {
    id: '20000000-0000-4000-8000-000000000004',
    title: 'Wakaf Perpustakaan & Meja Belajar Madrasah Nurul Huda',
    slug: 'wakaf-perpustakaan-madrasah-nurul-huda',
    description:
      'Pengadaan 20 set meja belajar kayu jati, 4 rak buku permanen, dan koleksi buku referensi Islam-sains untuk 120 santri Madrasah Nurul Huda.',
    bannerUrl: `${DEMO_ASSET_BASE}/banner-perpustakaan-madrasah.jpg`,
    targetAmount: 12000000,
    collectedAmount: 12000000,
    unitName: '1 Paket Rak & Buku Referensi',
    unitPrice: 100000,
    unitPackages: [
      { id: 'pkg-1', name: '1 Paket Rak & Buku Referensi', price: 100000 },
      { id: 'pkg-2', name: '1 Set Meja Belajar Kayu Jati', price: 250000 },
      { id: 'pkg-3', name: '1 Paket Koleksi 30 Kitab Santri', price: 500000 },
    ],
    status: 'AKTIF',
    deadline: '2026-11-30T23:59:59.000Z',
    closureNote: null,
    nazhirContact: 'madrasah.nurulhuda@wakafin.id | WA 0815-1122-3344',
    locationName: 'Kabupaten Gowa, Sulawesi Selatan',
    latitude: -5.2072,
    longitude: 119.4619,
    createdById: DEMO_USERS[0].id,
    reviewedById: DEMO_USERS[8].id,
    reviewedAt: '2026-11-18T09:00:00.000Z',
    createdAt: '2026-11-18T08:00:00.000Z',
  },
  {
    id: '20000000-0000-4000-8000-000000000005',
    title: 'Wakaf Pengadaan Ambulans Layanan Umat Cipayung',
    slug: 'wakaf-ambulans-layanan-umat-cipayung',
    description:
      'Program penghimpunan dana armada layanan kesehatan darurat untuk warga Kecamatan Cipayung dan sekitarnya.',
    bannerUrl: `${DEMO_ASSET_BASE}/banner-poskes-cipayung.jpg`,
    targetAmount: 20000000,
    collectedAmount: 6000000,
    unitName: '1 Paket Operasional Medis',
    unitPrice: 200000,
    status: 'DITUTUP',
    deadline: '2026-12-01T23:59:59.000Z',
    closureNote:
      'Tenggat waktu tercapai sebelum target 100%. Sesuai musyawarah Nazhir dan kaidah wakaf melalui uang, dana Rp 6.000.000 dialihkan sepenuhnya untuk pengadaan 2 unit tandu lipat, tabung oksigen portabel, dan kotak P3K permanen bagi Pos Kesehatan Warga Cipayung.',
    nazhirContact: 'poskes.cipayung@wakafin.id | WA 0817-2233-4455',
    locationName: 'Jakarta Timur, DKI Jakarta',
    latitude: -6.3227,
    longitude: 106.8998,
    createdById: DEMO_USERS[0].id,
    reviewedById: DEMO_USERS[8].id,
    reviewedAt: '2026-11-15T09:00:00.000Z',
    createdAt: '2026-11-15T08:00:00.000Z',
  },
  {
    id: '20000000-0000-4000-8000-000000000006',
    title: 'Wakaf Panel Surya & Penerangan Masjid Al-Hidayah Sleman',
    slug: 'wakaf-panel-surya-masjid-al-hidayah-sleman',
    description:
      'Pengadaan sistem panel surya 3 kWp beserta lampu LED hemat energi agar kegiatan shalat berjamaah dan TPA anak-anak Masjid Al-Hidayah tetap terang tanpa khawatir pemadaman listrik.',
    bannerUrl: `${DEMO_ASSET_BASE}/banner-masjid-courtyard.jpg`,
    targetAmount: 18000000,
    collectedAmount: 0,
    unitName: '1 Paket Sel Surya & Baterai',
    unitPrice: 150000,
    status: 'MENUNGGU_PERSETUJUAN',
    deadline: '2027-02-28T23:59:59.000Z',
    closureNote: null,
    nazhirContact: 'dkm.alhidayah@wakafin.id | WA 0818-5544-3322',
    locationName: 'Kabupaten Sleman, DI Yogyakarta',
    latitude: -7.7156,
    longitude: 110.3556,
    createdById: DEMO_USERS[0].id,
    reviewNote: null,
    reviewedById: null,
    reviewedAt: null,
    createdAt: '2026-12-10T07:30:00.000Z',
  },
];

export const DEMO_DONATIONS = [
  // Campaign 1 (Sumur Bor — Total SETTLEMENT = 10.200.000)
  {
    id: '30000000-0000-4000-8000-000000000001',
    orderId: 'WKF-20261201-DEMO01',
    userId: DEMO_USERS[1].id, // Ahmad Fauzi (Jawa Barat) — anonim di publik, asli di sertifikat
    campaignId: DEMO_CAMPAIGNS[0].id,
    packageQty: 20,
    amount: 3000000,
    isAnonymous: true,
    ikrarAccepted: true,
    prayerNote:
      'Semoga setiap tetes air bersih yang mengalir untuk warga desa menjadi amal jariyah yang tidak terputus bagi orang tua kami',
    paymentStatus: 'SETTLEMENT',
    paidAt: '2026-12-01T09:30:00.000Z',
    createdAt: '2026-12-01T09:25:00.000Z',
    certificateCode: 'WKF-2026-DEMO01',
  },
  {
    id: '30000000-0000-4000-8000-000000000002',
    orderId: 'WKF-20261202-DEMO02',
    userId: DEMO_USERS[3].id, // Hendra Wijaya (DKI Jakarta)
    campaignId: DEMO_CAMPAIGNS[0].id,
    packageQty: 20,
    amount: 3000000,
    isAnonymous: false,
    ikrarAccepted: true,
    paymentStatus: 'SETTLEMENT',
    paidAt: '2026-12-02T11:15:00.000Z',
    createdAt: '2026-12-02T11:10:00.000Z',
    certificateCode: 'WKF-2026-DEMO02',
  },
  {
    id: '30000000-0000-4000-8000-000000000003',
    orderId: 'WKF-20261204-DEMO03',
    userId: DEMO_USERS[4].id, // Nurul Hidayah (Jawa Timur)
    campaignId: DEMO_CAMPAIGNS[0].id,
    packageQty: 16,
    amount: 2400000,
    isAnonymous: false,
    ikrarAccepted: true,
    paymentStatus: 'SETTLEMENT',
    paidAt: '2026-12-04T14:20:00.000Z',
    createdAt: '2026-12-04T14:15:00.000Z',
    certificateCode: 'WKF-2026-DEMO03',
  },
  {
    id: '30000000-0000-4000-8000-000000000004',
    orderId: 'WKF-20261206-DEMO04',
    userId: DEMO_USERS[5].id, // Ridwan Pratama (DI Yogyakarta)
    campaignId: DEMO_CAMPAIGNS[0].id,
    packageQty: 12,
    amount: 1800000,
    isAnonymous: false,
    ikrarAccepted: true,
    paymentStatus: 'SETTLEMENT',
    paidAt: '2026-12-06T16:40:00.000Z',
    createdAt: '2026-12-06T16:35:00.000Z',
    certificateCode: 'WKF-2026-DEMO04',
  },
  {
    id: '30000000-0000-4000-8000-000000000019',
    orderId: 'WKF-20261208-DEMO16',
    userId: DEMO_USERS[5].id, // Ridwan Pratama (DI Yogyakarta — patungan mikro Rp 25.000)
    campaignId: DEMO_CAMPAIGNS[0].id,
    packageQty: null,
    amount: 25000,
    isAnonymous: false,
    ikrarAccepted: true,
    prayerNote:
      'Bismillah, semoga ikhtiar kecil ini ikut melancarkan pengadaan air bersih dan membawa keberkahan bagi warga Desa Sukamaju',
    paymentStatus: 'SETTLEMENT',
    paidAt: '2026-12-08T09:15:00.000Z',
    createdAt: '2026-12-08T09:10:00.000Z',
    certificateCode: 'WKF-2026-DEMO16',
  },

  // Campaign 2 (Musholla Al-Falah — Total SETTLEMENT = 4.500.000, sisa 500.000 / 5 paket)
  {
    id: '30000000-0000-4000-8000-000000000005',
    orderId: 'WKF-20261203-DEMO05',
    userId: DEMO_USERS[2].id, // Siti Rahmawati (Banten)
    campaignId: DEMO_CAMPAIGNS[1].id,
    packageQty: 15,
    amount: 1500000,
    isAnonymous: false,
    ikrarAccepted: true,
    prayerNote:
      'Semoga jamaah Musholla Al-Falah semakin khusyuk beribadah di atas saf yang nyaman dan penuh berkah',
    paymentStatus: 'SETTLEMENT',
    paidAt: '2026-12-03T10:05:00.000Z',
    createdAt: '2026-12-03T10:00:00.000Z',
    certificateCode: 'WKF-2026-DEMO05',
  },
  {
    id: '30000000-0000-4000-8000-000000000006',
    orderId: 'WKF-20261205-DEMO06',
    userId: DEMO_USERS[6].id, // Dewi Lestari (Jawa Barat)
    campaignId: DEMO_CAMPAIGNS[1].id,
    packageQty: 20,
    amount: 2000000,
    isAnonymous: false,
    ikrarAccepted: true,
    paymentStatus: 'SETTLEMENT',
    paidAt: '2026-12-05T13:10:00.000Z',
    createdAt: '2026-12-05T13:05:00.000Z',
    certificateCode: 'WKF-2026-DEMO06',
  },
  {
    id: '30000000-0000-4000-8000-000000000007',
    orderId: 'WKF-20261207-DEMO07',
    userId: DEMO_USERS[7].id, // Fajar Nugroho (Sumatera Barat — rank #6 di luar Top-5)
    campaignId: DEMO_CAMPAIGNS[1].id,
    packageQty: 10,
    amount: 1000000,
    isAnonymous: false,
    ikrarAccepted: true,
    paymentStatus: 'SETTLEMENT',
    paidAt: '2026-12-07T08:45:00.000Z',
    createdAt: '2026-12-07T08:40:00.000Z',
    certificateCode: 'WKF-2026-DEMO07',
  },
  {
    id: '30000000-0000-4000-8000-000000000020',
    orderId: 'WKF-20261208-DEMO17',
    userId: DEMO_USERS[1].id, // Ahmad Fauzi (Jawa Barat — patungan mikro Rp 10.000)
    campaignId: DEMO_CAMPAIGNS[1].id,
    packageQty: null,
    amount: 10000,
    isAnonymous: false,
    ikrarAccepted: true,
    prayerNote:
      'Alhamdulillah bisa ikut patungan wakaf mulai sepuluh ribu, semoga jadi ladang pahala yang terus mengalir untuk keluarga kami',
    paymentStatus: 'SETTLEMENT',
    paidAt: '2026-12-08T10:30:00.000Z',
    createdAt: '2026-12-08T10:25:00.000Z',
    certificateCode: 'WKF-2026-DEMO17',
  },

  // Campaign 3 (Tempat Wudhu Al-Ikhlas — Total SETTLEMENT = 10.000.000 / 100%)
  {
    id: '30000000-0000-4000-8000-000000000008',
    orderId: 'WKF-20261128-DEMO08',
    userId: DEMO_USERS[1].id, // Ahmad Fauzi (anonim)
    campaignId: DEMO_CAMPAIGNS[2].id,
    packageQty: 80,
    amount: 4000000,
    isAnonymous: true,
    ikrarAccepted: true,
    paymentStatus: 'SETTLEMENT',
    paidAt: '2026-11-28T15:00:00.000Z',
    createdAt: '2026-11-28T14:55:00.000Z',
    certificateCode: 'WKF-2026-DEMO08',
  },
  {
    id: '30000000-0000-4000-8000-000000000009',
    orderId: 'WKF-20261130-DEMO09',
    userId: DEMO_USERS[3].id, // Hendra Wijaya (DKI Jakarta)
    campaignId: DEMO_CAMPAIGNS[2].id,
    packageQty: 70,
    amount: 3500000,
    isAnonymous: false,
    ikrarAccepted: true,
    prayerNote:
      'Semoga tempat wudhu ramah lansia di Masjid Al-Ikhlas memudahkan para orang tua beribadah dengan tenang setiap hari',
    paymentStatus: 'SETTLEMENT',
    paidAt: '2026-11-30T10:30:00.000Z',
    createdAt: '2026-11-30T10:25:00.000Z',
    certificateCode: 'WKF-2026-DEMO09',
  },
  {
    id: '30000000-0000-4000-8000-000000000010',
    orderId: 'WKF-20261201-DEMO10',
    userId: DEMO_USERS[2].id, // Siti Rahmawati (Banten)
    campaignId: DEMO_CAMPAIGNS[2].id,
    packageQty: 50,
    amount: 2500000,
    isAnonymous: false,
    ikrarAccepted: true,
    paymentStatus: 'SETTLEMENT',
    paidAt: '2026-12-01T17:00:00.000Z',
    createdAt: '2026-12-01T16:55:00.000Z',
    certificateCode: 'WKF-2026-DEMO10',
  },

  // Campaign 4 (Perpustakaan Nurul Huda — Total SETTLEMENT = 12.000.000 / 100% AKTIF)
  {
    id: '30000000-0000-4000-8000-000000000011',
    orderId: 'WKF-20261125-DEMO11',
    userId: DEMO_USERS[6].id, // Dewi Lestari (Jawa Barat)
    campaignId: DEMO_CAMPAIGNS[3].id,
    packageQty: 50,
    amount: 5000000,
    isAnonymous: false,
    ikrarAccepted: true,
    paymentStatus: 'SETTLEMENT',
    paidAt: '2026-11-25T09:15:00.000Z',
    createdAt: '2026-11-25T09:10:00.000Z',
    certificateCode: 'WKF-2026-DEMO11',
  },
  {
    id: '30000000-0000-4000-8000-000000000012',
    orderId: 'WKF-20261126-DEMO12',
    userId: DEMO_USERS[4].id, // Nurul Hidayah (Jawa Timur)
    campaignId: DEMO_CAMPAIGNS[3].id,
    packageQty: 40,
    amount: 4000000,
    isAnonymous: false,
    ikrarAccepted: true,
    prayerNote:
      'Melihat para santri belajar dengan fasilitas buku dan meja baru membuat hati tenang, semoga lahir generasi berilmu dan berakhlak mulia',
    paymentStatus: 'SETTLEMENT',
    paidAt: '2026-11-26T12:00:00.000Z',
    createdAt: '2026-11-26T11:55:00.000Z',
    certificateCode: 'WKF-2026-DEMO12',
  },
  {
    id: '30000000-0000-4000-8000-000000000013',
    orderId: 'WKF-20261127-DEMO13',
    userId: DEMO_USERS[5].id, // Ridwan Pratama (DI Yogyakarta)
    campaignId: DEMO_CAMPAIGNS[3].id,
    packageQty: 30,
    amount: 3000000,
    isAnonymous: false,
    ikrarAccepted: true,
    paymentStatus: 'SETTLEMENT',
    paidAt: '2026-11-27T15:30:00.000Z',
    createdAt: '2026-11-27T15:25:00.000Z',
    certificateCode: 'WKF-2026-DEMO13',
  },

  // Campaign 5 (Ambulans Cipayung DITUTUP — Total SETTLEMENT = 6.000.000 / 30%)
  {
    id: '30000000-0000-4000-8000-000000000014',
    orderId: 'WKF-20261126-DEMO14',
    userId: DEMO_USERS[3].id, // Hendra Wijaya (DKI Jakarta)
    campaignId: DEMO_CAMPAIGNS[4].id,
    packageQty: 18,
    amount: 3600000,
    isAnonymous: false,
    ikrarAccepted: true,
    paymentStatus: 'SETTLEMENT',
    paidAt: '2026-11-26T16:00:00.000Z',
    createdAt: '2026-11-26T15:55:00.000Z',
    certificateCode: 'WKF-2026-DEMO14',
  },
  {
    id: '30000000-0000-4000-8000-000000000015',
    orderId: 'WKF-20261128-DEMO15',
    userId: DEMO_USERS[2].id, // Siti Rahmawati (Banten)
    campaignId: DEMO_CAMPAIGNS[4].id,
    packageQty: 12,
    amount: 2400000,
    isAnonymous: false,
    ikrarAccepted: true,
    paymentStatus: 'SETTLEMENT',
    paidAt: '2026-11-28T18:20:00.000Z',
    createdAt: '2026-11-28T18:15:00.000Z',
    certificateCode: 'WKF-2026-DEMO15',
  },

  // Non-SETTLEMENT transactions (T3 proof & Dashboard Wakif Pending UI)
  {
    id: '30000000-0000-4000-8000-000000000016',
    orderId: 'WKF-20261207-PEND01',
    userId: DEMO_USERS[1].id, // Ahmad Fauzi
    campaignId: DEMO_CAMPAIGNS[0].id,
    packageQty: 2,
    amount: 300000,
    isAnonymous: false,
    ikrarAccepted: true,
    paymentStatus: 'PENDING',
    paidAt: null,
    createdAt: '2026-12-07T18:00:00.000Z',
    certificateCode: null,
  },
  {
    id: '30000000-0000-4000-8000-000000000017',
    orderId: 'WKF-20261208-PEND02',
    userId: DEMO_USERS[1].id, // Ahmad Fauzi
    campaignId: DEMO_CAMPAIGNS[1].id,
    packageQty: 1,
    amount: 100000,
    isAnonymous: false,
    ikrarAccepted: true,
    paymentStatus: 'PENDING',
    paidAt: null,
    createdAt: '2026-12-08T08:00:00.000Z',
    certificateCode: null,
  },
  {
    id: '30000000-0000-4000-8000-000000000018',
    orderId: 'WKF-20261204-EXPD01',
    userId: DEMO_USERS[2].id, // Siti Rahmawati
    campaignId: DEMO_CAMPAIGNS[0].id,
    packageQty: 3,
    amount: 450000,
    isAnonymous: false,
    ikrarAccepted: true,
    paymentStatus: 'EXPIRED',
    paidAt: null,
    createdAt: '2026-12-04T09:00:00.000Z',
    certificateCode: null,
  },
];

export const DEMO_EXPENSES = [
  // Campaign 1 (Sumur Bor Desa Sukamaju — Masuk 10.225.000, Escrow Cair 3.500.000, Keluar 3.500.000 -> Sisa 6.725.000)
  {
    id: '50000000-0000-4000-8000-000000000007',
    campaignId: DEMO_CAMPAIGNS[0].id,
    amount: 1250000,
    description:
      'Biaya survei geolistrik, uji titik akuifer & perizinan pengeboran Desa Sukamaju (CV Tirta Geosains)',
    receiptUrl: `${DEMO_ASSET_BASE}/receipt-geolistrik-sumurbor.svg`,
    createdAt: '2026-12-03T13:30:00.000Z',
  },
  {
    id: '50000000-0000-4000-8000-000000000008',
    campaignId: DEMO_CAMPAIGNS[0].id,
    amount: 2250000,
    description:
      'Uang muka pembelian pipa casing PVC 4 inci & mobilisasi mesin rig bor tahap 1 (TB Sumber Makmur)',
    receiptUrl: `${DEMO_ASSET_BASE}/receipt-pipa-sumurbor.svg`,
    createdAt: '2026-12-07T11:15:00.000Z',
  },

  // Campaign 3 (Masjid Al-Ikhlas — Masuk 10M, Keluar 5.5M -> Sisa 4.5M siap demo Short Polling)
  {
    id: '50000000-0000-4000-8000-000000000001',
    campaignId: DEMO_CAMPAIGNS[2].id,
    amount: 3200000,
    description: 'Pembelian 40 sak semen, keramik anti-slip, dan 16 keran kuningan (TB Berkah)',
    receiptUrl: `${DEMO_ASSET_BASE}/receipt-keramik-alikhlas.svg`,
    createdAt: '2026-12-02T10:00:00.000Z',
  },
  {
    id: '50000000-0000-4000-8000-000000000002',
    campaignId: DEMO_CAMPAIGNS[2].id,
    amount: 2300000,
    description: 'Upah tukang tahap 1 & pemasangan instalasi pipa saluran pembuangan',
    receiptUrl: `${DEMO_ASSET_BASE}/receipt-tukang-alikhlas.svg`,
    createdAt: '2026-12-05T15:30:00.000Z',
  },

  // Campaign 4 (Perpustakaan Nurul Huda — Masuk 12M, Keluar 11.4M -> Sisa 600k pemeliharaan)
  {
    id: '50000000-0000-4000-8000-000000000003',
    campaignId: DEMO_CAMPAIGNS[3].id,
    amount: 5200000,
    description: 'Pengadaan 20 set meja belajar kayu jati dari pengrajin Jepara',
    receiptUrl: `${DEMO_ASSET_BASE}/receipt-meja-nurulhuda.svg`,
    createdAt: '2026-11-29T11:00:00.000Z',
  },
  {
    id: '50000000-0000-4000-8000-000000000004',
    campaignId: DEMO_CAMPAIGNS[3].id,
    amount: 3400000,
    description: 'Pembuatan 4 rak buku permanen dan pencahayaan ruang baca',
    receiptUrl: `${DEMO_ASSET_BASE}/receipt-rak-nurulhuda.svg`,
    createdAt: '2026-12-01T14:00:00.000Z',
  },
  {
    id: '50000000-0000-4000-8000-000000000005',
    campaignId: DEMO_CAMPAIGNS[3].id,
    amount: 2800000,
    description: 'Pembelian 160 eksemplar buku referensi Islam, sains, dan literasi santri',
    receiptUrl: `${DEMO_ASSET_BASE}/receipt-buku-nurulhuda.svg`,
    createdAt: '2026-12-03T16:15:00.000Z',
  },

  // Campaign 5 (Ambulans DITUTUP — Masuk 6M, Keluar 6M -> Sisa 0 sesuai closure_note)
  {
    id: '50000000-0000-4000-8000-000000000006',
    campaignId: DEMO_CAMPAIGNS[4].id,
    amount: 6000000,
    description:
      'Pengalihan aset sejenis: pembelian 2 tandu lipat, 2 tabung oksigen portabel & kit P3K Pos Kesehatan Cipayung',
    receiptUrl: `${DEMO_ASSET_BASE}/receipt-medis-cipayung.svg`,
    createdAt: '2026-12-03T11:00:00.000Z',
  },
];

export const DEMO_MILESTONES = [
  // Campaign 1 (Sumur Bor)
  {
    id: '60000000-0000-4000-8000-000000000001',
    campaignId: DEMO_CAMPAIGNS[0].id,
    phase: 'PENGADAAN',
    title: 'Survei Geolistrik & Penetapan Titik Pengeboran',
    description:
      'Tim teknis bersama tokoh masyarakat Desa Sukamaju telah menetapkan titik sumber air bersih pada kedalaman estimasi 60 meter di samping musholla desa.',
    photoUrl: `${DEMO_ASSET_BASE}/banner-sumur-bor.jpg`,
    createdAt: '2026-12-03T09:00:00.000Z',
  },
  {
    id: '60000000-0000-4000-8000-000000000011',
    campaignId: DEMO_CAMPAIGNS[0].id,
    phase: 'PENGADAAN',
    title: 'Pengiriman Pipa Casing PVC & Persiapan Mobilisasi Rig Bor',
    description:
      'Dana termin pertama sebesar Rp 3.500.000 telah dicairkan dan dibelanjakan untuk survei geolistrik serta uang muka pipa casing PVC 4 inci dan mobilisasi mesin rig bor menuju lokasi pengeboran Desa Sukamaju.',
    photoUrl: `${DEMO_ASSET_BASE}/banner-sumur-bor.jpg`,
    createdAt: '2026-12-07T14:00:00.000Z',
  },
  // Campaign 2 (Musholla Al-Falah)
  {
    id: '60000000-0000-4000-8000-000000000002',
    campaignId: DEMO_CAMPAIGNS[1].id,
    phase: 'PENGADAAN',
    title: 'Pengukuran Ruang Shalat & Pemilihan Sampel Karpet',
    description:
      'Pengurus DKM Al-Falah telah menyelesaikan pengukuran saf shalat seluas 50 meter persegi dan memilih karpet tebal standar masjid.',
    photoUrl: `${DEMO_ASSET_BASE}/banner-musholla-alfalah.jpg`,
    createdAt: '2026-12-05T10:30:00.000Z',
  },
  // Campaign 3 (Masjid Al-Ikhlas)
  {
    id: '60000000-0000-4000-8000-000000000003',
    campaignId: DEMO_CAMPAIGNS[2].id,
    phase: 'PENGADAAN',
    title: 'Pembongkaran Area Wudhu Lama & Pengiriman Material',
    description:
      'Seluruh 40 sak semen, keramik anti-slip, dan 16 keran kuningan sudah tiba di Masjid Al-Ikhlas. Pembongkaran saluran lama selesai 100%.',
    photoUrl: `${DEMO_ASSET_BASE}/banner-wudhu-alikhlas.jpg`,
    createdAt: '2026-12-02T14:00:00.000Z',
  },
  {
    id: '60000000-0000-4000-8000-000000000004',
    campaignId: DEMO_CAMPAIGNS[2].id,
    phase: 'PENGADAAN',
    title: 'Pemasangan Pipa Drainase & Dudukan Wudhu Ramah Lansia',
    description:
      'Pengerjaan pipa pembuangan permanen dan 4 titik dudukan wudhu khusus jamaah lansia telah mencapai progres fisik 65%.',
    photoUrl: `${DEMO_ASSET_BASE}/banner-masjid-courtyard.jpg`,
    createdAt: '2026-12-06T16:00:00.000Z',
  },
  // Campaign 4 (Perpustakaan Nurul Huda — lengkap 4 milestone)
  {
    id: '60000000-0000-4000-8000-000000000005',
    campaignId: DEMO_CAMPAIGNS[3].id,
    phase: 'PENGADAAN',
    title: 'Pengiriman 20 Set Meja Belajar & 4 Rak Buku Permanen',
    description:
      'Seluruh mebel kayu jati dan rak buku telah tiba serta dirakit di ruang perpustakaan Madrasah Nurul Huda.',
    photoUrl: `${DEMO_ASSET_BASE}/banner-perpustakaan-madrasah.jpg`,
    createdAt: '2026-11-30T11:30:00.000Z',
  },
  {
    id: '60000000-0000-4000-8000-000000000006',
    campaignId: DEMO_CAMPAIGNS[3].id,
    phase: 'PENGADAAN',
    title: 'Katalogisasi 160 Koleksi Buku Referensi Santri',
    description:
      'Pengurus madrasah menata koleksi kitab fikih, sains, bahasa, dan buku bacaan anak berdasarkan jenjang kelas.',
    photoUrl: `${DEMO_ASSET_BASE}/banner-perpustakaan-madrasah.jpg`,
    createdAt: '2026-12-03T17:00:00.000Z',
  },
  {
    id: '60000000-0000-4000-8000-000000000007',
    campaignId: DEMO_CAMPAIGNS[3].id,
    phase: 'AKTIF',
    title: 'Peresmian Perpustakaan Wakaf Madrasah Nurul Huda',
    description:
      'Aset wakaf resmi beroperasi penuh dan mulai dimanfaatkan setiap hari oleh 120 santri untuk belajar kelompok dan membaca.',
    photoUrl: `${DEMO_ASSET_BASE}/banner-perpustakaan-madrasah.jpg`,
    createdAt: '2026-12-05T09:00:00.000Z',
  },
  {
    id: '60000000-0000-4000-8000-000000000008',
    campaignId: DEMO_CAMPAIGNS[3].id,
    phase: 'PEMELIHARAAN',
    title: 'Laporan Pemeliharaan & Pemanfaatan Pekan Pertama',
    description:
      'Tercatat 94 kunjungan baca santri pada pekan pertama. Seluruh meja, rak, dan penerangan dalam kondisi terawat baik.',
    photoUrl: `${DEMO_ASSET_BASE}/banner-masjid-courtyard.jpg`,
    createdAt: '2026-12-07T15:00:00.000Z',
  },
  // Campaign 5 (Ambulans Cipayung DITUTUP — audit trail T8)
  {
    id: '60000000-0000-4000-8000-000000000009',
    campaignId: DEMO_CAMPAIGNS[4].id,
    phase: 'PENUTUPAN',
    title: 'Penutupan Program & Catatan Penyesuaian Aset Wakaf',
    description:
      'Tenggat waktu tercapai sebelum target 100%. Sesuai musyawarah Nazhir dan kaidah wakaf melalui uang, dana Rp 6.000.000 dialihkan sepenuhnya untuk pengadaan 2 unit tandu lipat, tabung oksigen portabel, dan kotak P3K permanen bagi Pos Kesehatan Warga Cipayung.',
    photoUrl: null,
    createdAt: '2026-12-02T09:00:00.000Z',
  },
  {
    id: '60000000-0000-4000-8000-000000000010',
    campaignId: DEMO_CAMPAIGNS[4].id,
    phase: 'AKTIF',
    title: 'Serah Terima Peralatan Medis Darurat ke Pos Kesehatan Warga',
    description:
      '2 tandu lipat, 2 tabung oksigen portabel, dan kit P3K telah diserahterimakan dan aktif digunakan untuk penanganan darurat warga Cipayung.',
    photoUrl: `${DEMO_ASSET_BASE}/banner-poskes-cipayung.jpg`,
    createdAt: '2026-12-04T13:00:00.000Z',
  },
];

export const DEMO_AUDIT_LOGS = [
  {
    id: '70000000-0000-4000-8000-000000000001',
    actorId: DEMO_USERS[8].id,
    actorRole: 'SUPER_ADMIN',
    action: 'CREATE_NAZHIR_ACCOUNT',
    targetType: 'USER',
    targetId: DEMO_USERS[0].id,
    summary: 'Membuat akun pengelola Nazhir resmi untuk Nazhir Amanah Nusantara (nazhir@wakafin.id).',
    createdAt: '2026-11-14T08:00:00.000Z',
  },
  {
    id: '70000000-0000-4000-8000-000000000002',
    actorId: DEMO_USERS[0].id,
    actorRole: 'NAZHIR',
    action: 'CLOSE_CAMPAIGN',
    targetType: 'CAMPAIGN',
    targetId: DEMO_CAMPAIGNS[4].id,
    summary:
      'Menutup program Wakaf Pengadaan Ambulans Layanan Umat Cipayung sebelum 100% dengan catatan pengalihan aset medis sejenis.',
    createdAt: '2026-12-02T09:00:00.000Z',
  },
  {
    id: '70000000-0000-4000-8000-000000000003',
    actorId: DEMO_USERS[0].id,
    actorRole: 'NAZHIR',
    action: 'RECORD_EXPENSE',
    targetType: 'LEDGER',
    targetId: DEMO_CAMPAIGNS[2].id,
    summary:
      'Mencatat pengeluaran Rp 2.300.000 pada Wakaf Renovasi Tempat Wudhu & Sanitasi Masjid Al-Ikhlas beserta bukti nota.',
    createdAt: '2026-12-05T15:30:00.000Z',
  },
  {
    id: '70000000-0000-4000-8000-000000000004',
    actorId: DEMO_USERS[8].id,
    actorRole: 'SUPER_ADMIN',
    action: 'APPROVE_DISBURSEMENT',
    targetType: 'DISBURSEMENT',
    targetId: '90000000-0000-4000-8000-000000000003',
    summary:
      'Menyetujui & mentransfer pencairan Escrow termin 1 Rp 3.500.000 untuk Wakaf Sumur Bor Air Bersih Desa Sukamaju ke rekening BSI resmi lembaga.',
    createdAt: '2026-12-03T11:00:00.000Z',
  },
  {
    id: '70000000-0000-4000-8000-000000000005',
    actorId: DEMO_USERS[0].id,
    actorRole: 'NAZHIR',
    action: 'RECORD_EXPENSE',
    targetType: 'LEDGER',
    targetId: DEMO_CAMPAIGNS[0].id,
    summary:
      'Mencatat pengeluaran Rp 2.250.000 (DP pipa casing PVC 4 inci & mobilisasi rig bor) pada Wakaf Sumur Bor Air Bersih Desa Sukamaju beserta bukti nota.',
    createdAt: '2026-12-07T11:15:00.000Z',
  },
];

export const DEMO_NAZHIR_APPLICATIONS = [
  {
    id: '80000000-0000-4000-8000-000000000001',
    userId: DEMO_USERS[0].id, // Nazhir Amanah Nusantara (sudah terverifikasi)
    organizationName: 'Nazhir Amanah Nusantara',
    organizationType: 'LEMBAGA_WAKAF',
    legalNumber: 'BWI-3.3.00412/2025',
    province: 'DKI Jakarta',
    city: 'Jakarta Selatan',
    address: 'Jl. Kemang Timur Raya No. 28, Pasar Minggu, Jakarta Selatan',
    phone: '0812-3456-7890',
    profileSummary:
      'Lembaga nazhir terdaftar yang berfokus pada pengelolaan aset fisik air bersih, fasilitas ibadah, dan sarana pendidikan masyarakat di seluruh Indonesia secara transparan.',
    legalDocumentUrl: `${DEMO_ASSET_BASE}/legal-bwi-amanah-nusantara.svg`,
    bankName: 'Bank Syariah Indonesia (BSI)',
    bankAccountNumber: '7189004412',
    bankAccountHolder: 'Yayasan Nazhir Amanah Nusantara',
    integrityAccepted: true,
    status: 'APPROVED',
    reviewNote: 'Dokumen legalitas lembaga dan verifikasi lapangan telah dinyatakan lengkap.',
    reviewedById: DEMO_USERS[8].id,
    reviewedAt: '2026-11-14T08:00:00.000Z',
    createdAt: '2026-11-13T10:00:00.000Z',
  },
  {
    id: '80000000-0000-4000-8000-000000000002',
    userId: DEMO_USERS[5].id, // Ridwan Pratama (wakif5@wakafin.id — antrean PENDING demo)
    organizationName: 'DKM Masjid Al-Hidayah Sleman',
    organizationType: 'DKM_MASJID',
    legalNumber: 'SK-DKM/042/KUA-SLM/XI/2026',
    province: 'DI Yogyakarta',
    city: 'Kabupaten Sleman',
    address: 'Dusun Kaliurang Selatan RT 04 RW 02, Pakem, Kabupaten Sleman',
    phone: '0818-5544-3322',
    profileSummary:
      'Dewan Kemakmuran Masjid Al-Hidayah yang menaungi kegiatan ibadah harian, TPA 85 santri, serta program pengadaan fasilitas air bersih dan penerangan mandiri bagi warga sekitar.',
    legalDocumentUrl: `${DEMO_ASSET_BASE}/legal-dkm-alhidayah.svg`,
    bankName: 'Bank Muamalat Indonesia',
    bankAccountNumber: '5310088291',
    bankAccountHolder: 'DKM Masjid Al-Hidayah Sleman',
    integrityAccepted: true,
    status: 'PENDING',
    reviewNote: null,
    reviewedById: null,
    reviewedAt: null,
    createdAt: '2026-12-10T08:15:00.000Z',
  },
];

export const DEMO_DISBURSEMENTS = [
  {
    id: '90000000-0000-4000-8000-000000000001',
    campaignId: DEMO_CAMPAIGNS[3].id, // Perpustakaan Nurul Huda (collected 12.000.000)
    requestedById: DEMO_USERS[0].id,
    amount: 11400000,
    purpose:
      'Pencairan dana pengadaan 20 set meja belajar kayu jati, 4 unit rak buku permanen, dan 160 eksemplar koleksi kitab serta buku referensi Madrasah Nurul Huda.',
    bankName: 'Bank Syariah Indonesia (BSI)',
    bankAccountNumber: '7189004412',
    bankAccountHolder: 'Yayasan Nazhir Amanah Nusantara',
    status: 'DISBURSED',
    transferProofUrl: `${DEMO_ASSET_BASE}/transfer-nurulhuda-bsi.svg`,
    reviewNote:
      'Rencana pengadaan telah diverifikasi dan dana Rp 11.400.000 telah ditransfer dari Rekening Penampung Wakafin ke rekening BSI resmi lembaga.',
    reviewedById: DEMO_USERS[8].id,
    reviewedAt: '2026-11-28T10:30:00.000Z',
    createdAt: '2026-11-28T08:15:00.000Z',
  },
  {
    id: '90000000-0000-4000-8000-000000000002',
    campaignId: DEMO_CAMPAIGNS[2].id, // Tempat Wudhu Masjid Al-Ikhlas (collected 10.000.000)
    requestedById: DEMO_USERS[0].id,
    amount: 4500000,
    purpose:
      'Pencairan termin ke-2 untuk penyelesaian pemasangan keramik dinding area wudhu, saluran pembuangan akhir, dan pengujian tekanan 16 keran air Masjid Al-Ikhlas.',
    bankName: 'Bank Syariah Indonesia (BSI)',
    bankAccountNumber: '7189004412',
    bankAccountHolder: 'Yayasan Nazhir Amanah Nusantara',
    status: 'PENDING',
    transferProofUrl: null,
    reviewNote: null,
    reviewedById: null,
    reviewedAt: null,
    createdAt: '2026-12-10T09:00:00.000Z',
  },
  {
    id: '90000000-0000-4000-8000-000000000003',
    campaignId: DEMO_CAMPAIGNS[0].id, // Sumur Bor Desa Sukamaju (collected 10.225.000)
    requestedById: DEMO_USERS[0].id,
    amount: 3500000,
    purpose:
      'Pencairan termin ke-1 untuk survei geolistrik, uji titik akuifer, perizinan pengeboran, serta uang muka pembelian pipa casing PVC 4 inci dan mobilisasi rig bor Desa Sukamaju.',
    bankName: 'Bank Syariah Indonesia (BSI)',
    bankAccountNumber: '7189004412',
    bankAccountHolder: 'Yayasan Nazhir Amanah Nusantara',
    status: 'DISBURSED',
    transferProofUrl: `${DEMO_ASSET_BASE}/transfer-sumurbor-bsi.svg`,
    reviewNote:
      'Rencana pengadaan termin 1 telah diverifikasi dan dana Rp 3.500.000 telah ditransfer dari Rekening Penampung Wakafin ke rekening BSI resmi lembaga.',
    reviewedById: DEMO_USERS[8].id,
    reviewedAt: '2026-12-03T11:00:00.000Z',
    createdAt: '2026-12-03T08:30:00.000Z',
  },
  {
    id: '90000000-0000-4000-8000-000000000004',
    campaignId: DEMO_CAMPAIGNS[2].id, // Tempat Wudhu Masjid Al-Ikhlas (termin 1 = 5.500.000, klop dengan 2 nota belanja)
    requestedById: DEMO_USERS[0].id,
    amount: 5500000,
    purpose:
      'Pencairan termin ke-1 untuk pembelian 40 sak semen, keramik anti-slip, 16 keran kuningan, serta upah tukang tahap 1 renovasi tempat wudhu Masjid Al-Ikhlas.',
    bankName: 'Bank Syariah Indonesia (BSI)',
    bankAccountNumber: '7189004412',
    bankAccountHolder: 'Yayasan Nazhir Amanah Nusantara',
    status: 'DISBURSED',
    transferProofUrl: `${DEMO_ASSET_BASE}/transfer-alikhlas-bsi.svg`,
    reviewNote:
      'RAB renovasi tahap 1 telah diverifikasi dan dana Rp 5.500.000 telah ditransfer dari Rekening Penampung Wakafin ke rekening BSI resmi lembaga.',
    reviewedById: DEMO_USERS[8].id,
    reviewedAt: '2026-12-02T08:30:00.000Z',
    createdAt: '2026-12-01T19:00:00.000Z',
  },
  {
    id: '90000000-0000-4000-8000-000000000005',
    campaignId: DEMO_CAMPAIGNS[4].id, // Ambulans Cipayung DITUTUP (collected 6.000.000 -> pengalihan aset medis)
    requestedById: DEMO_USERS[0].id,
    amount: 6000000,
    purpose:
      'Pencairan penuh pengalihan aset sejenis sesuai musyawarah Nazhir: pengadaan 2 tandu lipat, 2 tabung oksigen portabel, dan kit P3K permanen untuk Pos Kesehatan Warga Cipayung.',
    bankName: 'Bank Syariah Indonesia (BSI)',
    bankAccountNumber: '7189004412',
    bankAccountHolder: 'Yayasan Nazhir Amanah Nusantara',
    status: 'DISBURSED',
    transferProofUrl: `${DEMO_ASSET_BASE}/transfer-cipayung-bsi.svg`,
    reviewNote:
      'Pengalihan aset medis sejenis sesuai catatan penutupan telah disetujui dan dana Rp 6.000.000 telah ditransfer penuh ke rekening BSI resmi lembaga.',
    reviewedById: DEMO_USERS[8].id,
    reviewedAt: '2026-12-03T09:15:00.000Z',
    createdAt: '2026-12-02T14:00:00.000Z',
  },
];
