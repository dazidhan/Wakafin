import { prisma } from '../lib/prisma.js';

export const prismaUserRepository = {
  findByEmail(email) {
    return prisma.user.findUnique({ where: { email } });
  },

  findById(id) {
    return prisma.user.findUnique({ where: { id } });
  },

  create(data) {
    return prisma.user.create({ data });
  },

  updateDomicile(id, { province, city }) {
    return prisma.user.update({
      where: { id },
      data: { province, city },
    });
  },

  updatePasswordHash(id, passwordHash) {
    return prisma.user.update({
      where: { id },
      data: { passwordHash },
    });
  },
};
