import { sendSuccess } from '../utils/response.js';

export function createNazhirApplicationController(nazhirApplicationService) {
  return {
    async submit(req, res) {
      const application = await nazhirApplicationService.submitApplication(
        req.user,
        req.body,
        req.file
      );
      return sendSuccess(res, {
        statusCode: 201,
        message: 'Pengajuan menjadi Nazhir berhasil dikirim dan menunggu verifikasi pusat.',
        data: { application },
      });
    },

    async mine(req, res) {
      const data = await nazhirApplicationService.getMyApplications(req.user.id);
      return sendSuccess(res, {
        message: 'Riwayat pengajuan Nazhir berhasil diambil.',
        data,
      });
    },

    async listAll(req, res) {
      const data = await nazhirApplicationService.listApplications(req.query);
      return sendSuccess(res, {
        message: 'Daftar pengajuan Nazhir berhasil diambil',
        data,
      });
    },

    async getDocument(req, res) {
      const data = await nazhirApplicationService.getLegalDocumentSignedUrl(
        req.params.id,
        req.user
      );
      return sendSuccess(res, {
        message: 'Tautan sementara dokumen legalitas berhasil dibuat',
        data,
      });
    },

    async review(req, res) {
      const application = await nazhirApplicationService.reviewApplication(
        req.user,
        req.params.id,
        req.body
      );
      return sendSuccess(res, {
        message:
          req.body.decision === 'APPROVE'
            ? 'Pengajuan Nazhir disetujui dan akun resmi diangkat sebagai Nazhir.'
            : 'Pengajuan Nazhir ditolak dengan catatan revisi.',
        data: { application },
      });
    },
  };
}
