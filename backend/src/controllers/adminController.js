import { sendSuccess } from '../utils/response.js';

export function createAdminController(adminService) {
  return {
    async listUsers(req, res) {
      const data = await adminService.listUsers(req.query);
      return sendSuccess(res, {
        message: 'Daftar pengguna berhasil diambil.',
        data,
      });
    },

    async createNazhir(req, res) {
      const user = await adminService.createNazhirAccount(req.user, req.body);
      return sendSuccess(res, {
        statusCode: 201,
        message: 'Akun pengelola Nazhir berhasil dibuat.',
        data: { user },
      });
    },

    async updateUserRole(req, res) {
      const user = await adminService.updateUserRole(req.user, req.params.id, req.body);
      return sendSuccess(res, {
        message: 'Role pengguna berhasil diperbarui.',
        data: { user },
      });
    },

    async updateUserStatus(req, res) {
      const user = await adminService.updateUserStatus(req.user, req.params.id, req.body);
      return sendSuccess(res, {
        message: req.body.is_active
          ? 'Akun pengguna berhasil diaktifkan kembali.'
          : 'Akun pengguna berhasil dinonaktifkan.',
        data: { user },
      });
    },

    async listDonations(req, res) {
      const data = await adminService.listAllDonations(req.query);
      return sendSuccess(res, {
        message: 'Daftar transaksi lintas program berhasil diambil.',
        data,
      });
    },

    async listAuditLogs(req, res) {
      const data = await adminService.listAuditLogs(req.query);
      return sendSuccess(res, {
        message: 'Log audit aktivitas berhasil diambil.',
        data,
      });
    },
  };
}
