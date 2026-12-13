import { sendSuccess } from '../utils/response.js';

export function createDisbursementController(disbursementService) {
  return {
    async listByCampaign(req, res) {
      const data = await disbursementService.getPublicCampaignDisbursements(req.params.id);
      return sendSuccess(res, {
        message: 'Ringkasan pencairan dana Escrow berhasil diambil.',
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
        message: 'Pengajuan pencairan dana berhasil dikirim dan menunggu persetujuan Super Admin.',
        data: { disbursement },
      });
    },

    async listAdmin(req, res) {
      const data = await disbursementService.listMyDisbursements(req.user, req.query);
      return sendSuccess(res, {
        message: 'Antrean pencairan dana Escrow berhasil diambil.',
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
            ? 'Dana Escrow berhasil dicairkan ke rekening resmi lembaga Nazhir.'
            : 'Pengajuan pencairan dana ditolak dengan catatan revisi.',
        data: { disbursement },
      });
    },
  };
}
