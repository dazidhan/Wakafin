import { prisma } from '../lib/prisma.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const prismaCampaignRepository = {
  async findAll({ status } = {}) {
    const campaigns = await prisma.campaign.findMany({
      where: status ? { status } : undefined,
      orderBy: { createdAt: 'desc' },
      include: {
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

  async findByIdOrSlug(idOrSlug) {
    const where = UUID_REGEX.test(idOrSlug) ? { id: idOrSlug } : { slug: idOrSlug };
    return prisma.campaign.findUnique({
      where,
      include: {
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
    return prisma.campaign.findUnique({ where: { id } });
  },

  findBySlug(slug) {
    return prisma.campaign.findUnique({ where: { slug } });
  },

  create(data) {
    return prisma.campaign.create({ data });
  },

  update(id, data) {
    return prisma.campaign.update({
      where: { id },
      data,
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
