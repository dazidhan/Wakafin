/**
 * Konfigurasi 15 slot foto untuk Hero Momen Kebaikan (Staggered Photo Arch — 11 Kolom).
 *
 * Cara mengganti dengan foto momen Anda sendiri nanti:
 * 1. Taruh file foto Anda di `frontend/public/images/moments/` (mis. `momen-1.jpg`).
 * 2. Ganti properti `imageUrl` di bawah menjadi `'/images/moments/momen-1.jpg'`
 *    (atau URL Supabase Storage milik Anda).
 * 3. Sesuaikan `label` dan `campaignSlug` agar klik ubin mengarah ke program wakaf yang tepat.
 */

const DEMO_ASSET_BASE =
  'https://wrkmcwwjekbycyehqyux.supabase.co/storage/v1/object/public/wakafin-assets/demo';

export const HERO_MOMENT_SLOTS = [
  // Kolom 1 (Kiri Paling Luar — 2 foto)
  {
    id: 'moment-1',
    column: 1,
    imageUrl: `${DEMO_ASSET_BASE}/banner-sumur-bor.jpg`,
    imagePosition: 'object-left',
    label: 'Air Bersih Desa Sukamaju',
    campaignSlug: 'wakaf-sumur-bor-desa-sukamaju',
  },
  {
    id: 'moment-2',
    column: 1,
    imageUrl: `${DEMO_ASSET_BASE}/banner-perpustakaan-madrasah.jpg`,
    imagePosition: 'object-right',
    label: 'Ruang Baca Santri',
    campaignSlug: 'wakaf-perpustakaan-madrasah-nurul-huda',
  },

  // Kolom 2 (Kiri Dalam — 2 foto)
  {
    id: 'moment-3',
    column: 2,
    imageUrl: `${DEMO_ASSET_BASE}/banner-musholla-alfalah.jpg`,
    imagePosition: 'object-center',
    label: 'Musholla Al-Falah',
    campaignSlug: 'wakaf-karpet-musholla-al-falah',
  },
  {
    id: 'moment-4',
    column: 2,
    imageUrl: `${DEMO_ASSET_BASE}/banner-wudhu-alikhlas.jpg`,
    imagePosition: 'object-left',
    label: 'Tempat Wudhu Al-Ikhlas',
    campaignSlug: 'wakaf-tempat-wudhu-masjid-al-ikhlas',
  },

  // Kolom 3 (Lengkungan Kiri Luar — 1 foto)
  {
    id: 'moment-5',
    column: 3,
    imageUrl: `${DEMO_ASSET_BASE}/banner-poskes-cipayung.jpg`,
    imagePosition: 'object-center',
    label: 'Pos Kesehatan Warga',
    campaignSlug: 'wakaf-ambulans-layanan-umat-cipayung',
  },

  // Kolom 4 (Lengkungan Kiri Dalam — 1 foto)
  {
    id: 'moment-6',
    column: 4,
    imageUrl: `${DEMO_ASSET_BASE}/banner-masjid-courtyard.jpg`,
    imagePosition: 'object-left',
    label: 'Pelataran Masjid Al-Ikhlas',
    campaignSlug: 'wakaf-tempat-wudhu-masjid-al-ikhlas',
  },

  // Kolom 5 (Puncak Kiri — 1 foto)
  {
    id: 'moment-7',
    column: 5,
    imageUrl: `${DEMO_ASSET_BASE}/banner-perpustakaan-madrasah.jpg`,
    imagePosition: 'object-left',
    label: 'Meja Belajar Madrasah',
    campaignSlug: 'wakaf-perpustakaan-madrasah-nurul-huda',
  },

  // Kolom 6 (Puncak Tengah — 1 foto)
  {
    id: 'moment-8',
    column: 6,
    imageUrl: `${DEMO_ASSET_BASE}/banner-sumur-bor.jpg`,
    imagePosition: 'object-center',
    label: 'Wakaf Sumur Bor',
    campaignSlug: 'wakaf-sumur-bor-desa-sukamaju',
  },

  // Kolom 7 (Puncak Kanan — 1 foto)
  {
    id: 'moment-9',
    column: 7,
    imageUrl: `${DEMO_ASSET_BASE}/banner-musholla-alfalah.jpg`,
    imagePosition: 'object-right',
    label: 'Karpet Sajadah Al-Falah',
    campaignSlug: 'wakaf-karpet-musholla-al-falah',
  },

  // Kolom 8 (Lengkungan Kanan Dalam — 1 foto)
  {
    id: 'moment-10',
    column: 8,
    imageUrl: `${DEMO_ASSET_BASE}/banner-wudhu-alikhlas.jpg`,
    imagePosition: 'object-right',
    label: 'Tempat Wudhu Ramah Lansia',
    campaignSlug: 'wakaf-tempat-wudhu-masjid-al-ikhlas',
  },

  // Kolom 9 (Lengkungan Kanan Luar — 1 foto)
  {
    id: 'moment-11',
    column: 9,
    imageUrl: `${DEMO_ASSET_BASE}/banner-perpustakaan-madrasah.jpg`,
    imagePosition: 'object-center',
    label: 'Madrasah Nurul Huda',
    campaignSlug: 'wakaf-perpustakaan-madrasah-nurul-huda',
  },

  // Kolom 10 (Kanan Dalam — 2 foto)
  {
    id: 'moment-12',
    column: 10,
    imageUrl: `${DEMO_ASSET_BASE}/banner-masjid-courtyard.jpg`,
    imagePosition: 'object-right',
    label: 'Masjid Al-Ikhlas yang Terawat',
    campaignSlug: 'wakaf-tempat-wudhu-masjid-al-ikhlas',
  },
  {
    id: 'moment-13',
    column: 10,
    imageUrl: `${DEMO_ASSET_BASE}/banner-musholla-alfalah.jpg`,
    imagePosition: 'object-left',
    label: 'Saf Shalat yang Nyaman',
    campaignSlug: 'wakaf-karpet-musholla-al-falah',
    featuredTilt: true,
  },

  // Kolom 11 (Kanan Paling Luar — 2 foto)
  {
    id: 'moment-14',
    column: 11,
    imageUrl: `${DEMO_ASSET_BASE}/banner-poskes-cipayung.jpg`,
    imagePosition: 'object-left',
    label: 'Layanan Medis Cipayung',
    campaignSlug: 'wakaf-ambulans-layanan-umat-cipayung',
  },
  {
    id: 'moment-15',
    column: 11,
    imageUrl: `${DEMO_ASSET_BASE}/banner-sumur-bor.jpg`,
    imagePosition: 'object-right',
    label: 'Sumur Air Desa Sukamaju',
    campaignSlug: 'wakaf-sumur-bor-desa-sukamaju',
  },
];
