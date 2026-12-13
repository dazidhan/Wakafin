import { sendSuccess } from '../utils/response.js';

export function createTransparencyController(transparencyService) {
  return {
    async verifyCertificate(req, res) {
      const data = await transparencyService.verifyCertificate(req.params.code);
      return sendSuccess(res, {
        message: 'Sertifikat Ikrar Wakaf valid dan terverifikasi',
        data,
      });
    },

    async getPrivateCertificate(req, res) {
      const data = await transparencyService.getPrivateCertificate(req.params.code, req.user);
      return sendSuccess(res, {
        message: 'Sertifikat Ikrar Wakaf berhasil dimuat',
        data,
      });
    },

    async getLedger(req, res) {
      const data = await transparencyService.getCampaignLedger(
        req.params.id,
        req.query.type,
        req.user
      );
      return sendSuccess(res, {
        message: 'Buku Kas Transparansi berhasil diambil',
        data,
      });
    },

    async createExpense(req, res) {
      const entry = await transparencyService.recordExpense(
        req.params.id,
        req.body,
        req.file,
        req.user
      );
      return sendSuccess(res, {
        statusCode: 201,
        message: 'Pengeluaran dana wakaf berhasil dicatat di Buku Kas.',
        data: { entry },
      });
    },

    async getMilestones(req, res) {
      const data = await transparencyService.getCampaignMilestones(req.params.id, req.user);
      return sendSuccess(res, {
        message: 'Riwayat perkembangan aset berhasil dimuat',
        data,
      });
    },

    async createMilestone(req, res) {
      const milestone = await transparencyService.addMilestone(
        req.params.id,
        req.body,
        req.file,
        req.user
      );
      return sendSuccess(res, {
        statusCode: 201,
        message: 'Laporan perkembangan aset berhasil diterbitkan',
        data: { milestone },
      });
    },

    async updateCampaignStatus(req, res) {
      const result = await transparencyService.updateCampaignStatus(
        req.params.id,
        req.body,
        req.user
      );
      return sendSuccess(res, {
        message: 'Status program wakaf berhasil diperbarui.',
        data: result,
      });
    },

    async analyticsSummary(req, res) {
      const summary = await transparencyService.getAnalyticsSummary(req.user);
      return sendSuccess(res, {
        message: 'Ringkasan analitik wakaf berhasil diambil',
        data: summary,
      });
    },

    async getCampaignAnalytics(req, res) {
      const data = await transparencyService.getCampaignAnalytics(req.params.id, req.user);
      return sendSuccess(res, {
        message: 'Analitik program wakaf berhasil diambil',
        data,
      });
    },
  };
}
