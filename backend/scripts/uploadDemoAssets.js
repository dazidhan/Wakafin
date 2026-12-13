import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';

const ARTIFACT_DIR =
  process.env.DEMO_ASSETS_DIR ||
  'C:/Users/dhaff/.gemini/antigravity/brain/72a4c158-ad87-4e37-b7da-edc4fc7676f1';

const BASE_URL = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const BUCKET = process.env.SUPABASE_BUCKET || 'wakafin-assets';

if (!BASE_URL || !SERVICE_KEY) {
  console.error('SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY wajib diisi di backend/.env');
  process.exit(1);
}

const PHOTO_UPLOADS = [
  {
    source: 'wakafin_sumur_bor_desa_1796897302572.jpg',
    objectPath: 'demo/banner-sumur-bor.jpg',
    contentType: 'image/jpeg',
  },
  {
    source: 'indonesian_musholla_wakaf_1796705378856.jpg',
    objectPath: 'demo/banner-musholla-alfalah.jpg',
    contentType: 'image/jpeg',
  },
  {
    source: 'tempat_wudhu_masjid_wakaf_1796705489237.jpg',
    objectPath: 'demo/banner-wudhu-alikhlas.jpg',
    contentType: 'image/jpeg',
  },
  {
    source: 'wakafin_perpustakaan_madrasah_1796897311174.jpg',
    objectPath: 'demo/banner-perpustakaan-madrasah.jpg',
    contentType: 'image/jpeg',
  },
  {
    source: 'pos_kesehatan_wakaf_clinic_1796705462826.jpg',
    objectPath: 'demo/banner-poskes-cipayung.jpg',
    contentType: 'image/jpeg',
  },
  {
    source: 'wakafin_hero_mosque_courtyard_1796705536681.jpg',
    objectPath: 'demo/banner-masjid-courtyard.jpg',
    contentType: 'image/jpeg',
  },
];

const RECEIPTS = [
  {
    objectPath: 'demo/receipt-keramik-alikhlas.svg',
    invoiceNo: 'INV-TB-20261202-01',
    vendor: 'TB Berkah Material Bangunan',
    city: 'Kota Banjarmasin, Kalimantan Selatan',
    date: '02 Desember 2026',
    program: 'Wakaf Renovasi Tempat Wudhu & Sanitasi Masjid Al-Ikhlas',
    items: [
      { name: 'Semen Portland 50kg (40 sak)', qty: '40 sak', price: 'Rp 2.200.000' },
      { name: 'Keramik Anti-Slip 30x30 cm (12 dus)', qty: '12 dus', price: 'Rp 680.000' },
      { name: 'Keran Air Kuningan Heavy-Duty (16 unit)', qty: '16 unit', price: 'Rp 320.000' },
    ],
    total: 'Rp 3.200.000',
  },
  {
    objectPath: 'demo/receipt-tukang-alikhlas.svg',
    invoiceNo: 'KW-KONS-20261205-02',
    vendor: 'Tim Konstruksi & Sanitasi H. Ridwan',
    city: 'Kota Banjarmasin, Kalimantan Selatan',
    date: '05 Desember 2026',
    program: 'Wakaf Renovasi Tempat Wudhu & Sanitasi Masjid Al-Ikhlas',
    items: [
      { name: 'Upah Tukang & Pembantu Tahap 1 (5 hari)', qty: '1 paket', price: 'Rp 1.650.000' },
      { name: 'Pipa PVC 3 inch, elbow & lem saluran', qty: '1 set', price: 'Rp 650.000' },
    ],
    total: 'Rp 2.300.000',
  },
  {
    objectPath: 'demo/receipt-meja-nurulhuda.svg',
    invoiceNo: 'INV-JPR-20261129-03',
    vendor: 'Pengrajin Mebel Jati Amanah Jepara',
    city: 'Pengiriman ke Kab. Gowa, Sulawesi Selatan',
    date: '29 November 2026',
    program: 'Wakaf Perpustakaan & Meja Belajar Madrasah Nurul Huda',
    items: [
      { name: 'Meja Belajar Kayu Jati Finishing Natural', qty: '20 set', price: 'Rp 4.600.000' },
      { name: 'Ongkos Ekspedisi & Perakitan di Lokasi', qty: '1 paket', price: 'Rp 600.000' },
    ],
    total: 'Rp 5.200.000',
  },
  {
    objectPath: 'demo/receipt-rak-nurulhuda.svg',
    invoiceNo: 'INV-INT-20261201-04',
    vendor: 'Bengkel Kayu & Interior Cahaya Makassar',
    city: 'Kabupaten Gowa, Sulawesi Selatan',
    date: '01 Desember 2026',
    program: 'Wakaf Perpustakaan & Meja Belajar Madrasah Nurul Huda',
    items: [
      { name: 'Rak Buku Permanen 5 Tingkat Kayu Solid', qty: '4 unit', price: 'Rp 2.800.000' },
      { name: 'Lampu LED Ruang Baca & Instalasi Kabel', qty: '1 paket', price: 'Rp 600.000' },
    ],
    total: 'Rp 3.400.000',
  },
  {
    objectPath: 'demo/receipt-buku-nurulhuda.svg',
    invoiceNo: 'INV-LIT-20261203-05',
    vendor: 'Toko Buku & Penerbit Literasi Nusantara',
    city: 'Makassar — Gowa, Sulawesi Selatan',
    date: '03 Desember 2026',
    program: 'Wakaf Perpustakaan & Meja Belajar Madrasah Nurul Huda',
    items: [
      { name: 'Kitab Fikih, Siroh & Tafsir Dasar Santri', qty: '70 eks', price: 'Rp 1.350.000' },
      { name: 'Buku Sains, Matematika & Ensiklopedia', qty: '90 eks', price: 'Rp 1.450.000' },
    ],
    total: 'Rp 2.800.000',
  },
  {
    objectPath: 'demo/receipt-medis-cipayung.svg',
    invoiceNo: 'INV-MED-20261203-06',
    vendor: 'PT Medika Sejahtera Alat Kesehatan',
    city: 'Jakarta Timur, DKI Jakarta',
    date: '03 Desember 2026',
    program: 'Pengalihan Aset Medis — Pos Kesehatan Warga Cipayung',
    items: [
      { name: 'Tandu Lipat Aluminium Darurat Medis', qty: '2 unit', price: 'Rp 2.600.000' },
      { name: 'Tabung Oksigen Portabel + Regulator', qty: '2 set', price: 'Rp 2.500.000' },
      { name: 'Kotak P3K Permanen & Kelengkapan Medis', qty: '2 paket', price: 'Rp 900.000' },
    ],
    total: 'Rp 6.000.000',
  },
];

const LEGAL_DOCUMENTS = [
  {
    objectPath: 'demo/legal-bwi-amanah-nusantara.svg',
    badge: 'TANDA BUKTI PENDAFTARAN NAZHIR',
    issuer: 'BADAN WAKAF INDONESIA (CONTOH DEMO)',
    docNo: 'BWI-3.3.00412/2025',
    date: '14 November 2025',
    orgName: 'Nazhir Amanah Nusantara',
    orgType: 'Lembaga Wakaf Terdaftar',
    city: 'Jakarta Selatan, DKI Jakarta',
    address: 'Jl. Kemang Timur Raya No. 28, Pasar Minggu, Jakarta Selatan',
    leader: 'H. Rahmat Hidayat, Lc.',
    scope: 'Pengelolaan Wakaf Melalui Uang untuk Aset Air Bersih, Ibadah & Pendidikan',
  },
  {
    objectPath: 'demo/legal-dkm-alhidayah.svg',
    badge: 'SURAT KEPUTUSAN PENGURUS DKM',
    issuer: 'KANTOR URUSAN AGAMA KEC. PAKEM — SLEMAN (CONTOH DEMO)',
    docNo: 'SK-DKM/042/KUA-SLM/XI/2026',
    date: '20 November 2026',
    orgName: 'DKM Masjid Al-Hidayah Sleman',
    orgType: 'Dewan Kemakmuran Masjid (DKM)',
    city: 'Kabupaten Sleman, DI Yogyakarta',
    address: 'Dusun Kaliurang Selatan RT 04 RW 02, Pakem, Kabupaten Sleman',
    leader: 'Ridwan Pratama (Ketua DKM)',
    scope: 'Pengelolaan Kegiatan Ibadah, TPA 85 Santri & Fasilitas Wakaf Masjid',
  },
];

const TRANSFER_PROOFS = [
  {
    objectPath: 'demo/transfer-nurulhuda-bsi.svg',
    refNo: 'BSI-TRF-20261128-90412',
    date: '28 November 2026, 10:28 WIB',
    sourceAccount: 'Rekening Penampung Wakaf Wakafin (BSI Escrow)',
    destBank: 'Bank Syariah Indonesia (BSI)',
    destAccount: '7189004412',
    destHolder: 'Yayasan Nazhir Amanah Nusantara',
    program: 'Wakaf Perpustakaan & Meja Belajar Madrasah Nurul Huda',
    amount: 'Rp 11.400.000',
    note: 'Pencairan penuh tahap pengadaan 20 meja jati, 4 rak buku, dan 160 kitab/buku referensi',
  },
];

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildReceiptSvg(r) {
  const rowsSvg = r.items
    .map((item, idx) => {
      const y = 370 + idx * 54;
      return `
        <line x1="64" y1="${y + 24}" x2="736" y2="${y + 24}" stroke="#E7DFD1" stroke-width="1" />
        <text x="64" y="${y}" font-family="Segoe UI, Arial, sans-serif" font-size="17" fill="#1C1917" font-weight="600">${escapeXml(item.name)}</text>
        <text x="515" y="${y}" font-family="Consolas, monospace" font-size="16" fill="#57534E" text-anchor="middle">${escapeXml(item.qty)}</text>
        <text x="736" y="${y}" font-family="Consolas, monospace" font-size="17" fill="#1C1917" font-weight="700" text-anchor="end">${escapeXml(item.price)}</text>
      `;
    })
    .join('');

  const totalY = 395 + r.items.length * 54;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="800" height="820" viewBox="0 0 800 820">
  <rect width="800" height="820" fill="#F5EFE4" />
  <rect x="32" y="28" width="736" height="764" rx="16" fill="#FFFDF9" stroke="#E2D6C1" stroke-width="2" />
  <rect x="32" y="28" width="736" height="14" rx="7" fill="#9A6B16" />

  <text x="64" y="88" font-family="Segoe UI, Arial, sans-serif" font-size="13" font-weight="700" letter-spacing="2" fill="#9A6B16">BUKTI NOTA BELANJA ASET WAKAF</text>
  <text x="64" y="124" font-family="Segoe UI, Arial, sans-serif" font-size="26" font-weight="800" fill="#1C1917">${escapeXml(r.vendor)}</text>
  <text x="64" y="150" font-family="Segoe UI, Arial, sans-serif" font-size="15" fill="#57534E">${escapeXml(r.city)}</text>

  <rect x="520" y="72" width="216" height="74" rx="10" fill="#FAF4E6" stroke="#E3CCA0" stroke-width="1.5" />
  <text x="536" y="98" font-family="Consolas, monospace" font-size="12" fill="#78716C">NO. BUKTI</text>
  <text x="536" y="119" font-family="Consolas, monospace" font-size="14" font-weight="700" fill="#1C1917">${escapeXml(r.invoiceNo)}</text>
  <text x="536" y="138" font-family="Segoe UI, Arial, sans-serif" font-size="13" fill="#57534E">${escapeXml(r.date)}</text>

  <line x1="64" y1="184" x2="736" y2="184" stroke="#E7DFD1" stroke-width="1.5" />

  <rect x="64" y="204" width="672" height="76" rx="10" fill="#FAF7F0" stroke="#E7DFD1" stroke-width="1" />
  <text x="84" y="230" font-family="Segoe UI, Arial, sans-serif" font-size="12" font-weight="700" fill="#78716C">PERUNTUKAN PROGRAM WAKAF</text>
  <text x="84" y="258" font-family="Segoe UI, Arial, sans-serif" font-size="16" font-weight="700" fill="#1C1917">${escapeXml(r.program)}</text>

  <rect x="64" y="304" width="672" height="36" rx="6" fill="#F3ECE0" />
  <text x="76" y="327" font-family="Segoe UI, Arial, sans-serif" font-size="13" font-weight="700" fill="#57534E">URAIAN BARANG / JASA</text>
  <text x="515" y="327" font-family="Segoe UI, Arial, sans-serif" font-size="13" font-weight="700" fill="#57534E" text-anchor="middle">JUMLAH</text>
  <text x="724" y="327" font-family="Segoe UI, Arial, sans-serif" font-size="13" font-weight="700" fill="#57534E" text-anchor="end">SUBTOTAL</text>

  ${rowsSvg}

  <rect x="64" y="${totalY}" width="672" height="68" rx="10" fill="#FAF4E6" stroke="#9A6B16" stroke-width="1.5" />
  <text x="84" y="${totalY + 41}" font-family="Segoe UI, Arial, sans-serif" font-size="18" font-weight="800" fill="#1C1917">TOTAL PEMBAYARAN</text>
  <text x="716" y="${totalY + 42}" font-family="Consolas, monospace" font-size="24" font-weight="800" fill="#9A6B16" text-anchor="end">${escapeXml(r.total)}</text>

  <g transform="translate(84, ${totalY + 104})">
    <rect x="0" y="0" width="210" height="58" rx="8" fill="#ECFDF5" stroke="#059669" stroke-width="2" />
    <text x="105" y="26" font-family="Segoe UI, Arial, sans-serif" font-size="16" font-weight="800" fill="#047857" text-anchor="middle">LUNAS TERVERIFIKASI</text>
    <text x="105" y="45" font-family="Segoe UI, Arial, sans-serif" font-size="11" font-weight="600" fill="#065F46" text-anchor="middle">Buku Kas Transparansi Wakafin</text>
  </g>

  <text x="736" y="${totalY + 122}" font-family="Segoe UI, Arial, sans-serif" font-size="13" fill="#57534E" text-anchor="end">Diverifikasi oleh Pengelola Nazhir</text>
  <text x="736" y="${totalY + 148}" font-family="Segoe UI, Arial, sans-serif" font-size="16" font-weight="700" fill="#1C1917" text-anchor="end">Nazhir Amanah Nusantara</text>

  <text x="400" y="768" font-family="Segoe UI, Arial, sans-serif" font-size="12" fill="#78716C" text-anchor="middle">Dokumen bukti realisasi fisik dana Wakaf Melalui Uang — Arsip Publik Wakafin</text>
</svg>`;
}

function buildLegalDocSvg(doc) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="800" height="980" viewBox="0 0 800 980">
  <rect width="800" height="980" fill="#F3EFE6" />
  <rect x="34" y="30" width="732" height="920" rx="14" fill="#FFFDF9" stroke="#D9CCB4" stroke-width="2" />
  <rect x="34" y="30" width="732" height="16" rx="8" fill="#1C1917" />
  <rect x="34" y="46" width="732" height="6" fill="#9A6B16" />

  <text x="400" y="102" font-family="Segoe UI, Arial, sans-serif" font-size="13" font-weight="700" letter-spacing="2.5" fill="#9A6B16" text-anchor="middle">${escapeXml(doc.badge)}</text>
  <text x="400" y="138" font-family="Segoe UI, Arial, sans-serif" font-size="22" font-weight="800" fill="#1C1917" text-anchor="middle">${escapeXml(doc.issuer)}</text>
  <text x="400" y="168" font-family="Consolas, monospace" font-size="15" font-weight="700" fill="#57534E" text-anchor="middle">Nomor: ${escapeXml(doc.docNo)}</text>
  <line x1="72" y1="194" x2="728" y2="194" stroke="#E5DAC6" stroke-width="2" />

  <text x="72" y="236" font-family="Segoe UI, Arial, sans-serif" font-size="15" fill="#44403C">Dengan ini menerangkan bahwa lembaga pengelola aset umat berikut telah terdaftar secara sah</text>
  <text x="72" y="260" font-family="Segoe UI, Arial, sans-serif" font-size="15" fill="#44403C">untuk menjalankan kegiatan pengelolaan fasilitas ibadah dan program wakaf masyarakat:</text>

  <rect x="72" y="290" width="656" height="330" rx="12" fill="#FAF7F0" stroke="#E5DAC6" stroke-width="1.5" />

  <text x="98" y="330" font-family="Segoe UI, Arial, sans-serif" font-size="12" font-weight="700" fill="#78716C">NAMA LEMBAGA / DKM</text>
  <text x="98" y="356" font-family="Segoe UI, Arial, sans-serif" font-size="20" font-weight="800" fill="#1C1917">${escapeXml(doc.orgName)}</text>

  <text x="98" y="398" font-family="Segoe UI, Arial, sans-serif" font-size="12" font-weight="700" fill="#78716C">KATEGORI LEMBAGA</text>
  <text x="98" y="422" font-family="Segoe UI, Arial, sans-serif" font-size="16" font-weight="600" fill="#1C1917">${escapeXml(doc.orgType)}</text>

  <text x="420" y="398" font-family="Segoe UI, Arial, sans-serif" font-size="12" font-weight="700" fill="#78716C">WILAYAH OPERASIONAL</text>
  <text x="420" y="422" font-family="Segoe UI, Arial, sans-serif" font-size="16" font-weight="600" fill="#1C1917">${escapeXml(doc.city)}</text>

  <text x="98" y="466" font-family="Segoe UI, Arial, sans-serif" font-size="12" font-weight="700" fill="#78716C">ALAMAT SEKRETARIAT</text>
  <text x="98" y="490" font-family="Segoe UI, Arial, sans-serif" font-size="15" fill="#1C1917">${escapeXml(doc.address)}</text>

  <text x="98" y="534" font-family="Segoe UI, Arial, sans-serif" font-size="12" font-weight="700" fill="#78716C">PENANGGUNG JAWAB PENGURUS</text>
  <text x="98" y="558" font-family="Segoe UI, Arial, sans-serif" font-size="15" font-weight="700" fill="#1C1917">${escapeXml(doc.leader)}</text>

  <text x="98" y="598" font-family="Segoe UI, Arial, sans-serif" font-size="12" font-weight="700" fill="#78716C">RUANG LINGKUP AMANAH</text>
  <text x="98" y="612" font-family="Segoe UI, Arial, sans-serif" font-size="13" fill="#44403C">${escapeXml(doc.scope)}</text>

  <rect x="72" y="652" width="656" height="82" rx="10" fill="#FAF4E6" stroke="#DFC798" stroke-width="1.5" />
  <text x="98" y="684" font-family="Segoe UI, Arial, sans-serif" font-size="13" font-weight="700" fill="#9A6B16">CATATAN VERIFIKASI TATA KELOLA WAKAFIN</text>
  <text x="98" y="710" font-family="Segoe UI, Arial, sans-serif" font-size="13" fill="#57534E">Dokumen legalitas kelembagaan (tanpa NIK/KTP pribadi) untuk proses persetujuan Nazhir oleh Super Admin</text>

  <g transform="translate(92, 774)">
    <rect x="0" y="0" width="230" height="66" rx="10" fill="#ECFDF5" stroke="#059669" stroke-width="2" />
    <text x="115" y="29" font-family="Segoe UI, Arial, sans-serif" font-size="15" font-weight="800" fill="#047857" text-anchor="middle">DOKUMEN LEGALITAS</text>
    <text x="115" y="50" font-family="Segoe UI, Arial, sans-serif" font-size="11" font-weight="600" fill="#065F46" text-anchor="middle">Arsip Verifikasi Nazhir Wakafin</text>
  </g>

  <text x="720" y="794" font-family="Segoe UI, Arial, sans-serif" font-size="13" fill="#57534E" text-anchor="end">Diterbitkan pada ${escapeXml(doc.date)}</text>
  <text x="720" y="824" font-family="Segoe UI, Arial, sans-serif" font-size="15" font-weight="700" fill="#1C1917" text-anchor="end">Pejabat Pengesah Lembaga</text>
  <text x="720" y="846" font-family="Consolas, monospace" font-size="12" fill="#78716C" text-anchor="end">ID Dokumen: ${escapeXml(doc.docNo)}</text>

  <text x="400" y="918" font-family="Segoe UI, Arial, sans-serif" font-size="12" fill="#78716C" text-anchor="middle">Contoh dokumen legalitas lembaga untuk demonstrasi alur verifikasi Nazhir Wakafin</text>
</svg>`;
}

function buildTransferProofSvg(t) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="800" height="860" viewBox="0 0 800 860">
  <rect width="800" height="860" fill="#F3EFE6" />
  <rect x="36" y="32" width="728" height="796" rx="16" fill="#FFFDF9" stroke="#D9CCB4" stroke-width="2" />
  <rect x="36" y="32" width="728" height="14" rx="7" fill="#0F766E" />

  <text x="72" y="92" font-family="Segoe UI, Arial, sans-serif" font-size="13" font-weight="700" letter-spacing="2" fill="#0F766E">BUKTI TRANSFER PENCAIRAN DANA ESCROW WAKAF</text>
  <text x="72" y="130" font-family="Segoe UI, Arial, sans-serif" font-size="24" font-weight="800" fill="#1C1917">Bank Syariah Indonesia (Contoh Demo)</text>
  <text x="72" y="156" font-family="Consolas, monospace" font-size="14" fill="#57534E">No. Referensi: ${escapeXml(t.refNo)} · ${escapeXml(t.date)}</text>

  <rect x="72" y="186" width="656" height="92" rx="12" fill="#ECFDF5" stroke="#10B981" stroke-width="1.5" />
  <text x="96" y="218" font-family="Segoe UI, Arial, sans-serif" font-size="12" font-weight="700" fill="#047857">NOMINAL PENCAIRAN BERHASIL DITRANSFER</text>
  <text x="96" y="258" font-family="Consolas, monospace" font-size="30" font-weight="800" fill="#065F46">${escapeXml(t.amount)}</text>

  <rect x="72" y="302" width="656" height="360" rx="12" fill="#FAF7F0" stroke="#E5DAC6" stroke-width="1.5" />

  <text x="98" y="340" font-family="Segoe UI, Arial, sans-serif" font-size="12" font-weight="700" fill="#78716C">SUMBER DANA</text>
  <text x="98" y="364" font-family="Segoe UI, Arial, sans-serif" font-size="16" font-weight="700" fill="#1C1917">${escapeXml(t.sourceAccount)}</text>

  <line x1="98" y1="386" x2="702" y2="386" stroke="#E5DAC6" stroke-width="1" />

  <text x="98" y="416" font-family="Segoe UI, Arial, sans-serif" font-size="12" font-weight="700" fill="#78716C">REKENING LEMBAGA TUJUAN</text>
  <text x="98" y="442" font-family="Segoe UI, Arial, sans-serif" font-size="18" font-weight="800" fill="#1C1917">${escapeXml(t.destHolder)}</text>
  <text x="98" y="468" font-family="Consolas, monospace" font-size="15" font-weight="700" fill="#9A6B16">${escapeXml(t.destBank)} — ${escapeXml(t.destAccount)}</text>

  <line x1="98" y1="490" x2="702" y2="490" stroke="#E5DAC6" stroke-width="1" />

  <text x="98" y="520" font-family="Segoe UI, Arial, sans-serif" font-size="12" font-weight="700" fill="#78716C">PROGRAM WAKAF TERKAIT</text>
  <text x="98" y="544" font-family="Segoe UI, Arial, sans-serif" font-size="15" font-weight="700" fill="#1C1917">${escapeXml(t.program)}</text>

  <text x="98" y="588" font-family="Segoe UI, Arial, sans-serif" font-size="12" font-weight="700" fill="#78716C">PERUNTUKAN PENCAIRAN</text>
  <text x="98" y="612" font-family="Segoe UI, Arial, sans-serif" font-size="13" fill="#44403C">${escapeXml(t.note)}</text>

  <g transform="translate(88, 696)">
    <rect x="0" y="0" width="232" height="58" rx="8" fill="#FAF4E6" stroke="#9A6B16" stroke-width="2" />
    <text x="116" y="27" font-family="Segoe UI, Arial, sans-serif" font-size="15" font-weight="800" fill="#9A6B16" text-anchor="middle">DICAIRKAN KE NAZHIR</text>
    <text x="116" y="46" font-family="Segoe UI, Arial, sans-serif" font-size="11" font-weight="600" fill="#57534E" text-anchor="middle">Diverifikasi Super Admin Wakafin</text>
  </g>

  <text x="720" y="720" font-family="Segoe UI, Arial, sans-serif" font-size="13" fill="#57534E" text-anchor="end">Dicatat otomatis pada Log Audit</text>
  <text x="720" y="744" font-family="Segoe UI, Arial, sans-serif" font-size="15" font-weight="700" fill="#1C1917" text-anchor="end">Super Admin Wakafin</text>

  <text x="400" y="802" font-family="Segoe UI, Arial, sans-serif" font-size="12" fill="#78716C" text-anchor="middle">Contoh bukti transfer pencairan Escrow Wakafin ke rekening resmi lembaga Nazhir</text>
</svg>`;
}

async function uploadBuffer({ objectPath, buffer, contentType }) {
  const uploadUrl = `${BASE_URL}/storage/v1/object/${BUCKET}/${objectPath}`;
  const res = await fetch(uploadUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${SERVICE_KEY}`,
      apikey: SERVICE_KEY,
      'Content-Type': contentType,
      'x-upsert': 'true',
    },
    body: buffer,
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gagal unggah ${objectPath}: HTTP ${res.status} — ${errText}`);
  }

  return `${BASE_URL}/storage/v1/object/public/${BUCKET}/${objectPath}`;
}

async function main() {
  const uploaded = {};

  for (const item of PHOTO_UPLOADS) {
    const filePath = path.join(ARTIFACT_DIR, item.source);
    const buffer = await fs.readFile(filePath);
    const publicUrl = await uploadBuffer({
      objectPath: item.objectPath,
      buffer,
      contentType: item.contentType,
    });
    uploaded[item.objectPath] = publicUrl;
    console.log(`✓ Foto diunggah: ${item.objectPath}`);
  }

  for (const receipt of RECEIPTS) {
    const svg = buildReceiptSvg(receipt);
    const publicUrl = await uploadBuffer({
      objectPath: receipt.objectPath,
      buffer: Buffer.from(svg, 'utf8'),
      contentType: 'image/svg+xml',
    });
    uploaded[receipt.objectPath] = publicUrl;
    console.log(`✓ Kuitansi diunggah: ${receipt.objectPath}`);
  }

  for (const doc of LEGAL_DOCUMENTS) {
    const svg = buildLegalDocSvg(doc);
    const publicUrl = await uploadBuffer({
      objectPath: doc.objectPath,
      buffer: Buffer.from(svg, 'utf8'),
      contentType: 'image/svg+xml',
    });
    uploaded[doc.objectPath] = publicUrl;
    console.log(`✓ Dokumen legalitas diunggah: ${doc.objectPath}`);
  }

  for (const trf of TRANSFER_PROOFS) {
    const svg = buildTransferProofSvg(trf);
    const publicUrl = await uploadBuffer({
      objectPath: trf.objectPath,
      buffer: Buffer.from(svg, 'utf8'),
      contentType: 'image/svg+xml',
    });
    uploaded[trf.objectPath] = publicUrl;
    console.log(`✓ Bukti transfer pencairan diunggah: ${trf.objectPath}`);
  }

  // Verifikasi publik (HEAD request tanpa auth) pada 1 foto, 1 kuitansi, 2 legalitas & 1 bukti transfer
  const sampleChecks = [
    uploaded['demo/banner-sumur-bor.jpg'],
    uploaded['demo/receipt-keramik-alikhlas.svg'],
    uploaded['demo/legal-bwi-amanah-nusantara.svg'],
    uploaded['demo/legal-dkm-alhidayah.svg'],
    uploaded['demo/transfer-nurulhuda-bsi.svg'],
  ];
  for (const url of sampleChecks) {
    const check = await fetch(url, { method: 'HEAD' });
    console.log(`✓ Verifikasi publik (${check.status}): ${url}`);
    if (!check.ok) {
      throw new Error(`URL publik gagal diakses: ${url}`);
    }
  }

  console.log(`\nTotal ${Object.keys(uploaded).length} aset kontekstual siap di Supabase Storage!`);

  if (
    process.argv.includes('--sync-db') ||
    process.argv.includes('--sync-governance') ||
    process.argv.includes('--sync-escrow')
  ) {
    const { PrismaClient } = await import('@prisma/client');
    const {
      DEMO_CAMPAIGNS,
      DEMO_DONATIONS,
      DEMO_EXPENSES,
      DEMO_MILESTONES,
      DEMO_NAZHIR_APPLICATIONS,
      DEMO_DISBURSEMENTS,
    } = await import('../prisma/seedData.js');
    const prisma = new PrismaClient();
    try {
      if (process.argv.includes('--sync-db')) {
        for (const c of DEMO_CAMPAIGNS) {
          await prisma.campaign.updateMany({ where: { id: c.id }, data: { bannerUrl: c.bannerUrl } });
        }
        for (const e of DEMO_EXPENSES) {
          await prisma.ledgerEntry.updateMany({
            where: { id: e.id },
            data: { receiptUrl: e.receiptUrl },
          });
        }
        for (const m of DEMO_MILESTONES) {
          await prisma.assetMilestone.updateMany({
            where: { id: m.id },
            data: { photoUrl: m.photoUrl },
          });
        }
        for (const d of DEMO_DONATIONS.filter((x) => x.prayerNote)) {
          await prisma.$executeRawUnsafe(
            'UPDATE donations SET prayer_note = $1 WHERE id = $2::uuid AND prayer_note IS NULL',
            d.prayerNote,
            d.id
          );
        }
      }

      if (process.argv.includes('--sync-governance')) {
        // 1. Insert / sync all demo campaigns including #6 (MENUNGGU_PERSETUJUAN) and governance ownership columns
        for (const c of DEMO_CAMPAIGNS) {
          await prisma.$executeRawUnsafe(
            `INSERT INTO campaigns (
              id, title, slug, description, banner_url, target_amount, collected_amount,
              unit_name, unit_price, status, deadline, closure_note, nazhir_contact,
              location_name, latitude, longitude, created_by_id, review_note, reviewed_by_id, reviewed_at, created_at
            ) VALUES (
              $1::uuid, $2, $3, $4, $5, $6::bigint, $7::bigint,
              $8, $9::bigint, $10::"CampaignStatus", $11::timestamptz, $12, $13,
              $14, $15::double precision, $16::double precision, $17::uuid, $18, $19::uuid, $20::timestamptz, $21::timestamptz
            )
            ON CONFLICT (id) DO UPDATE SET
              created_by_id = COALESCE(campaigns.created_by_id, EXCLUDED.created_by_id),
              reviewed_by_id = COALESCE(campaigns.reviewed_by_id, EXCLUDED.reviewed_by_id),
              reviewed_at = COALESCE(campaigns.reviewed_at, EXCLUDED.reviewed_at)`,
            c.id,
            c.title,
            c.slug,
            c.description,
            c.bannerUrl,
            String(c.targetAmount),
            String(c.collectedAmount),
            c.unitName,
            String(c.unitPrice),
            c.status,
            c.deadline,
            c.closureNote ?? null,
            c.nazhirContact ?? null,
            c.locationName ?? null,
            c.latitude ?? null,
            c.longitude ?? null,
            c.createdById ?? null,
            c.reviewNote ?? null,
            c.reviewedById ?? null,
            c.reviewedAt ?? null,
            c.createdAt
          );
        }

        // 2. Insert / sync demo nazhir applications (1 APPROVED + 1 PENDING)
        for (const app of DEMO_NAZHIR_APPLICATIONS) {
          await prisma.$executeRawUnsafe(
            `INSERT INTO nazhir_applications (
              id, user_id, organization_name, organization_type, legal_number,
              province, city, address, phone, profile_summary, legal_document_url,
              integrity_accepted, status, review_note, reviewed_by_id, reviewed_at,
              created_at, updated_at
            ) VALUES (
              $1::uuid, $2::uuid, $3, $4::"NazhirOrgType", $5,
              $6, $7, $8, $9, $10, $11,
              $12::boolean, $13::"ApplicationStatus", $14, $15::uuid, $16::timestamptz,
              $17::timestamptz, NOW()
            )
            ON CONFLICT (id) DO UPDATE SET
              legal_document_url = EXCLUDED.legal_document_url,
              updated_at = NOW()`,
            app.id,
            app.userId,
            app.organizationName,
            app.organizationType,
            app.legalNumber,
            app.province,
            app.city,
            app.address,
            app.phone,
            app.profileSummary,
            app.legalDocumentUrl,
            app.integrityAccepted,
            app.status,
            app.reviewNote ?? null,
            app.reviewedById ?? null,
            app.reviewedAt ?? null,
            app.createdAt
          );
        }

        const govCheck = await prisma.$queryRawUnsafe(
          `SELECT
            (SELECT count(*)::int FROM campaigns) AS total_campaigns,
            (SELECT count(*)::int FROM campaigns WHERE status = 'MENUNGGU_PERSETUJUAN') AS pending_campaigns,
            (SELECT count(*)::int FROM campaigns WHERE created_by_id IS NOT NULL) AS owned_campaigns,
            (SELECT count(*)::int FROM nazhir_applications) AS total_nazhir_apps,
            (SELECT count(*)::int FROM nazhir_applications WHERE status = 'PENDING') AS pending_nazhir_apps,
            (SELECT count(*)::int FROM nazhir_applications WHERE status = 'APPROVED') AS approved_nazhir_apps`
        );
        console.log('✓ Sinkronisasi tata kelola Nazhir live selesai:', JSON.stringify(govCheck[0]));
      }

      if (process.argv.includes('--sync-escrow')) {
        for (const c of DEMO_CAMPAIGNS.filter((x) => Array.isArray(x.unitPackages))) {
          await prisma.$executeRawUnsafe(
            'UPDATE campaigns SET unit_packages = $1::jsonb WHERE id = $2::uuid',
            JSON.stringify(c.unitPackages),
            c.id
          );
        }

        for (const app of DEMO_NAZHIR_APPLICATIONS) {
          await prisma.$executeRawUnsafe(
            `UPDATE nazhir_applications
             SET bank_name = COALESCE(bank_name, $1),
                 bank_account_number = COALESCE(bank_account_number, $2),
                 bank_account_holder = COALESCE(bank_account_holder, $3)
             WHERE id = $4::uuid`,
            app.bankName ?? null,
            app.bankAccountNumber ?? null,
            app.bankAccountHolder ?? null,
            app.id
          );
        }

        for (const d of DEMO_DISBURSEMENTS) {
          await prisma.$executeRawUnsafe(
            `INSERT INTO disbursement_requests (
              id, campaign_id, requested_by_id, amount, purpose,
              bank_name, bank_account_number, bank_account_holder,
              status, transfer_proof_url, review_note, reviewed_by_id, reviewed_at,
              created_at, updated_at
            ) VALUES (
              $1::uuid, $2::uuid, $3::uuid, $4::bigint, $5,
              $6, $7, $8,
              $9::"DisbursementStatus", $10, $11, $12::uuid, $13::timestamptz,
              $14::timestamptz, NOW()
            )
            ON CONFLICT (id) DO UPDATE SET
              transfer_proof_url = COALESCE(disbursement_requests.transfer_proof_url, EXCLUDED.transfer_proof_url),
              updated_at = NOW()`,
            d.id,
            d.campaignId,
            d.requestedById,
            String(d.amount),
            d.purpose,
            d.bankName,
            d.bankAccountNumber,
            d.bankAccountHolder,
            d.status,
            d.transferProofUrl ?? null,
            d.reviewNote ?? null,
            d.reviewedById ?? null,
            d.reviewedAt ?? null,
            d.createdAt
          );
        }

        const escrowCheck = await prisma.$queryRawUnsafe(
          `SELECT
            (SELECT count(*)::int FROM campaigns WHERE unit_packages IS NOT NULL) AS multipkg_campaigns,
            (SELECT count(*)::int FROM nazhir_applications WHERE bank_account_number IS NOT NULL) AS apps_with_bank,
            (SELECT count(*)::int FROM disbursement_requests) AS total_disbursements,
            (SELECT count(*)::int FROM disbursement_requests WHERE status = 'PENDING') AS pending_disbursements,
            (SELECT count(*)::int FROM disbursement_requests WHERE status = 'DISBURSED') AS disbursed_count`
        );
        console.log('✓ Sinkronisasi Multi-Paket & Escrow live selesai:', JSON.stringify(escrowCheck[0]));
      }

      if (process.argv.includes('--sync-db')) {
        const check = await prisma.$queryRawUnsafe(
          `SELECT
            (SELECT count(*)::int FROM campaigns WHERE banner_url LIKE $1) AS c_picsum,
            (SELECT count(*)::int FROM ledger_entries WHERE receipt_url LIKE $1) AS l_picsum,
            (SELECT count(*)::int FROM asset_milestones WHERE photo_url LIKE $1) AS m_picsum,
            (SELECT count(*)::int FROM donations WHERE prayer_note IS NOT NULL) AS prayers_count`,
          '%picsum.photos%'
        );
        console.log('✓ Sinkronisasi DB live selesai:', JSON.stringify(check[0]));
      }
    } finally {
      await prisma.$disconnect();
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
