import { AppError } from '../utils/response.js';
import { prismaCampaignRepository } from '../repositories/campaignRepository.js';
import { prismaTransparencyRepository } from '../repositories/transparencyRepository.js';
import { uploadImageBuffer } from '../lib/supabase.js';
import { formatCampaignDTO } from './campaignService.js';

function formatLedgerEntryDTO(e) {
  return {
    id: e.id,
    campaign_id: e.campaignId ?? e.campaign_id,
    donation_id: e.donationId ?? e.donation_id ?? null,
    type: e.type,
    amount: Number(e.amount),
    description: e.description,
    receipt_url: e.receiptUrl ?? e.receipt_url ?? null,
    created_at: e.createdAt ?? e.created_at,
  };
}

function formatMilestoneDTO(m) {
  return {
    id: m.id,
    campaign_id: m.campaignId ?? m.campaign_id,
    phase: m.phase,
    title: m.title,
    description: m.description,
    photo_url: m.photoUrl ?? m.photo_url ?? null,
    created_at: m.createdAt ?? m.created_at,
  };
}

export function createTransparencyService({
  campaignRepository = prismaCampaignRepository,
  transparencyRepository = prismaTransparencyRepository,
  uploadImage = uploadImageBuffer,
} = {}) {
  async function resolveCampaign(idOrSlug) {
    const campaign = await campaignRepository.findByIdOrSlug(idOrSlug);
    if (!campaign) {
      throw new AppError(404, 'CAMPAIGN_NOT_FOUND', 'Program wakaf tidak ditemukan.');
    }
    return campaign;
  }

  return {
    async verifyCertificate(code) {
      const normalized = String(code || '').trim().toUpperCase();
      const cert = await transparencyRepository.findCertificateByCode(normalized);
      if (!cert) {
        throw new AppError(
          404,
          'CERTIFICATE_NOT_FOUND',
          'Sertifikat Ikrar Wakaf tidak ditemukan atau kode tidak valid.'
        );
      }

      const campaign = cert.donation?.campaign;
      return {
        valid: true,
        certificate_code: cert.certificateCode ?? cert.certificate_code,
        wakif_name: cert.wakifName ?? cert.wakif_name,
        amount: Number(cert.amount),
        package_qty: cert.packageQty ?? cert.package_qty,
        issued_at: cert.issuedAt ?? cert.issued_at,
        order_id: cert.donation?.orderId ?? cert.donation?.order_id ?? null,
        campaign: campaign
          ? {
              id: campaign.id,
              title: campaign.title,
              slug: campaign.slug,
              unit_name: campaign.unitName ?? campaign.unit_name,
              status: campaign.status,
              nazhir_contact: campaign.nazhirContact ?? campaign.nazhir_contact,
            }
          : null,
      };
    },

    async getCampaignLedger(idOrSlug, type = 'ALL') {
      const campaign = await resolveCampaign(idOrSlug);
      const [entries, totals] = await Promise.all([
        transparencyRepository.findLedgerByCampaign(campaign.id, type),
        transparencyRepository.getCampaignLedgerTotals(campaign.id),
      ]);

      return {
        campaign_id: campaign.id,
        summary: {
          total_masuk: totals.totalMasuk,
          total_keluar: totals.totalKeluar,
          saldo_tersisa: totals.saldoTersisa,
        },
        entries: entries.map(formatLedgerEntryDTO),
      };
    },

    async recordExpense(campaignId, payload, file) {
      const campaign = await campaignRepository.findById(campaignId);
      if (!campaign) {
        throw new AppError(404, 'CAMPAIGN_NOT_FOUND', 'Program wakaf tidak ditemukan.');
      }

      const totals = await transparencyRepository.getCampaignLedgerTotals(campaign.id);
      if (Number(payload.amount) > totals.saldoTersisa) {
        throw new AppError(
          400,
          'INSUFFICIENT_LEDGER_BALANCE',
          `Nominal pengeluaran (${payload.amount}) melebihi saldo kas tersedia (${totals.saldoTersisa}).`
        );
      }

      let receiptUrl = payload.receipt_url ?? null;
      if (file) {
        receiptUrl = await uploadImage({
          buffer: file.buffer,
          mimetype: file.mimetype,
          folder: 'receipts',
        });
      }

      if (!receiptUrl) {
        throw new AppError(
          400,
          'RECEIPT_REQUIRED',
          'Foto nota/kuitansi wajib dilampirkan untuk setiap pencatatan pengeluaran.'
        );
      }

      const created = await transparencyRepository.createExpenseEntry({
        campaignId: campaign.id,
        amount: payload.amount,
        description: payload.description,
        receiptUrl,
      });

      return formatLedgerEntryDTO(created);
    },

    async getCampaignMilestones(idOrSlug) {
      const campaign = await resolveCampaign(idOrSlug);
      const milestones = await transparencyRepository.findMilestonesByCampaign(campaign.id);
      return {
        campaign_id: campaign.id,
        campaign_status: campaign.status,
        closure_note: campaign.closureNote ?? campaign.closure_note ?? null,
        milestones: milestones.map(formatMilestoneDTO),
      };
    },

    async addMilestone(campaignId, payload, file) {
      const campaign = await campaignRepository.findById(campaignId);
      if (!campaign) {
        throw new AppError(404, 'CAMPAIGN_NOT_FOUND', 'Program wakaf tidak ditemukan.');
      }

      let photoUrl = payload.photo_url ?? null;
      if (file) {
        photoUrl = await uploadImage({
          buffer: file.buffer,
          mimetype: file.mimetype,
          folder: 'milestones',
        });
      }

      const created = await transparencyRepository.createMilestoneAndSyncCampaign({
        campaignId: campaign.id,
        phase: payload.phase,
        title: payload.title,
        description: payload.description,
        photoUrl,
      });

      return formatMilestoneDTO(created);
    },

    async updateCampaignStatus(campaignId, payload) {
      const campaign = await campaignRepository.findById(campaignId);
      if (!campaign) {
        throw new AppError(404, 'CAMPAIGN_NOT_FOUND', 'Program wakaf tidak ditemukan.');
      }

      if (payload.action === 'EXTEND_DEADLINE') {
        if (campaign.status !== 'PENGGALANGAN') {
          throw new AppError(
            409,
            'INVALID_STATUS_TRANSITION',
            'Hanya program berstatus PENGGALANGAN yang tenggat waktunya dapat diperpanjang.'
          );
        }
        const nextDate = new Date(payload.new_deadline);
        if (nextDate.getTime() <= Date.now()) {
          throw new AppError(
            400,
            'INVALID_DEADLINE',
            'Tanggal tenggat baru harus lebih besar dari waktu saat ini.'
          );
        }
        const updated = await campaignRepository.update(campaign.id, { deadline: nextDate });
        return { campaign: formatCampaignDTO(updated), milestone: null };
      }

      // CLOSE_CAMPAIGN — T8: wajib closure_note bila collected < target
      const collected = BigInt(campaign.collectedAmount);
      const target = BigInt(campaign.targetAmount);
      const note = (payload.closure_note || '').trim();

      if (collected < target && note.length < 15) {
        throw new AppError(
          400,
          'CLOSURE_NOTE_REQUIRED',
          'Menutup kampanye sebelum target 100% wajib mengisi Catatan Penyesuaian Aset / Pengalihan Wakaf minimal 15 karakter.'
        );
      }

      const { campaign: closedCampaign, milestone } =
        await transparencyRepository.closeCampaignWithAuditMilestone({
          campaignId: campaign.id,
          closureNote: note || 'Target penggalangan terpenuhi dan program ditutup resmi oleh Nazhir.',
        });

      return {
        campaign: formatCampaignDTO(closedCampaign),
        milestone: formatMilestoneDTO(milestone),
      };
    },

    async getAnalyticsSummary() {
      const settledDonations =
        await transparencyRepository.findAllSettledDonationsForAnalytics();

      let totalAmount = 0;
      const dailyMap = new Map();
      const regionMap = new Map();

      for (const d of settledDonations) {
        const amount = Number(d.amount);
        totalAmount += amount;

        const dt = new Date(d.paidAt ?? d.createdAt);
        const dateKey = dt.toISOString().slice(0, 10);
        dailyMap.set(dateKey, (dailyMap.get(dateKey) || 0) + amount);

        const regionLabel = d.user?.province || d.user?.city || 'Tidak Diketahui';
        const prevRegion = regionMap.get(regionLabel) || {
          region: regionLabel,
          total_amount: 0,
          wakif_transactions: 0,
        };
        prevRegion.total_amount += amount;
        prevRegion.wakif_transactions += 1;
        regionMap.set(regionLabel, prevRegion);
      }

      const dailyTrend = Array.from(dailyMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, amount]) => ({ date, amount }));

      const topRegions = Array.from(regionMap.values())
        .sort((a, b) => b.total_amount - a.total_amount)
        .slice(0, 5);

      return {
        total_settled_amount: totalAmount,
        total_settled_transactions: settledDonations.length,
        daily_trend: dailyTrend,
        top_regions: topRegions,
      };
    },
  };
}
