import { prisma } from '../lib/prisma.js';

export const prismaAdminRepository = {
  listUsers({ role, search } = {}) {
    const where = {};
    if (role && role !== 'ALL') {
      where.role = role;
    }
    if (search && search.trim() !== '') {
      const q = search.trim();
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
      ];
    }

    return prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        province: true,
        city: true,
        createdAt: true,
        _count: {
          select: { donations: true },
        },
      },
    });
  },

  countActiveSuperAdmins() {
    return prisma.user.count({
      where: { role: 'SUPER_ADMIN', isActive: true },
    });
  },

  updateUserRole(id, role) {
    return prisma.user.update({
      where: { id },
      data: { role },
    });
  },

  updateUserStatus(id, isActive) {
    return prisma.user.update({
      where: { id },
      data: { isActive },
    });
  },

  listAllDonations({ status, campaignId, limit = 100 } = {}) {
    const where = {};
    if (status && status !== 'ALL') {
      where.paymentStatus = status;
    }
    if (campaignId) {
      where.campaignId = campaignId;
    }

    return prisma.donation.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: Math.min(200, Math.max(1, Number(limit) || 100)),
      include: {
        user: {
          select: { id: true, name: true, email: true, province: true, city: true },
        },
        campaign: {
          select: { id: true, title: true, slug: true, unitName: true, unitPrice: true, status: true },
        },
        certificate: true,
      },
    });
  },
};
