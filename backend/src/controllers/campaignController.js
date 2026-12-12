import { sendSuccess } from '../utils/response.js';

export function createCampaignController(campaignService) {
  return {
    async list(req, res) {
      const campaigns = await campaignService.listCampaigns(req.query);
      return sendSuccess(res, {
        message: 'Daftar program wakaf berhasil diambil.',
        data: { campaigns },
      });
    },

    async mine(req, res) {
      const campaigns = await campaignService.listMyCampaigns(req.user, req.query);
      return sendSuccess(res, {
        message: 'Daftar program wakaf pengelola berhasil diambil.',
        data: { campaigns },
      });
    },

    async prayers(req, res) {
      const prayers = await campaignService.listPublicPrayers({ limit: req.query.limit });
      return sendSuccess(res, {
        message: 'Daftar doa wakif berhasil diambil.',
        data: { prayers },
      });
    },

    async detail(req, res) {
      const campaign = await campaignService.getCampaignDetail(req.params.id, req.user);
      return sendSuccess(res, {
        message: 'Detail program wakaf berhasil diambil.',
        data: { campaign },
      });
    },

    async create(req, res) {
      const campaign = await campaignService.createCampaign(req.body, req.file, req.user);
      return sendSuccess(res, {
        statusCode: 201,
        message:
          campaign.status === 'MENUNGGU_PERSETUJUAN'
            ? 'Draf program wakaf berhasil dikirim dan menunggu persetujuan pusat.'
            : 'Program wakaf berhasil dibuat dan ditayangkan.',
        data: { campaign },
      });
    },

    async update(req, res) {
      const campaign = await campaignService.updateCampaign(
        req.params.id,
        req.body,
        req.file,
        req.user
      );
      return sendSuccess(res, {
        message: 'Program wakaf berhasil diperbarui.',
        data: { campaign },
      });
    },

    async resubmit(req, res) {
      const campaign = await campaignService.resubmitCampaign(req.params.id, req.user);
      return sendSuccess(res, {
        message: 'Program wakaf berhasil diajukan ulang untuk persetujuan pusat.',
        data: { campaign },
      });
    },

    async review(req, res) {
      const campaign = await campaignService.reviewCampaign(req.params.id, req.user, req.body);
      return sendSuccess(res, {
        message:
          req.body.decision === 'APPROVE'
            ? 'Program wakaf disetujui dan resmi ditayangkan ke publik.'
            : 'Program wakaf ditolak dengan catatan revisi untuk Nazhir.',
        data: { campaign },
      });
    },

    async remove(req, res) {
      const result = await campaignService.deleteCampaign(req.params.id, req.user);
      return sendSuccess(res, {
        message: 'Program wakaf berhasil dihapus.',
        data: result,
      });
    },
  };
}
