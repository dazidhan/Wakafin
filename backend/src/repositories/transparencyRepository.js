import { prisma } from '../lib/prisma.js';
import {
  CREATED_BY_NAZHIR_SELECT,
  PUBLIC_CAMPAIGN_STATUSES,
} from './campaignRepository.js';

export const prismaTransparencyRepository = {
  findCertificateByCode(code) {
    return prisma.certificate.findUnique({
      where: { certificateCode: code },
      include: {
        donation: {
          include: {
            campaign: {
              select: {
                id: true,
                title: true,
                slug: true,
                unitName: true,
                unitPrice: true,
                status: true,
                nazhirContact: true,
                createdBy: { select: CREATED_BY_NAZHIR_SELECT },
              },
            },
          },
        },
      },
    });
  },

  findLedgerByCampaign(campaignId, type) {
    return prisma.ledgerEntry.findMany({
      where: {
        campaignId,
        ...(type && type !== 'ALL' ? { type } : {}),
      },
      orderBy: { createdAt: 'desc' },
    });
  },

  async getCampaignLedgerTotals(campaignId) {
    const entries = await prisma.ledgerEntry.findMany({
      where: { campaignId },
      select: { type: true, amount: true },
    });
    let totalMasuk = BigInt(0);
    let totalKeluar = BigInt(0);
    for (const e of entries) {
      if (e.type === 'MASUK') totalMasuk += BigInt(e.amount);
      else if (e.type === 'KELUAR') totalKeluar += BigInt(e.amount);
    }
    return {
      totalMasuk: Number(totalMasuk),
      totalKeluar: Number(totalKeluar),
      saldoTersisa: Number(totalMasuk - totalKeluar),
    };
  },

  createExpenseEntry({ campaignId, amount, description, receiptUrl }) {
    return prisma.ledgerEntry.create({
      data: {
        campaignId,
        donationId: null,
        type: 'KELUAR',
        amount: BigInt(amount),
        description,
        receiptUrl: receiptUrl ?? null,
      },
    });
  },

  findMilestonesByCampaign(campaignId) {
    return prisma.assetMilestone.findMany({
      where: { campaignId },
      orderBy: { createdAt: 'desc' },
    });
  },

  async createMilestoneAndSyncCampaign({ campaignId, phase, title, description, photoUrl }) {
    return prisma.$transaction(async (tx) => {
      const milestone = await tx.assetMilestone.create({
        data: {
          campaignId,
          phase,
          title,
          description,
          photoUrl: photoUrl ?? null,
        },
      });

      if (phase === 'AKTIF') {
        await tx.campaign.update({
          where: { id: campaignId },
          data: { status: 'AKTIF' },
        });
      }

      return milestone;
    });
  },

  async closeCampaignWithAuditMilestone({ campaignId, closureNote }) {
    return prisma.$transaction(async (tx) => {
      const campaign = await tx.campaign.update({
        where: { id: campaignId },
        data: {
          status: 'DITUTUP',
          closureNote: closureNote ?? null,
        },
      });

      const milestone = await tx.assetMilestone.create({
        data: {
          campaignId,
          phase: 'PENUTUPAN',
          title: 'Penutupan Program & Catatan Penyesuaian Aset Wakaf',
          description:
            closureNote ||
            'Program wakaf telah ditutup oleh Nazhir setelah target penghimpunan terpenuhi.',
          photoUrl: null,
        },
      });

      return { campaign, milestone };
    });
  },

  findAllSettledDonationsForAnalytics({ createdById = null } = {}) {
    return prisma.donation.findMany({
      where: {
        paymentStatus: 'SETTLEMENT',
        ...(createdById ? { campaign: { createdById } } : {}),
      },
      orderBy: { paidAt: 'asc' },
      select: {
        id: true,
        userId: true,
        campaignId: true,
        amount: true,
        paidAt: true,
        createdAt: true,
        user: {
          select: { province: true, city: true },
        },
      },
    });
  },

  findSettledDonationsByCampaignForAnalytics(campaignId) {
    return prisma.donation.findMany({
      where: { campaignId, paymentStatus: 'SETTLEMENT' },
      orderBy: { paidAt: 'asc' },
      select: {
        id: true,
        userId: true,
        campaignId: true,
        amount: true,
        paidAt: true,
        createdAt: true,
        user: {
          select: { province: true, city: true },
        },
      },
    });
  },

  async findAnalyticsCampaignOverview({ createdById = null } = {}) {
    const campaigns = await prisma.campaign.findMany({
      where: {
        status: { in: PUBLIC_CAMPAIGN_STATUSES },
        ...(createdById ? { createdById } : {}),
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        slug: true,
        status: true,
        targetAmount: true,
        collectedAmount: true,
      },
    });

    const campaignIds = campaigns.map((c) => c.id);
    const expenseGroups =
      campaignIds.length > 0
        ? await prisma.ledgerEntry.groupBy({
            by: ['campaignId'],
            where: {
              type: 'KELUAR',
              ...(createdById ? { campaignId: { in: campaignIds } } : {}),
            },
            _sum: { amount: true },
          })
        : [];

    const disbursedByCampaign = new Map(
      expenseGroups.map((row) => [row.campaignId, Number(row._sum.amount ?? 0)])
    );

    return campaigns.map((c) => ({
      id: c.id,
      title: c.title,
      slug: c.slug,
      status: c.status,
      targetAmount: Number(c.targetAmount),
      collectedAmount: Number(c.collectedAmount),
      disbursedAmount: disbursedByCampaign.get(c.id) || 0,
    }));
  },
};
