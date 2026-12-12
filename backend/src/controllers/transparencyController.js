import { sendSuccess } from '../utils/response.js';

export function createTransparencyController(transparencyService) {
  return {
    async verifyCertificate(req, res) {
      const data = await transparencyService.verifyCertificate(req.params.code);
      return sendSuccess(res, {
        message: 'Sertifikat Ikrar Wakaf valid dan terverifikasi.',
        data,
      });
    },

    async getLedger(req, res) {
      const data = await transparencyService.getCampaignLedger(req.params.id, req.query.type);
      return sendSuccess(res, {
        message: 'Buku Kas Transparansi berhasil diambil.',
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
      const data = await transparencyService.getCampaignMilestones(req.params.id);
      return sendSuccess(res, {
        message: 'Timeline Siklus Hidup Aset berhasil diambil.',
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
        message: 'Progres milestone aset berhasil dipublikasikan.',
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

    async analyticsSummary(_req, res) {
      const summary = await transparencyService.getAnalyticsSummary();
      return sendSuccess(res, {
        message: 'Ringkasan analitik wakaf berhasil diambil.',
        data: summary,
      });
    },

    async getCampaignAnalytics(req, res) {
      const data = await transparencyService.getCampaignAnalytics(req.params.id);
      return sendSuccess(res, {
        message: 'Analitik program wakaf berhasil diambil.',
        data,
      });
    },
  };
}
