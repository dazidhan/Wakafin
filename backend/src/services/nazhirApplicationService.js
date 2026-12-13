import { AppError } from '../utils/response.js';
import { prismaNazhirApplicationRepository } from '../repositories/nazhirApplicationRepository.js';
import { prismaAuditRepository } from '../repositories/auditRepository.js';
import {
  uploadPrivateDocumentBuffer,
  createSignedPrivateUrl,
} from '../lib/supabase.js';

export function formatNazhirApplicationDTO(app) {
  const rawDoc = app.legalDocumentUrl ?? app.legal_document_url ?? null;
  return {
    id: app.id,
    user_id: app.userId ?? app.user_id,
    applicant: app.user
      ? {
          id: app.user.id,
          name: app.user.name,
          email: app.user.email,
          role: app.user.role,
          province: app.user.province ?? null,
          city: app.user.city ?? null,
        }
      : null,
    organization_name: app.organizationName ?? app.organization_name,
    organization_type: app.organizationType ?? app.organization_type,
    legal_number: app.legalNumber ?? app.legal_number,
    province: app.province,
    city: app.city,
    address: app.address,
    phone: app.phone,
    profile_summary: app.profileSummary ?? app.profile_summary,
    has_legal_document: Boolean(rawDoc),
    bank_name: app.bankName ?? app.bank_name ?? null,
    bank_account_number: app.bankAccountNumber ?? app.bank_account_number ?? null,
    bank_account_holder: app.bankAccountHolder ?? app.bank_account_holder ?? null,
    integrity_accepted: Boolean(app.integrityAccepted ?? app.integrity_accepted),
    status: app.status,
    review_note: app.reviewNote ?? app.review_note ?? null,
    reviewed_by: app.reviewedBy
      ? {
          id: app.reviewedBy.id,
          name: app.reviewedBy.name,
        }
      : null,
    reviewed_at: app.reviewedAt ?? app.reviewed_at ?? null,
    created_at: app.createdAt ?? app.created_at,
    updated_at: app.updatedAt ?? app.updated_at ?? null,
  };
}

export function createNazhirApplicationService({
  nazhirApplicationRepository = prismaNazhirApplicationRepository,
  auditRepository = nazhirApplicationRepository === prismaNazhirApplicationRepository
    ? prismaAuditRepository
    : null,
  uploadDocument = uploadPrivateDocumentBuffer,
  getSignedDocumentUrl = createSignedPrivateUrl,
} = {}) {
  return {
    async submitApplication(actor, payload, file) {
      if (!actor || actor.role !== 'WAKIF') {
        throw new AppError(
          409,
          'ALREADY_NAZHIR_OR_ADMIN',
          'Akun Anda sudah memiliki peran Nazhir atau Admin Pusat'
        );
      }

      if (payload.integrity_accepted !== true) {
        throw new AppError(
          400,
          'INTEGRITY_PACT_REQUIRED',
          'Anda wajib menyetujui Pakta Integritas Amanah Pengelolaan Wakaf sebelum mengajukan permohonan.'
        );
      }

      const pending = await nazhirApplicationRepository.findPendingByUserId(actor.id);
      if (pending) {
        throw new AppError(
          409,
          'PENDING_APPLICATION_EXISTS',
          'Anda masih memiliki pengajuan Nazhir yang sedang diperiksa oleh Tim Wakafin'
        );
      }

      let legalDocumentUrl = payload.legal_document_url ?? null;
      if (file) {
        legalDocumentUrl = await uploadDocument({
          buffer: file.buffer,
          mimetype: file.mimetype,
          folder: 'legal-docs',
        });
      }

      if (!legalDocumentUrl) {
        throw new AppError(
          400,
          'LEGAL_DOCUMENT_REQUIRED',
          'Dokumen legalitas lembaga (SK DKM / Akta Yayasan / SK Nazhir BWI) wajib diunggah.'
        );
      }

      const created = await nazhirApplicationRepository.create({
        userId: actor.id,
        organizationName: payload.organization_name,
        organizationType: payload.organization_type,
        legalNumber: payload.legal_number,
        province: payload.province,
        city: payload.city,
        address: payload.address,
        phone: payload.phone,
        profileSummary: payload.profile_summary,
        legalDocumentUrl,
        bankName: payload.bank_name,
        bankAccountNumber: payload.bank_account_number,
        bankAccountHolder: payload.bank_account_holder,
        integrityAccepted: true,
        status: 'PENDING',
      });

      if (auditRepository?.logAction) {
        await auditRepository.logAction({
          actorId: actor.id,
          actorRole: actor.role,
          action: 'SUBMIT_NAZHIR_APPLICATION',
          targetType: 'NAZHIR_APPLICATION',
          targetId: created.id,
          summary: `Mengajukan pendaftaran lembaga Nazhir "${created.organizationName}" (${created.legalNumber}).`,
        });
      }

      return formatNazhirApplicationDTO(created);
    },

    async getMyApplications(userId) {
      const list = await nazhirApplicationRepository.findByUserId(userId);
      const formatted = list.map(formatNazhirApplicationDTO);
      return {
        latest: formatted[0] ?? null,
        applications: formatted,
      };
    },

    async listApplications(query = {}) {
      const [filtered, all] = await Promise.all([
        nazhirApplicationRepository.findAll({ status: query.status }),
        query.status && query.status !== 'ALL' ? nazhirApplicationRepository.findAll({}) : null,
      ]);

      const source = all ?? filtered;
      const summary = {
        total: source.length,
        pending: source.filter((a) => a.status === 'PENDING').length,
        approved: source.filter((a) => a.status === 'APPROVED').length,
        rejected: source.filter((a) => a.status === 'REJECTED').length,
      };

      return {
        summary,
        applications: filtered.map(formatNazhirApplicationDTO),
      };
    },

    async getLegalDocumentSignedUrl(applicationId, actor) {
      const existing = await nazhirApplicationRepository.findById(applicationId);
      if (!existing) {
        throw new AppError(404, 'APPLICATION_NOT_FOUND', 'Data pengajuan Nazhir tidak ditemukan');
      }

      const isAllowed =
        actor?.role === 'SUPER_ADMIN' || existing.userId === actor?.id;
      if (!isAllowed) {
        throw new AppError(
          403,
          'FORBIDDEN_RESOURCE',
          'Anda tidak memiliki izin untuk mengakses dokumen legalitas ini'
        );
      }

      const storageRef = existing.legalDocumentUrl ?? existing.legal_document_url;
      if (!storageRef) {
        throw new AppError(404, 'DOCUMENT_NOT_FOUND', 'Dokumen legalitas belum tersedia');
      }

      const expiresIn = 300;
      const url = await getSignedDocumentUrl({ storageRef, expiresIn });
      return {
        url,
        expires_in_seconds: expiresIn,
      };
    },

    async reviewApplication(actor, applicationId, { decision, review_note }) {
      const existing = await nazhirApplicationRepository.findById(applicationId);
      if (!existing) {
        throw new AppError(404, 'APPLICATION_NOT_FOUND', 'Data pengajuan Nazhir tidak ditemukan.');
      }

      if (existing.status !== 'PENDING') {
        throw new AppError(
          409,
          'APPLICATION_ALREADY_REVIEWED',
          'Pengajuan Nazhir ini sudah diproses sebelumnya'
        );
      }

      const trimmedNote = typeof review_note === 'string' && review_note.trim() ? review_note.trim() : null;

      if (decision === 'APPROVE') {
        const approved = await nazhirApplicationRepository.approveApplicationTransaction({
          applicationId: existing.id,
          reviewerId: actor.id,
          reviewNote:
            trimmedNote ||
            'Dokumen legalitas lembaga telah diverifikasi dan akun resmi diangkat sebagai Nazhir.',
        });

        if (auditRepository?.logAction) {
          await auditRepository.logAction({
            actorId: actor.id,
            actorRole: actor.role,
            action: 'APPROVE_NAZHIR_APPLICATION',
            targetType: 'NAZHIR_APPLICATION',
            targetId: approved.id,
            summary: `Menyetujui pengajuan Nazhir "${approved.organizationName}" dan mengangkat akun ${approved.user?.email ?? approved.userId} sebagai Nazhir`,
          });
        }

        return formatNazhirApplicationDTO(approved);
      }

      if (!trimmedNote || trimmedNote.length < 10) {
        throw new AppError(
          400,
          'REVIEW_NOTE_REQUIRED',
          'Alasan penolakan pengajuan Nazhir wajib diisi minimal 10 karakter.'
        );
      }

      const rejected = await nazhirApplicationRepository.rejectApplication({
        applicationId: existing.id,
        reviewerId: actor.id,
        reviewNote: trimmedNote,
      });

      if (auditRepository?.logAction) {
        await auditRepository.logAction({
          actorId: actor.id,
          actorRole: actor.role,
          action: 'REJECT_NAZHIR_APPLICATION',
          targetType: 'NAZHIR_APPLICATION',
          targetId: rejected.id,
          summary: `Menolak pengajuan Nazhir "${rejected.organizationName}" dengan catatan revisi.`,
        });
      }

      return formatNazhirApplicationDTO(rejected);
    },
  };
}
