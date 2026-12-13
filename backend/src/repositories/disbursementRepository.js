import { prisma } from '../lib/prisma.js';

const DISBURSEMENT_INCLUDE = {
  campaign: {
    select: {
      id: true,
      title: true,
      slug: true,
      status: true,
      collectedAmount: true,
      targetAmount: true,
    },
  },
  requestedBy: {
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
    },
  },
  reviewedBy: {
    select: {
      id: true,
      name: true,
      email: true,
    },
  },
};

export const prismaDisbursementRepository = {
  create(data) {
    return prisma.disbursementRequest.create({
      data,
      include: DISBURSEMENT_INCLUDE,
    });
  },

  findById(id) {
    return prisma.disbursementRequest.findUnique({
      where: { id },
      include: DISBURSEMENT_INCLUDE,
    });
  },

  findByCampaignId(campaignId) {
    return prisma.disbursementRequest.findMany({
      where: { campaignId },
      orderBy: { createdAt: 'desc' },
      include: DISBURSEMENT_INCLUDE,
    });
  },

  findForOwnerOrAdmin({ requestedById = null, status } = {}) {
    const where = {};
    if (requestedById) where.requestedById = requestedById;
    if (status && status !== 'ALL') where.status = status;

    return prisma.disbursementRequest.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: DISBURSEMENT_INCLUDE,
    });
  },

  async getCampaignEscrowBreakdown(campaignId) {
    const rows = await prisma.disbursementRequest.findMany({
      where: {
        campaignId,
        status: { in: ['PENDING', 'DISBURSED'] },
      },
      select: { status: true, amount: true },
    });

    let totalPending = BigInt(0);
    let totalDisbursed = BigInt(0);
    for (const row of rows) {
      if (row.status === 'PENDING') totalPending += BigInt(row.amount);
      else if (row.status === 'DISBURSED') totalDisbursed += BigInt(row.amount);
    }

    return {
      totalPending: Number(totalPending),
      totalDisbursed: Number(totalDisbursed),
      totalReserved: Number(totalPending + totalDisbursed),
    };
  },

  markDisbursed({ id, reviewerId, transferProofUrl, reviewNote }) {
    return prisma.disbursementRequest.update({
      where: { id },
      data: {
        status: 'DISBURSED',
        transferProofUrl,
        reviewNote: reviewNote ?? null,
        reviewedById: reviewerId,
        reviewedAt: new Date(),
      },
      include: DISBURSEMENT_INCLUDE,
    });
  },

  markRejected({ id, reviewerId, reviewNote }) {
    return prisma.disbursementRequest.update({
      where: { id },
      data: {
        status: 'REJECTED',
        reviewNote,
        reviewedById: reviewerId,
        reviewedAt: new Date(),
      },
      include: DISBURSEMENT_INCLUDE,
    });
  },
};
