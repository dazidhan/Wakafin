import { AppError } from '../utils/response.js';
import { prismaCampaignRepository } from '../repositories/campaignRepository.js';
import { prismaDisbursementRepository } from '../repositories/disbursementRepository.js';
import { prismaNazhirApplicationRepository } from '../repositories/nazhirApplicationRepository.js';
import { prismaAuditRepository } from '../repositories/auditRepository.js';
import { uploadDocumentBuffer } from '../lib/supabase.js';
import { formatRupiahID } from '../utils/wakafFormat.js';
import { assertCampaignOwnership, UNAPPROVED_CAMPAIGN_STATUSES } from './campaignService.js';

export function maskAccountNumber(accountNumber) {
  const clean = String(accountNumber || '').replace(/\s+/g, '');
  if (clean.length <= 4) return clean || '-';
  return `${'•'.repeat(Math.max(4, clean.length - 4))}${clean.slice(-4)}`;
}

export function formatDisbursementDTO(d, { maskBank = false, publicView = false } = {}) {
  const rawAccount = d.bankAccountNumber ?? d.bank_account_number ?? '';
  const shouldMask = maskBank || publicView;
  return {
    id: d.id,
    campaign_id: d.campaignId ?? d.campaign_id,
    campaign: d.campaign
      ? {
          id: d.campaign.id,
          title: d.campaign.title,
          slug: d.campaign.slug,
          status: d.campaign.status,
          collected_amount: Number(d.campaign.collectedAmount ?? 0),
          target_amount: Number(d.campaign.targetAmount ?? 0),
        }
      : null,
    requested_by: d.requestedBy
      ? publicView
        ? {
            name: d.requestedBy.name,
            role: d.requestedBy.role,
          }
        : {
            id: d.requestedBy.id,
            name: d.requestedBy.name,
            email: shouldMask ? undefined : d.requestedBy.email,
            role: d.requestedBy.role,
          }
      : null,
    amount: Number(d.amount),
    purpose: d.purpose,
    bank_name: d.bankName ?? d.bank_name,
    bank_account_number: shouldMask ? maskAccountNumber(rawAccount) : rawAccount,
    bank_account_holder: d.bankAccountHolder ?? d.bank_account_holder,
    status: d.status,
    transfer_proof_url: d.transferProofUrl ?? d.transfer_proof_url ?? null,
    review_note: publicView ? null : (d.reviewNote ?? d.review_note ?? null),
    reviewed_by: d.reviewedBy
      ? publicView
        ? {
            name: d.reviewedBy.name,
          }
        : {
            id: d.reviewedBy.id,
            name: d.reviewedBy.name,
          }
      : null,
    reviewed_at: d.reviewedAt ?? d.reviewed_at ?? null,
    created_at: d.createdAt ?? d.created_at,
  };
}

export function createDisbursementService({
  campaignRepository = prismaCampaignRepository,
  disbursementRepository = prismaDisbursementRepository,
  nazhirApplicationRepository = prismaNazhirApplicationRepository,
  auditRepository = disbursementRepository === prismaDisbursementRepository
    ? prismaAuditRepository
    : null,
  uploadDocument = uploadDocumentBuffer,
} = {}) {
  return {
    async getPublicCampaignDisbursements(idOrSlug, actor = null) {
      const campaign = await campaignRepository.findByIdOrSlug(idOrSlug);
      if (!campaign) {
        throw new AppError(404, 'CAMPAIGN_NOT_FOUND', 'Program wakaf tidak ditemukan');
      }

      const isOwnerOrAdmin =
        actor?.role === 'SUPER_ADMIN' ||
        (actor?.role === 'NAZHIR' && campaign.createdById === actor.id);

      if (UNAPPROVED_CAMPAIGN_STATUSES.has(campaign.status) && !isOwnerOrAdmin) {
        throw new AppError(404, 'CAMPAIGN_NOT_FOUND', 'Program wakaf tidak ditemukan');
      }

      const [rows, breakdown] = await Promise.all([
        disbursementRepository.findByCampaignId(campaign.id),
        disbursementRepository.getCampaignEscrowBreakdown(campaign.id),
      ]);

      const collectedAmount = Number(campaign.collectedAmount ?? 0);
      const availableEscrow = Math.max(0, collectedAmount - breakdown.totalReserved);

      const disbursedRows = rows.filter((row) => row.status === 'DISBURSED');
      const summary = {
        collected_amount: collectedAmount,
        total_disbursed: breakdown.totalDisbursed,
        available_escrow: availableEscrow,
      };
      if (isOwnerOrAdmin) {
        summary.total_pending = breakdown.totalPending;
      }

      return {
        campaign_id: campaign.id,
        summary,
        disbursements: disbursedRows.map((row) =>
          formatDisbursementDTO(row, { maskBank: true, publicView: !isOwnerOrAdmin })
        ),
      };
    },

    async listMyDisbursements(actor, { status = 'ALL' } = {}) {
      const isSuperAdmin = actor?.role === 'SUPER_ADMIN';
      const [filtered, all] = await Promise.all([
        disbursementRepository.findForOwnerOrAdmin({
          requestedById: isSuperAdmin ? null : actor.id,
          status,
        }),
        status && status !== 'ALL'
          ? disbursementRepository.findForOwnerOrAdmin({
              requestedById: isSuperAdmin ? null : actor.id,
            })
          : null,
      ]);

      const source = all ?? filtered;
      const summary = {
        total: source.length,
        pending: source.filter((d) => d.status === 'PENDING').length,
        disbursed: source.filter((d) => d.status === 'DISBURSED').length,
        rejected: source.filter((d) => d.status === 'REJECTED').length,
        total_disbursed_amount: source
          .filter((d) => d.status === 'DISBURSED')
          .reduce((sum, d) => sum + Number(d.amount), 0),
      };

      return {
        summary,
        disbursements: filtered.map((row) => formatDisbursementDTO(row, { maskBank: false })),
      };
    },

    async requestDisbursement(campaignId, actor, payload) {
      const campaign = await campaignRepository.findById(campaignId);
      if (!campaign) {
        throw new AppError(404, 'CAMPAIGN_NOT_FOUND', 'Program wakaf tidak ditemukan.');
      }

      assertCampaignOwnership(campaign, actor);

      if (UNAPPROVED_CAMPAIGN_STATUSES.has(campaign.status)) {
        throw new AppError(
          409,
          'CAMPAIGN_NOT_APPROVED',
          'Pencairan dana belum dapat diajukan sebelum program wakaf disetujui oleh Tim Wakafin'
        );
      }

      // Resolve institutional bank account (prefer payload override or verified approved Nazhir application)
      let bankName = payload.bank_name?.trim() || '';
      let bankAccountNumber = payload.bank_account_number?.trim() || '';
      let bankAccountHolder = payload.bank_account_holder?.trim() || '';

      if (!bankName || !bankAccountNumber || !bankAccountHolder) {
        const approvedApp =
          typeof nazhirApplicationRepository?.findLatestApprovedByUserId === 'function'
            ? await nazhirApplicationRepository.findLatestApprovedByUserId(
                campaign.createdById || actor.id
              )
            : null;
        if (approvedApp) {
          bankName = bankName || approvedApp.bankName || '';
          bankAccountNumber = bankAccountNumber || approvedApp.bankAccountNumber || '';
          bankAccountHolder = bankAccountHolder || approvedApp.bankAccountHolder || '';
        }
      }

      if (!bankName || !bankAccountNumber || !bankAccountHolder) {
        throw new AppError(
          400,
          'BANK_ACCOUNT_REQUIRED',
          'Informasi rekening bank resmi lembaga (Nama Bank, No. Rekening, dan Atas Nama Lembaga) wajib diisi.'
        );
      }

      const breakdown = await disbursementRepository.getCampaignEscrowBreakdown(campaign.id);
      const collectedAmount = Number(campaign.collectedAmount ?? 0);
      const availableEscrow = Math.max(0, collectedAmount - breakdown.totalReserved);

      if (Number(payload.amount) > availableEscrow) {
        throw new AppError(
          400,
          'INSUFFICIENT_ESCROW_BALANCE',
          `Nominal pencairan (${formatRupiahID(payload.amount)}) melebihi dana siap cair yang tersedia (${formatRupiahID(availableEscrow)})`
        );
      }

      const created = await disbursementRepository.create({
        campaignId: campaign.id,
        requestedById: actor.id,
        amount: BigInt(payload.amount),
        purpose: payload.purpose.trim(),
        bankName,
        bankAccountNumber,
        bankAccountHolder,
        status: 'PENDING',
      });

      if (auditRepository?.logAction) {
        await auditRepository.logAction({
          actorId: actor.id,
          actorRole: actor.role,
          action: 'REQUEST_DISBURSEMENT',
          targetType: 'DISBURSEMENT',
          targetId: created.id,
          summary: `Mengajukan pencairan dana ${formatRupiahID(payload.amount)} untuk "${campaign.title}" ke ${bankName} a.n. ${bankAccountHolder}`,
        });
      }

      return formatDisbursementDTO(created, { maskBank: false });
    },

    async reviewDisbursement(id, actor, payload, file) {
      const existing = await disbursementRepository.findById(id);
      if (!existing) {
        throw new AppError(404, 'DISBURSEMENT_NOT_FOUND', 'Pengajuan pencairan dana tidak ditemukan.');
      }

      if (existing.status !== 'PENDING') {
        throw new AppError(
          409,
          'DISBURSEMENT_ALREADY_REVIEWED',
          'Pengajuan pencairan ini sudah diproses sebelumnya'
        );
      }

      const trimmedNote =
        typeof payload.review_note === 'string' && payload.review_note.trim()
          ? payload.review_note.trim()
          : null;

      if (payload.decision === 'DISBURSE') {
        let transferProofUrl = payload.transfer_proof_url ?? null;
        if (file) {
          transferProofUrl = await uploadDocument({
            buffer: file.buffer,
            mimetype: file.mimetype,
            folder: 'disbursements',
          });
        }

        if (!transferProofUrl) {
          throw new AppError(
            400,
            'TRANSFER_PROOF_REQUIRED',
            'Bukti transfer pencairan (JPG, PNG, WEBP, atau PDF maks. 5 MB) wajib diunggah sebelum mencairkan dana.'
          );
        }

        const disbursed = await disbursementRepository.markDisbursed({
          id: existing.id,
          reviewerId: actor.id,
          transferProofUrl,
          reviewNote:
            trimmedNote ||
            `Dana ${formatRupiahID(existing.amount)} telah dicairkan dari Rekening Penampung Wakafin ke ${existing.bankName} a.n. ${existing.bankAccountHolder}.`,
        });

        if (auditRepository?.logAction) {
          await auditRepository.logAction({
            actorId: actor.id,
            actorRole: actor.role,
            action: 'APPROVE_DISBURSEMENT',
            targetType: 'DISBURSEMENT',
            targetId: disbursed.id,
            summary: `Mencairkan dana ${formatRupiahID(disbursed.amount)} untuk "${disbursed.campaign?.title ?? disbursed.campaignId}" ke ${disbursed.bankName} (${maskAccountNumber(disbursed.bankAccountNumber)}) beserta bukti transfer`,
          });
        }

        return formatDisbursementDTO(disbursed, { maskBank: false });
      }

      if (!trimmedNote || trimmedNote.length < 10) {
        throw new AppError(
          400,
          'REVIEW_NOTE_REQUIRED',
          'Alasan penolakan pencairan wajib diisi minimal 10 karakter.'
        );
      }

      const rejected = await disbursementRepository.markRejected({
        id: existing.id,
        reviewerId: actor.id,
        reviewNote: trimmedNote,
      });

      if (auditRepository?.logAction) {
        await auditRepository.logAction({
          actorId: actor.id,
          actorRole: actor.role,
          action: 'REJECT_DISBURSEMENT',
          targetType: 'DISBURSEMENT',
          targetId: rejected.id,
          summary: `Menolak pengajuan pencairan ${formatRupiahID(rejected.amount)} pada "${rejected.campaign?.title ?? rejected.campaignId}" dengan catatan revisi.`,
        });
      }

      return formatDisbursementDTO(rejected, { maskBank: false });
    },
  };
}
