import { prisma } from '../lib/prisma.js';

const APPLICATION_INCLUDE = {
  user: {
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      province: true,
      city: true,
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

export const prismaNazhirApplicationRepository = {
  create(data) {
    return prisma.nazhirApplication.create({
      data,
      include: APPLICATION_INCLUDE,
    });
  },

  findById(id) {
    return prisma.nazhirApplication.findUnique({
      where: { id },
      include: APPLICATION_INCLUDE,
    });
  },

  findPendingByUserId(userId) {
    return prisma.nazhirApplication.findFirst({
      where: { userId, status: 'PENDING' },
      orderBy: { createdAt: 'desc' },
    });
  },

  findLatestApprovedByUserId(userId) {
    return prisma.nazhirApplication.findFirst({
      where: { userId, status: 'APPROVED' },
      orderBy: [{ reviewedAt: 'desc' }, { createdAt: 'desc' }],
    });
  },

  findByUserId(userId) {
    return prisma.nazhirApplication.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: APPLICATION_INCLUDE,
    });
  },

  findAll({ status } = {}) {
    return prisma.nazhirApplication.findMany({
      where: status && status !== 'ALL' ? { status } : undefined,
      orderBy: { createdAt: 'desc' },
      include: APPLICATION_INCLUDE,
    });
  },

  async approveApplicationTransaction({ applicationId, reviewerId, reviewNote }) {
    return prisma.$transaction(async (tx) => {
      const existing = await tx.nazhirApplication.findUnique({
        where: { id: applicationId },
        include: { user: true },
      });
      if (!existing) return null;

      if (existing.user && existing.user.role === 'WAKIF') {
        await tx.user.update({
          where: { id: existing.userId },
          data: { role: 'NAZHIR' },
        });
      }

      return tx.nazhirApplication.update({
        where: { id: applicationId },
        data: {
          status: 'APPROVED',
          reviewNote: reviewNote ?? null,
          reviewedById: reviewerId,
          reviewedAt: new Date(),
        },
        include: APPLICATION_INCLUDE,
      });
    });
  },

  rejectApplication({ applicationId, reviewerId, reviewNote }) {
    return prisma.nazhirApplication.update({
      where: { id: applicationId },
      data: {
        status: 'REJECTED',
        reviewNote,
        reviewedById: reviewerId,
        reviewedAt: new Date(),
      },
      include: APPLICATION_INCLUDE,
    });
  },
};
