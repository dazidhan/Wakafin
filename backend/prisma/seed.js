import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const nazhirPasswordHash = await bcrypt.hash('Nazhir123!', 10);
  const wakifPasswordHash = await bcrypt.hash('Wakif123!', 10);

  await prisma.user.upsert({
    where: { email: 'nazhir@wakafin.id' },
    update: {},
    create: {
      name: 'Nazhir Amanah Nusantara',
      email: 'nazhir@wakafin.id',
      passwordHash: nazhirPasswordHash,
      role: 'NAZHIR',
      province: 'DKI Jakarta',
      city: 'Jakarta Selatan',
    },
  });

  await prisma.user.upsert({
    where: { email: 'wakif1@wakafin.id' },
    update: {},
    create: {
      name: 'Ahmad Fauzi',
      email: 'wakif1@wakafin.id',
      passwordHash: wakifPasswordHash,
      role: 'WAKIF',
      province: 'Jawa Barat',
      city: 'Kota Bandung',
    },
  });

  await prisma.user.upsert({
    where: { email: 'wakif2@wakafin.id' },
    update: {},
    create: {
      name: 'Siti Rahmawati',
      email: 'wakif2@wakafin.id',
      passwordHash: wakifPasswordHash,
      role: 'WAKIF',
      province: 'Banten',
      city: 'Kota Tangerang Selatan',
    },
  });

  const campaigns = [
    {
      title: 'Wakaf Sumur Bor Air Bersih Desa Sukamaju',
      slug: 'wakaf-sumur-bor-desa-sukamaju',
      description:
        'Pengadaan sumur bor kedalaman 60 meter lengkap dengan pompa submersible dan tandon 5.000 liter untuk melayani 180 kepala keluarga di Desa Sukamaju.',
      bannerUrl: 'https://picsum.photos/seed/wakafin-sumur-bor/1200/750',
      targetAmount: BigInt(45000000),
      collectedAmount: BigInt(28500000),
      unitName: '1 Meter Pengeboran & Pipa',
      unitPrice: BigInt(150000),
      status: 'PENGGALANGAN',
      deadline: new Date('2026-12-31T23:59:59.000Z'),
      nazhirContact: 'nazhir.sukamaju@wakafin.id | WA 0812-3456-7890',
    },
    {
      title: 'Wakaf Renovasi Tempat Wudhu & Sanitasi Masjid Al-Ikhlas',
      slug: 'wakaf-tempat-wudhu-masjid-al-ikhlas',
      description:
        'Pembangunan ulang 16 keran wudhu ramah lansia dan saluran drainase permanen di Masjid Al-Ikhlas agar jamaah dapat beribadah dengan nyaman.',
      bannerUrl: 'https://picsum.photos/seed/wakafin-masjid-wudhu/1200/750',
      targetAmount: BigInt(25000000),
      collectedAmount: BigInt(25000000),
      unitName: '1 Sak Semen & Material Keramik',
      unitPrice: BigInt(50000),
      status: 'TERDANAI',
      deadline: new Date('2026-12-20T23:59:59.000Z'),
      nazhirContact: 'dkm.alikhlas@wakafin.id | WA 0813-9876-5432',
    },
    {
      title: 'Wakaf Perpustakaan & Meja Belajar Madrasah Nurul Huda',
      slug: 'wakaf-perpustakaan-madrasah-nurul-huda',
      description:
        'Pengadaan 20 set meja belajar kayu jati, 4 rak buku permanen, dan koleksi buku referensi Islam-sains untuk 120 santri Madrasah Nurul Huda.',
      bannerUrl: 'https://picsum.photos/seed/wakafin-madrasah-buku/1200/750',
      targetAmount: BigInt(30000000),
      collectedAmount: BigInt(30000000),
      unitName: '1 Paket Rak & Buku Referensi',
      unitPrice: BigInt(100000),
      status: 'AKTIF',
      deadline: new Date('2026-11-30T23:59:59.000Z'),
      nazhirContact: 'madrasah.nurulhuda@wakafin.id | WA 0815-1122-3344',
    },
  ];

  for (const campaign of campaigns) {
    await prisma.campaign.upsert({
      where: { slug: campaign.slug },
      update: {},
      create: campaign,
    });
  }

  console.log('Seed Wakafin berhasil dijalankan.');
}

main()
  .catch((err) => {
    console.error('Seed gagal:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
