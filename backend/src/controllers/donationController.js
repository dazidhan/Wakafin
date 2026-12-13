import { sendSuccess } from '../utils/response.js';

export function createDonationController(donationService) {
  return {
    async checkout(req, res) {
      const result = await donationService.createCheckout(req.user.id, req.body);
      return sendSuccess(res, {
        statusCode: 201,
        message: 'Ikrar wakaf tercatat. Silakan selesaikan pembayaran Anda',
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
      const message = result.awaiting_payment_selection
        ? 'Pembayaran belum dipilih di jendela Midtrans. Klik Lanjutkan Bayar untuk menyelesaikan pembayaran'
        : 'Status pembayaran berhasil diperbarui';
      return sendSuccess(res, {
        message,
        data: result,
      });
    },

    async cancel(req, res) {
      const result = await donationService.cancelDonation(req.params.order_id, req.user);
      const message = result.settled_instead_of_cancel
        ? 'Pembayaran Anda ternyata sudah terverifikasi lunas sehingga transaksi diselesaikan dan sertifikat diterbitkan'
        : 'Transaksi wakaf berhasil dibatalkan';
      return sendSuccess(res, {
        message,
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
