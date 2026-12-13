import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import {
  DEMO_USERS,
  DEMO_CAMPAIGNS,
  DEMO_DONATIONS,
  DEMO_EXPENSES,
  DEMO_MILESTONES,
  DEMO_AUDIT_LOGS,
  DEMO_NAZHIR_APPLICATIONS,
  DEMO_DISBURSEMENTS,
} from './seedData.js';
import { formatWakafLedgerDescription } from '../src/utils/wakafFormat.js';

const prisma = new PrismaClient();

async function main() {
  const [nazhirHash, wakifHash, superAdminHash] = await Promise.all([
    bcrypt.hash('Nazhir123!', 10),
    bcrypt.hash('Wakif123!', 10),
    bcrypt.hash('SuperAdmin123!', 10),
  ]);

  const userById = new Map(DEMO_USERS.map((u) => [u.id, u]));
  const campaignById = new Map(DEMO_CAMPAIGNS.map((c) => [c.id, c]));

  // 1. Users (1 bulk INSERT ... ON CONFLICT DO NOTHING)
  await prisma.user.createMany({
    skipDuplicates: true,
    data: DEMO_USERS.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      passwordHash:
        u.role === 'SUPER_ADMIN'
          ? superAdminHash
          : u.role === 'NAZHIR'
            ? nazhirHash
            : wakifHash,
      role: u.role,
      isActive: true,
      province: u.province,
      city: u.city,
    })),
  });

  // 2. Campaigns (1 bulk INSERT ... ON CONFLICT DO NOTHING)
  await prisma.campaign.createMany({
    skipDuplicates: true,
    data: DEMO_CAMPAIGNS.map((c) => ({
      id: c.id,
      title: c.title,
      slug: c.slug,
      description: c.description,
      bannerUrl: c.bannerUrl,
      targetAmount: BigInt(c.targetAmount),
      collectedAmount: BigInt(c.collectedAmount),
      unitName: c.unitName,
      unitPrice: BigInt(c.unitPrice),
      unitPackages: c.unitPackages ?? undefined,
      status: c.status,
      deadline: new Date(c.deadline),
      closureNote: c.closureNote,
      nazhirContact: c.nazhirContact,
      locationName: c.locationName ?? null,
      latitude: c.latitude ?? null,
      longitude: c.longitude ?? null,
      createdById: c.createdById ?? null,
      reviewNote: c.reviewNote ?? null,
      reviewedById: c.reviewedById ?? null,
      reviewedAt: c.reviewedAt ? new Date(c.reviewedAt) : null,
      createdAt: new Date(c.createdAt),
    })),
  });

  // 3. Donations (1 bulk INSERT ... ON CONFLICT DO NOTHING)
  await prisma.donation.createMany({
    skipDuplicates: true,
    data: DEMO_DONATIONS.map((d) => ({
      id: d.id,
      orderId: d.orderId,
      userId: d.userId,
      campaignId: d.campaignId,
      packageQty: d.packageQty,
      amount: BigInt(d.amount),
      isAnonymous: d.isAnonymous,
      ikrarAccepted: d.ikrarAccepted,
      prayerNote: d.prayerNote ?? null,
      paymentStatus: d.paymentStatus,
      snapToken: d.paymentStatus === 'PENDING' ? `demo-snap-${d.orderId}` : null,
      paidAt: d.paidAt ? new Date(d.paidAt) : null,
      createdAt: new Date(d.createdAt),
    })),
  });

  // Sync demo prayer_note onto existing seeded donations when re-running seed
  for (const d of DEMO_DONATIONS.filter((item) => item.prayerNote)) {
    await prisma.donation.updateMany({
      where: { id: d.id, prayerNote: null },
      data: { prayerNote: d.prayerNote },
    });
  }

  const settledDonations = DEMO_DONATIONS.filter((d) => d.paymentStatus === 'SETTLEMENT');

  // 4. Certificates (1 bulk INSERT ... ON CONFLICT DO NOTHING)
  await prisma.certificate.createMany({
    skipDuplicates: true,
    data: settledDonations.map((d) => {
      const user = userById.get(d.userId);
      return {
        donationId: d.id,
        certificateCode: d.certificateCode,
        wakifName: user.name,
        amount: BigInt(d.amount),
        packageQty: d.packageQty,
        issuedAt: new Date(d.paidAt),
      };
    }),
  });

  // 5. Ledger Entries — 15 MASUK + 6 KELUAR (1 bulk INSERT ... ON CONFLICT DO NOTHING)
  await prisma.ledgerEntry.createMany({
    skipDuplicates: true,
    data: [
      ...settledDonations.map((d) => {
        const user = userById.get(d.userId);
        const campaign = campaignById.get(d.campaignId);
        const publicLabel = d.isAnonymous ? 'Hamba Allah' : user.name;
        return {
          campaignId: d.campaignId,
          donationId: d.id,
          type: 'MASUK',
          amount: BigInt(d.amount),
          description: formatWakafLedgerDescription({
            publicWakifLabel: publicLabel,
            packageQty: d.packageQty,
            amount: d.amount,
            unitName: campaign.unitName,
          }),
          receiptUrl: null,
          createdAt: new Date(d.paidAt),
        };
      }),
      ...DEMO_EXPENSES.map((exp) => ({
        id: exp.id,
        campaignId: exp.campaignId,
        donationId: null,
        type: 'KELUAR',
        amount: BigInt(exp.amount),
        description: exp.description,
        receiptUrl: exp.receiptUrl,
        createdAt: new Date(exp.createdAt),
      })),
    ],
  });

  // 6. Asset Milestones (1 bulk INSERT ... ON CONFLICT DO NOTHING)
  await prisma.assetMilestone.createMany({
    skipDuplicates: true,
    data: DEMO_MILESTONES.map((ms) => ({
      id: ms.id,
      campaignId: ms.campaignId,
      phase: ms.phase,
      title: ms.title,
      description: ms.description,
      photoUrl: ms.photoUrl,
      createdAt: new Date(ms.createdAt),
    })),
  });

  // 7. Re-sync collectedAmount & geo coordinates for each demo campaign
  //    (ensures incremental seeds like micro-wakaf & Peta Project stay 100% consistent)
  const settledAgg = await prisma.donation.groupBy({
    by: ['campaignId'],
    where: {
      campaignId: { in: DEMO_CAMPAIGNS.map((c) => c.id) },
      paymentStatus: 'SETTLEMENT',
    },
    _sum: { amount: true },
  });
  const settledByCampaign = new Map(
    settledAgg.map((row) => [row.campaignId, row._sum.amount ?? BigInt(0)])
  );
  for (const c of DEMO_CAMPAIGNS) {
    await prisma.campaign.update({
      where: { id: c.id },
      data: {
        bannerUrl: c.bannerUrl,
        unitPackages: c.unitPackages ?? undefined,
        collectedAmount: settledByCampaign.get(c.id) ?? BigInt(c.collectedAmount),
        locationName: c.locationName ?? null,
        latitude: c.latitude ?? null,
        longitude: c.longitude ?? null,
        createdById: c.createdById ?? null,
        reviewedById: c.reviewedById ?? null,
        reviewedAt: c.reviewedAt ? new Date(c.reviewedAt) : null,
      },
    });
  }

  // Sync contextual receiptUrl & milestone photoUrl on existing demo rows
  for (const exp of DEMO_EXPENSES) {
    await prisma.ledgerEntry.updateMany({
      where: { id: exp.id },
      data: { receiptUrl: exp.receiptUrl },
    });
  }
  for (const ms of DEMO_MILESTONES) {
    await prisma.assetMilestone.updateMany({
      where: { id: ms.id },
      data: { photoUrl: ms.photoUrl },
    });
  }

  // 8. Audit Logs (1 bulk INSERT ... ON CONFLICT DO NOTHING)
  await prisma.auditLog.createMany({
    skipDuplicates: true,
    data: DEMO_AUDIT_LOGS.map((log) => ({
      id: log.id,
      actorId: log.actorId,
      actorRole: log.actorRole,
      action: log.action,
      targetType: log.targetType,
      targetId: log.targetId,
      summary: log.summary,
      createdAt: new Date(log.createdAt),
    })),
  });

  // 9. Nazhir Applications (1 APPROVED default Nazhir + 1 PENDING demo queue)
  await prisma.nazhirApplication.createMany({
    skipDuplicates: true,
    data: DEMO_NAZHIR_APPLICATIONS.map((app) => ({
      id: app.id,
      userId: app.userId,
      organizationName: app.organizationName,
      organizationType: app.organizationType,
      legalNumber: app.legalNumber,
      province: app.province,
      city: app.city,
      address: app.address,
      phone: app.phone,
      profileSummary: app.profileSummary,
      legalDocumentUrl: app.legalDocumentUrl,
      bankName: app.bankName ?? null,
      bankAccountNumber: app.bankAccountNumber ?? null,
      bankAccountHolder: app.bankAccountHolder ?? null,
      integrityAccepted: app.integrityAccepted,
      status: app.status,
      reviewNote: app.reviewNote ?? null,
      reviewedById: app.reviewedById ?? null,
      reviewedAt: app.reviewedAt ? new Date(app.reviewedAt) : null,
      createdAt: new Date(app.createdAt),
    })),
  });

  // 10. Disbursement Requests (1 DISBURSED + 1 PENDING demo queue)
  await prisma.disbursementRequest.createMany({
    skipDuplicates: true,
    data: DEMO_DISBURSEMENTS.map((d) => ({
      id: d.id,
      campaignId: d.campaignId,
      requestedById: d.requestedById,
      amount: BigInt(d.amount),
      purpose: d.purpose,
      bankName: d.bankName,
      bankAccountNumber: d.bankAccountNumber,
      bankAccountHolder: d.bankAccountHolder,
      status: d.status,
      transferProofUrl: d.transferProofUrl ?? null,
      reviewNote: d.reviewNote ?? null,
      reviewedById: d.reviewedById ?? null,
      reviewedAt: d.reviewedAt ? new Date(d.reviewedAt) : null,
      createdAt: new Date(d.createdAt),
    })),
  });

  const counts = {
    users: await prisma.user.count(),
    campaigns: await prisma.campaign.count(),
    donations: await prisma.donation.count(),
    certificates: await prisma.certificate.count(),
    ledger_entries: await prisma.ledgerEntry.count(),
    asset_milestones: await prisma.assetMilestone.count(),
    audit_logs: await prisma.auditLog.count(),
    nazhir_applications: await prisma.nazhirApplication.count(),
    disbursement_requests: await prisma.disbursementRequest.count(),
  };

  console.log('Seed Wakafin berhasil! Ringkasan baris di database:', JSON.stringify(counts));
}

main()
  .catch((err) => {
    console.error('Seed gagal:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
