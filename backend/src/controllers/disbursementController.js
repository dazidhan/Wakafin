import { sendSuccess } from '../utils/response.js';

export function createDisbursementController(disbursementService) {
  return {
    async listByCampaign(req, res) {
      const data = await disbursementService.getPublicCampaignDisbursements(
        req.params.id,
        req.user
      );
      return sendSuccess(res, {
        message: 'Ringkasan penyimpanan dan pencairan dana berhasil dimuat',
        data,
      });
    },

    async mine(req, res) {
      const data = await disbursementService.listMyDisbursements(req.user, req.query);
      return sendSuccess(res, {
        message: 'Daftar pengajuan pencairan dana berhasil diambil.',
        data,
      });
    },

    async request(req, res) {
      const disbursement = await disbursementService.requestDisbursement(
        req.params.id,
        req.user,
        req.body
      );
      return sendSuccess(res, {
        statusCode: 201,
        message: 'Pengajuan pencairan dana berhasil dikirim dan menunggu persetujuan Tim Wakafin',
        data: { disbursement },
      });
    },

    async listAdmin(req, res) {
      const data = await disbursementService.listMyDisbursements(req.user, req.query);
      return sendSuccess(res, {
        message: 'Antrean pencairan dana berhasil dimuat',
        data,
      });
    },

    async review(req, res) {
      const disbursement = await disbursementService.reviewDisbursement(
        req.params.id,
        req.user,
        req.body,
        req.file
      );
      return sendSuccess(res, {
        message:
          req.body.decision === 'DISBURSE'
            ? 'Dana wakaf berhasil dicairkan ke rekening resmi lembaga Nazhir'
            : 'Pengajuan pencairan dana dikembalikan untuk revisi',
        data: { disbursement },
      });
    },
  };
}
