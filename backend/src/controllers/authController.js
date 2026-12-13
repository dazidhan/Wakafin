import { sendSuccess } from '../utils/response.js';

export function createAuthController(authService) {
  return {
    async register(req, res) {
      const result = await authService.register(req.body);
      return sendSuccess(res, {
        statusCode: 201,
        message: 'Pendaftaran akun Wakif berhasil',
        data: result,
      });
    },

    async login(req, res) {
      const result = await authService.login(req.body);
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Berhasil masuk ke akun Wakafin',
        data: result,
      });
    },

    async me(req, res) {
      const user = await authService.getMe(req.user.id);
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Profil pengguna berhasil diambil.',
        data: { user },
      });
    },

    async updateDomicile(req, res) {
      const user = await authService.updateDomicile(req.user.id, req.body);
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Domisili pengguna berhasil diperbarui.',
        data: { user },
      });
    },

    async changePassword(req, res) {
      const result = await authService.changePassword(req.user.id, req.body);
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Kata sandi akun berhasil diperbarui',
        data: result,
      });
    },
  };
}
