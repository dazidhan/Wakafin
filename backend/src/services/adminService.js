import bcrypt from 'bcryptjs';
import { AppError } from '../utils/response.js';
import { prismaUserRepository } from '../repositories/userRepository.js';
import { prismaAdminRepository } from '../repositories/adminRepository.js';
import { prismaAuditRepository } from '../repositories/auditRepository.js';
import { sanitizeUser } from './authService.js';

const BCRYPT_ROUNDS = 10;

function formatAdminUserDTO(u) {
  return {
    ...sanitizeUser(u),
    donations_count: u._count?.donations ?? 0,
  };
}

function formatAdminDonationDTO(d) {
  return {
    id: d.id,
    order_id: d.orderId ?? d.order_id,
    user_id: d.userId ?? d.user_id,
    wakif_name: d.user?.name ?? 'Wakif',
    wakif_email: d.user?.email ?? null,
    wakif_city: d.user?.city ?? null,
    wakif_province: d.user?.province ?? null,
    campaign_id: d.campaignId ?? d.campaign_id,
    campaign_title: d.campaign?.title ?? null,
    campaign_slug: d.campaign?.slug ?? null,
    unit_name: d.campaign?.unitName ?? null,
    unit_price: d.campaign?.unitPrice !== undefined ? Number(d.campaign.unitPrice) : null,
    package_qty: d.packageQty !== undefined ? d.packageQty : (d.package_qty ?? null),
    amount: Number(d.amount),
    is_anonymous: Boolean(d.isAnonymous ?? d.is_anonymous),
    payment_status: d.paymentStatus ?? d.payment_status,
    paid_at: d.paidAt ?? d.paid_at ?? null,
    created_at: d.createdAt ?? d.created_at ?? null,
    certificate_code: d.certificate?.certificateCode ?? d.certificate?.certificate_code ?? null,
  };
}

function formatAuditLogDTO(log) {
  return {
    id: log.id,
    actor_id: log.actorId ?? log.actor_id ?? null,
    actor_name: log.actor?.name ?? 'Sistem',
    actor_email: log.actor?.email ?? null,
    actor_role: log.actorRole ?? log.actor_role,
    action: log.action,
    target_type: log.targetType ?? log.target_type,
    target_id: log.targetId ?? log.target_id ?? null,
    summary: log.summary,
    created_at: log.createdAt ?? log.created_at,
  };
}

export function createAdminService({
  userRepository = prismaUserRepository,
  adminRepository = prismaAdminRepository,
  auditRepository = prismaAuditRepository,
} = {}) {
  return {
    async listUsers(query = {}) {
      const [filteredUsers, allUsers] = await Promise.all([
        adminRepository.listUsers(query),
        query.role && query.role !== 'ALL' || query.search
          ? adminRepository.listUsers({})
          : null,
      ]);

      const sourceForCounts = allUsers ?? filteredUsers;
      const summary = {
        total: sourceForCounts.length,
        wakif: sourceForCounts.filter((u) => u.role === 'WAKIF').length,
        nazhir: sourceForCounts.filter((u) => u.role === 'NAZHIR').length,
        super_admin: sourceForCounts.filter((u) => u.role === 'SUPER_ADMIN').length,
        suspended: sourceForCounts.filter((u) => u.isActive === false).length,
      };

      return {
        summary,
        users: filteredUsers.map(formatAdminUserDTO),
      };
    },

    async createNazhirAccount(actor, { name, email, password, province, city }) {
      const normalizedEmail = email.trim().toLowerCase();
      const existing = await userRepository.findByEmail(normalizedEmail);
      if (existing) {
        throw new AppError(409, 'EMAIL_ALREADY_REGISTERED', 'Email sudah terdaftar di sistem.');
      }

      const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
      const created = await userRepository.create({
        name: name.trim(),
        email: normalizedEmail,
        passwordHash,
        role: 'NAZHIR',
        isActive: true,
        province: province.trim(),
        city: city.trim(),
      });

      await auditRepository.logAction({
        actorId: actor.id,
        actorRole: actor.role,
        action: 'CREATE_NAZHIR_ACCOUNT',
        targetType: 'USER',
        targetId: created.id,
        summary: `Membuat akun Nazhir baru untuk ${created.name} (${created.email})`,
      });

      return formatAdminUserDTO(created);
    },

    async updateUserRole(actor, targetUserId, { role }) {
      if (targetUserId === actor.id) {
        throw new AppError(
          400,
          'CANNOT_MODIFY_SELF',
          'Admin Pusat tidak dapat mengubah peran akun miliknya sendiri'
        );
      }

      const target = await userRepository.findById(targetUserId);
      if (!target) {
        throw new AppError(404, 'USER_NOT_FOUND', 'Akun pengguna tidak ditemukan');
      }

      if (target.role === 'SUPER_ADMIN') {
        throw new AppError(
          403,
          'CANNOT_MODIFY_SUPER_ADMIN',
          'Peran sesama Admin Pusat tidak dapat diubah dari panel ini'
        );
      }

      const previousRole = target.role;
      const updated = await adminRepository.updateUserRole(target.id, role);

      const roleName = (r) => (r === 'NAZHIR' ? 'Nazhir' : r === 'SUPER_ADMIN' ? 'Admin Pusat' : 'Wakif');
      if (previousRole !== role) {
        await auditRepository.logAction({
          actorId: actor.id,
          actorRole: actor.role,
          action: 'UPDATE_USER_ROLE',
          targetType: 'USER',
          targetId: updated.id,
          summary: `Mengubah peran ${updated.name} (${updated.email}) dari ${roleName(previousRole)} menjadi ${roleName(role)}`,
        });
      }

      return formatAdminUserDTO(updated);
    },

    async updateUserStatus(actor, targetUserId, { is_active }) {
      if (targetUserId === actor.id) {
        throw new AppError(
          400,
          'CANNOT_MODIFY_SELF',
          'Admin Pusat tidak dapat membekukan akun miliknya sendiri'
        );
      }

      const target = await userRepository.findById(targetUserId);
      if (!target) {
        throw new AppError(404, 'USER_NOT_FOUND', 'Akun pengguna tidak ditemukan');
      }

      if (!is_active && target.role === 'SUPER_ADMIN') {
        const activeCount = await adminRepository.countActiveSuperAdmins();
        if (activeCount <= 1) {
          throw new AppError(
            409,
            'LAST_SUPER_ADMIN',
            'Tidak dapat membekukan akun Admin Pusat aktif terakhir pada sistem'
          );
        }
      }

      const updated = await adminRepository.updateUserStatus(target.id, is_active);

      await auditRepository.logAction({
        actorId: actor.id,
        actorRole: actor.role,
        action: 'TOGGLE_USER_STATUS',
        targetType: 'USER',
        targetId: updated.id,
        summary: is_active
          ? `Mengaktifkan kembali akun ${updated.name} (${updated.email})`
          : `Membekukan akun ${updated.name} (${updated.email})`,
      });

      return formatAdminUserDTO(updated);
    },

    async listAllDonations(query = {}) {
      const donations = await adminRepository.listAllDonations({
        status: query.status,
        campaignId: query.campaign_id,
        limit: query.limit,
      });

      const formatted = donations.map(formatAdminDonationDTO);
      const settledAmount = formatted
        .filter((d) => d.payment_status === 'SETTLEMENT')
        .reduce((sum, d) => sum + d.amount, 0);

      return {
        total_count: formatted.length,
        settled_amount: settledAmount,
        donations: formatted,
      };
    },

    async listAuditLogs(query = {}) {
      const logs = await auditRepository.findLogs({
        action: query.action && query.action !== 'ALL' ? query.action : undefined,
        limit: query.limit,
      });

      return {
        total_count: logs.length,
        logs: logs.map(formatAuditLogDTO),
      };
    },
  };
}
