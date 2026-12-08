import { sendSuccess } from '../utils/response.js';

export function createDonationController(donationService) {
  return {
    async checkout(req, res) {
      const result = await donationService.createCheckout(req.user.id, req.body);
      return sendSuccess(res, {
        statusCode: 201,
        message: 'Transaksi ikrar wakaf berhasil dibuat. Lanjutkan pembayaran pada Midtrans.',
        data: result,
      });
    },

    async myDonations(req, res) {
      const result = await donationService.getMyDonations(req.user.id);
      return sendSuccess(res, {
        message: 'Riwayat transaksi wakaf berhasil diambil.',
        data: result,
      });
    },

    async checkStatus(req, res) {
      const result = await donationService.checkDonationStatus(req.params.order_id, req.user);
      return sendSuccess(res, {
        message: 'Status pembayaran berhasil diperbarui.',
        data: result,
      });
    },

    async midtransWebhook(req, res) {
      const result = await donationService.handleMidtransWebhook(req.body);
      return sendSuccess(res, {
        message: 'Notifikasi webhook Midtrans berhasil diproses.',
        data: result,
      });
    },
  };
}
