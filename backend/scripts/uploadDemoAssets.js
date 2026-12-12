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

  // Verifikasi publik (HEAD request tanpa auth) pada 1 foto & 1 kuitansi
  const sampleChecks = [
    uploaded['demo/banner-sumur-bor.jpg'],
    uploaded['demo/receipt-keramik-alikhlas.svg'],
  ];
  for (const url of sampleChecks) {
    const check = await fetch(url, { method: 'HEAD' });
    console.log(`✓ Verifikasi publik (${check.status}): ${url}`);
    if (!check.ok) {
      throw new Error(`URL publik gagal diakses: ${url}`);
    }
  }

  console.log(`\nTotal ${Object.keys(uploaded).length} aset kontekstual siap di Supabase Storage!`);

  if (process.argv.includes('--sync-db')) {
    const { PrismaClient } = await import('@prisma/client');
    const {
      DEMO_CAMPAIGNS,
      DEMO_DONATIONS,
      DEMO_EXPENSES,
      DEMO_MILESTONES,
    } = await import('../prisma/seedData.js');
    const prisma = new PrismaClient();
    try {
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
      const check = await prisma.$queryRawUnsafe(
        `SELECT
          (SELECT count(*)::int FROM campaigns WHERE banner_url LIKE $1) AS c_picsum,
          (SELECT count(*)::int FROM ledger_entries WHERE receipt_url LIKE $1) AS l_picsum,
          (SELECT count(*)::int FROM asset_milestones WHERE photo_url LIKE $1) AS m_picsum,
          (SELECT count(*)::int FROM donations WHERE prayer_note IS NOT NULL) AS prayers_count`,
        '%picsum.photos%'
      );
      console.log('✓ Sinkronisasi DB live selesai:', JSON.stringify(check[0]));
    } finally {
      await prisma.$disconnect();
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
