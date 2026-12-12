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

    async prayers(req, res) {
      const prayers = await campaignService.listPublicPrayers({ limit: req.query.limit });
      return sendSuccess(res, {
        message: 'Daftar doa wakif berhasil diambil.',
        data: { prayers },
      });
    },

    async detail(req, res) {
      const campaign = await campaignService.getCampaignDetail(req.params.id);
      return sendSuccess(res, {
        message: 'Detail program wakaf berhasil diambil.',
        data: { campaign },
      });
    },

    async create(req, res) {
      const campaign = await campaignService.createCampaign(req.body, req.file, req.user);
      return sendSuccess(res, {
        statusCode: 201,
        message: 'Program wakaf berhasil dibuat.',
        data: { campaign },
      });
    },

    async update(req, res) {
      const campaign = await campaignService.updateCampaign(req.params.id, req.body, req.file);
      return sendSuccess(res, {
        message: 'Program wakaf berhasil diperbarui.',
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
