import { prisma } from '../lib/prisma.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const PUBLIC_CAMPAIGN_STATUSES = ['PENGGALANGAN', 'TERDANAI', 'AKTIF', 'DITUTUP'];

export const CREATED_BY_NAZHIR_SELECT = {
  id: true,
  name: true,
  role: true,
  nazhirApplications: {
    where: { status: 'APPROVED' },
    orderBy: { reviewedAt: 'desc' },
    take: 1,
    select: {
      organizationName: true,
      organizationType: true,
      province: true,
      city: true,
    },
  },
};

export const prismaCampaignRepository = {
  async findAll({ status } = {}) {
    const where = status
      ? { status }
      : { status: { in: PUBLIC_CAMPAIGN_STATUSES } };

    const campaigns = await prisma.campaign.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        createdBy: { select: CREATED_BY_NAZHIR_SELECT },
        _count: {
          select: {
            donations: {
              where: { paymentStatus: 'SETTLEMENT' },
            },
          },
        },
      },
    });
    return campaigns;
  },

  async findForOwnerOrAdmin({ createdById = null, status } = {}) {
    const where = {};
    if (createdById) where.createdById = createdById;
    if (status && status !== 'ALL') where.status = status;

    return prisma.campaign.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        createdBy: { select: CREATED_BY_NAZHIR_SELECT },
        _count: {
          select: {
            donations: {
              where: { paymentStatus: 'SETTLEMENT' },
            },
          },
        },
      },
    });
  },

  async findByIdOrSlug(idOrSlug) {
    const where = UUID_REGEX.test(idOrSlug) ? { id: idOrSlug } : { slug: idOrSlug };
    return prisma.campaign.findUnique({
      where,
      include: {
        createdBy: { select: CREATED_BY_NAZHIR_SELECT },
        donations: {
          where: { paymentStatus: 'SETTLEMENT' },
          orderBy: { paidAt: 'desc' },
          take: 25,
          include: {
            user: {
              select: { name: true, city: true, province: true },
            },
          },
        },
      },
    });
  },

  findById(id) {
    return prisma.campaign.findUnique({
      where: { id },
      include: {
        createdBy: { select: CREATED_BY_NAZHIR_SELECT },
      },
    });
  },

  findBySlug(slug) {
    return prisma.campaign.findUnique({ where: { slug } });
  },

  create(data) {
    return prisma.campaign.create({
      data,
      include: {
        createdBy: { select: CREATED_BY_NAZHIR_SELECT },
      },
    });
  },

  update(id, data) {
    return prisma.campaign.update({
      where: { id },
      data,
      include: {
        createdBy: { select: CREATED_BY_NAZHIR_SELECT },
      },
    });
  },

  countSettledDonations(campaignId) {
    return prisma.donation.count({
      where: {
        campaignId,
        paymentStatus: 'SETTLEMENT',
      },
    });
  },

  delete(id) {
    return prisma.campaign.delete({ where: { id } });
  },

  findPublicPrayers({ limit = 6 } = {}) {
    const take = Math.min(20, Math.max(1, Number(limit) || 6));
    return prisma.donation.findMany({
      where: {
        paymentStatus: 'SETTLEMENT',
        prayerNote: { not: null },
        campaign: { status: { in: PUBLIC_CAMPAIGN_STATUSES } },
      },
      orderBy: [{ paidAt: 'desc' }, { createdAt: 'desc' }],
      take,
      include: {
        user: { select: { name: true, city: true, province: true } },
        campaign: { select: { id: true, title: true, slug: true } },
      },
    });
  },
};
