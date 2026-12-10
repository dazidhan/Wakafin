import { prisma } from '../lib/prisma.js';

export const prismaAuditRepository = {
  logAction({ actorId, actorRole, action, targetType, targetId = null, summary }) {
    return prisma.auditLog.create({
      data: {
        actorId: actorId ?? null,
        actorRole,
        action,
        targetType,
        targetId: targetId ? String(targetId) : null,
        summary,
      },
      include: {
        actor: {
          select: { id: true, name: true, email: true, role: true },
        },
      },
    });
  },

  findLogs({ action, limit = 100 } = {}) {
    return prisma.auditLog.findMany({
      where: action ? { action } : undefined,
      orderBy: { createdAt: 'desc' },
      take: Math.min(200, Math.max(1, Number(limit) || 100)),
      include: {
        actor: {
          select: { id: true, name: true, email: true, role: true },
        },
      },
    });
  },
};
