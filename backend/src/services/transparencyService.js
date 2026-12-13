import { AppError } from '../utils/response.js';
import { prismaCampaignRepository } from '../repositories/campaignRepository.js';
import { prismaTransparencyRepository } from '../repositories/transparencyRepository.js';
import { prismaAuditRepository } from '../repositories/auditRepository.js';
import { uploadImageBuffer } from '../lib/supabase.js';
import {
  formatCampaignDTO,
  formatNazhirIdentity,
  assertCampaignOwnership,
  UNAPPROVED_CAMPAIGN_STATUSES,
} from './campaignService.js';
import { formatRupiahID } from '../utils/wakafFormat.js';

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

const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
];

function getWeekBucket(dt) {
  const utc = new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate()));
  const day = utc.getUTCDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const start = new Date(utc);
  start.setUTCDate(utc.getUTCDate() + diffToMonday);
  const end = new Date(start);
  end.setUTCDate(start.getUTCDate() + 6);

  const weekKey = start.toISOString().slice(0, 10);
  const startMonth = SHORT_MONTHS[start.getUTCMonth()];
  const endMonth = SHORT_MONTHS[end.getUTCMonth()];
  const label =
    startMonth === endMonth
      ? `${start.getUTCDate()}–${end.getUTCDate()} ${startMonth}`
      : `${start.getUTCDate()} ${startMonth}–${end.getUTCDate()} ${endMonth}`;
  return { weekKey, label };
}

function aggregateDonationAnalytics(settledDonations) {
  let totalAmount = 0;
  const dailyMap = new Map();
  const weeklyMap = new Map();
  const provinceMap = new Map();
  const cityMap = new Map();
  const uniqueWakifIds = new Set();

  for (const d of settledDonations) {
    const amount = Number(d.amount);
    totalAmount += amount;
    if (d.userId) uniqueWakifIds.add(d.userId);

    const dt = new Date(d.paidAt ?? d.createdAt);
    const dateKey = dt.toISOString().slice(0, 10);
    const prevDay = dailyMap.get(dateKey) || { date: dateKey, amount: 0, transactions: 0 };
    prevDay.amount += amount;
    prevDay.transactions += 1;
    dailyMap.set(dateKey, prevDay);

    const { weekKey, label } = getWeekBucket(dt);
    const prevWeek = weeklyMap.get(weekKey) || {
      week_key: weekKey,
      label,
      amount: 0,
      transactions: 0,
    };
    prevWeek.amount += amount;
    prevWeek.transactions += 1;
    weeklyMap.set(weekKey, prevWeek);

    const provinceLabel = d.user?.province || d.user?.city || 'Tidak Diketahui';
    const prevProv = provinceMap.get(provinceLabel) || {
      region: provinceLabel,
      total_amount: 0,
      wakif_transactions: 0,
    };
    prevProv.total_amount += amount;
    prevProv.wakif_transactions += 1;
    provinceMap.set(provinceLabel, prevProv);

    const cityLabel = d.user?.city || d.user?.province || 'Tidak Diketahui';
    const prevCity = cityMap.get(cityLabel) || {
      region: cityLabel,
      total_amount: 0,
      wakif_transactions: 0,
    };
    prevCity.total_amount += amount;
    prevCity.wakif_transactions += 1;
    cityMap.set(cityLabel, prevCity);
  }

  const dailyTrend = Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date));
  const weeklyTrend = Array.from(weeklyMap.values()).sort((a, b) =>
    a.week_key.localeCompare(b.week_key)
  );
  const topProvinces = Array.from(provinceMap.values())
    .sort((a, b) => b.total_amount - a.total_amount)
    .slice(0, 5);
  const topCities = Array.from(cityMap.values())
    .sort((a, b) => b.total_amount - a.total_amount)
    .slice(0, 5);

  const totalTransactions = settledDonations.length;
  const averageDonation = totalTransactions > 0 ? Math.round(totalAmount / totalTransactions) : 0;

  return {
    totalAmount,
    totalTransactions,
    averageDonation,
    uniqueWakifCount: uniqueWakifIds.size,
    dailyTrend,
    weeklyTrend,
    topProvinces,
    topCities,
  };
}

export function createTransparencyService({
  campaignRepository = prismaCampaignRepository,
  transparencyRepository = prismaTransparencyRepository,
  auditRepository = transparencyRepository === prismaTransparencyRepository
    ? prismaAuditRepository
    : null,
  uploadImage = uploadImageBuffer,
} = {}) {
  async function resolveCampaign(idOrSlug, actor = null) {
    const campaign = await campaignRepository.findByIdOrSlug(idOrSlug);
    if (!campaign) {
      throw new AppError(404, 'CAMPAIGN_NOT_FOUND', 'Program wakaf tidak ditemukan');
    }

    if (UNAPPROVED_CAMPAIGN_STATUSES.has(campaign.status)) {
      const canPreview =
        actor?.role === 'SUPER_ADMIN' ||
        (actor?.role === 'NAZHIR' && campaign.createdById === actor.id);
      if (!canPreview) {
        throw new AppError(404, 'CAMPAIGN_NOT_FOUND', 'Program wakaf tidak ditemukan');
      }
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
          'Sertifikat Ikrar Wakaf tidak ditemukan atau kode tidak valid'
        );
      }

      const campaign = cert.donation?.campaign;
      const nazhir = campaign ? formatNazhirIdentity(campaign.createdBy) : null;
      return {
        valid: true,
        certificate_code: cert.certificateCode ?? cert.certificate_code,
        wakif_name: cert.wakifName ?? cert.wakif_name,
        amount: Number(cert.amount),
        package_qty: cert.packageQty !== undefined ? cert.packageQty : (cert.package_qty ?? null),
        package_label:
          cert.packageLabel ??
          cert.package_label ??
          cert.donation?.packageLabel ??
          cert.donation?.package_label ??
          null,
        issued_at: cert.issuedAt ?? cert.issued_at,
        campaign: campaign
          ? {
              id: campaign.id,
              title: campaign.title,
              slug: campaign.slug,
              unit_name: campaign.unitName ?? campaign.unit_name,
              unit_price:
                campaign.unitPrice !== undefined
                  ? Number(campaign.unitPrice)
                  : campaign.unit_price !== undefined
                    ? Number(campaign.unit_price)
                    : null,
              status: campaign.status,
              nazhir_contact: campaign.nazhirContact ?? campaign.nazhir_contact,
              nazhir_name: nazhir?.organization_name ?? 'Nazhir Amanah Nusantara',
              nazhir,
            }
          : null,
      };
    },

    async getPrivateCertificate(code, actor) {
      const normalized = String(code || '').trim().toUpperCase();
      const cert = await transparencyRepository.findCertificateByCode(normalized);
      if (!cert) {
        throw new AppError(
          404,
          'CERTIFICATE_NOT_FOUND',
          'Sertifikat Ikrar Wakaf tidak ditemukan atau kode tidak valid'
        );
      }

      const ownerId = cert.donation?.userId ?? cert.donation?.user_id ?? null;
      const isAllowed = actor?.role === 'SUPER_ADMIN' || (ownerId && ownerId === actor?.id);
      if (!isAllowed) {
        throw new AppError(
          403,
          'FORBIDDEN_RESOURCE',
          'Anda tidak memiliki izin untuk mencetak sertifikat ini'
        );
      }

      const campaign = cert.donation?.campaign;
      const nazhir = campaign ? formatNazhirIdentity(campaign.createdBy) : null;
      return {
        valid: true,
        certificate_code: cert.certificateCode ?? cert.certificate_code,
        wakif_name: cert.wakifName ?? cert.wakif_name,
        amount: Number(cert.amount),
        package_qty: cert.packageQty !== undefined ? cert.packageQty : (cert.package_qty ?? null),
        package_label:
          cert.packageLabel ??
          cert.package_label ??
          cert.donation?.packageLabel ??
          cert.donation?.package_label ??
          null,
        issued_at: cert.issuedAt ?? cert.issued_at,
        order_id: cert.donation?.orderId ?? cert.donation?.order_id ?? null,
        campaign: campaign
          ? {
              id: campaign.id,
              title: campaign.title,
              slug: campaign.slug,
              unit_name: campaign.unitName ?? campaign.unit_name,
              unit_price:
                campaign.unitPrice !== undefined
                  ? Number(campaign.unitPrice)
                  : campaign.unit_price !== undefined
                    ? Number(campaign.unit_price)
                    : null,
              status: campaign.status,
              nazhir_contact: campaign.nazhirContact ?? campaign.nazhir_contact,
              nazhir_name: nazhir?.organization_name ?? 'Nazhir Amanah Nusantara',
              nazhir,
            }
          : null,
      };
    },

    async getCampaignLedger(idOrSlug, type = 'ALL', actor = null) {
      const campaign = await resolveCampaign(idOrSlug, actor);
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

    async recordExpense(campaignId, payload, file, actor = null) {
      const campaign = await campaignRepository.findById(campaignId);
      if (!campaign) {
        throw new AppError(404, 'CAMPAIGN_NOT_FOUND', 'Program wakaf tidak ditemukan.');
      }

      assertCampaignOwnership(campaign, actor);

      if (UNAPPROVED_CAMPAIGN_STATUSES.has(campaign.status)) {
        throw new AppError(
          409,
          'CAMPAIGN_NOT_APPROVED',
          'Pengeluaran dana belum dapat dicatat sebelum program wakaf disetujui oleh Tim Wakafin'
        );
      }

      const totals = await transparencyRepository.getCampaignLedgerTotals(campaign.id);
      if (Number(payload.amount) > totals.saldoTersisa) {
        throw new AppError(
          400,
          'INSUFFICIENT_LEDGER_BALANCE',
          `Nominal pengeluaran (${formatRupiahID(payload.amount)}) melebihi saldo kas tersedia (${formatRupiahID(totals.saldoTersisa)})`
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

      if (actor && auditRepository?.logAction) {
        await auditRepository.logAction({
          actorId: actor.id,
          actorRole: actor.role,
          action: 'RECORD_EXPENSE',
          targetType: 'LEDGER',
          targetId: campaign.id,
          summary: `Mencatat pengeluaran ${formatRupiahID(payload.amount)} pada "${campaign.title}".`,
        });
      }

      return formatLedgerEntryDTO(created);
    },

    async getCampaignMilestones(idOrSlug, actor = null) {
      const campaign = await resolveCampaign(idOrSlug, actor);
      const milestones = await transparencyRepository.findMilestonesByCampaign(campaign.id);
      return {
        campaign_id: campaign.id,
        campaign_status: campaign.status,
        closure_note: campaign.closureNote ?? campaign.closure_note ?? null,
        milestones: milestones.map(formatMilestoneDTO),
      };
    },

    async addMilestone(campaignId, payload, file, actor = null) {
      const campaign = await campaignRepository.findById(campaignId);
      if (!campaign) {
        throw new AppError(404, 'CAMPAIGN_NOT_FOUND', 'Program wakaf tidak ditemukan.');
      }

      assertCampaignOwnership(campaign, actor);

      if (UNAPPROVED_CAMPAIGN_STATUSES.has(campaign.status)) {
        throw new AppError(
          409,
          'CAMPAIGN_NOT_APPROVED',
          'Laporan perkembangan aset belum dapat diterbitkan sebelum program wakaf disetujui oleh Tim Wakafin'
        );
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

    async updateCampaignStatus(campaignId, payload, actor = null) {
      const campaign = await campaignRepository.findById(campaignId);
      if (!campaign) {
        throw new AppError(404, 'CAMPAIGN_NOT_FOUND', 'Program wakaf tidak ditemukan.');
      }

      assertCampaignOwnership(campaign, actor);

      if (UNAPPROVED_CAMPAIGN_STATUSES.has(campaign.status)) {
        throw new AppError(
          409,
          'CAMPAIGN_NOT_APPROVED',
          'Status program belum dapat diubah sebelum disetujui oleh Tim Wakafin'
        );
      }

      if (payload.action === 'EXTEND_DEADLINE') {
        if (campaign.status !== 'PENGGALANGAN') {
          throw new AppError(
            409,
            'INVALID_STATUS_TRANSITION',
            'Hanya program yang sedang berjalan yang batas waktunya dapat diperpanjang'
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
          'Menutup program sebelum target 100% wajib mengisi Catatan Penyesuaian Aset minimal 15 karakter'
        );
      }

      const { campaign: closedCampaign, milestone } =
        await transparencyRepository.closeCampaignWithAuditMilestone({
          campaignId: campaign.id,
          closureNote: note || 'Target penggalangan terpenuhi dan program ditutup resmi oleh Nazhir.',
        });

      if (actor && auditRepository?.logAction) {
        await auditRepository.logAction({
          actorId: actor.id,
          actorRole: actor.role,
          action: 'CLOSE_CAMPAIGN',
          targetType: 'CAMPAIGN',
          targetId: campaign.id,
          summary: `Menutup program "${campaign.title}" (${collected < target ? 'sebelum 100% dengan catatan penyesuaian' : 'target terpenuhi'}).`,
        });
      }

      return {
        campaign: formatCampaignDTO(closedCampaign),
        milestone: formatMilestoneDTO(milestone),
      };
    },

    async getAnalyticsSummary(actor = null) {
      const scopeCreatedById = actor?.role === 'NAZHIR' ? actor.id : null;
      const [settledDonations, campaignOverview] = await Promise.all([
        transparencyRepository.findAllSettledDonationsForAnalytics({
          createdById: scopeCreatedById,
        }),
        transparencyRepository.findAnalyticsCampaignOverview
          ? transparencyRepository.findAnalyticsCampaignOverview({
              createdById: scopeCreatedById,
            })
          : Promise.resolve([]),
      ]);

      const agg = aggregateDonationAnalytics(settledDonations);

      const campaignPerformance = campaignOverview.map((c) => {
        const target = Number(c.targetAmount || 0);
        const collected = Number(c.collectedAmount || 0);
        const disbursed = Number(c.disbursedAmount || 0);
        const progressPercent = target > 0 ? Math.min(100, Math.round((collected / target) * 100)) : 0;
        return {
          id: c.id,
          title: c.title,
          slug: c.slug,
          status: c.status,
          target_amount: target,
          collected_amount: collected,
          disbursed_amount: disbursed,
          progress_percent: progressPercent,
        };
      });

      const totalDisbursed = campaignPerformance.reduce((sum, c) => sum + c.disbursed_amount, 0);

      return {
        total_settled_amount: agg.totalAmount,
        total_settled_transactions: agg.totalTransactions,
        kpi: {
          total_settled_amount: agg.totalAmount,
          total_settled_transactions: agg.totalTransactions,
          average_donation_amount: agg.averageDonation,
          total_disbursed_amount: totalDisbursed,
          cash_balance: Math.max(0, agg.totalAmount - totalDisbursed),
          unique_wakif_count: agg.uniqueWakifCount,
          total_campaigns: campaignPerformance.length,
        },
        daily_trend: agg.dailyTrend,
        weekly_trend: agg.weeklyTrend,
        top_regions: agg.topProvinces,
        top_provinces: agg.topProvinces,
        top_cities: agg.topCities,
        campaign_performance: campaignPerformance,
      };
    },

    async getCampaignAnalytics(idOrSlug, actor = null) {
      const campaign = await resolveCampaign(idOrSlug, actor);
      const [settledDonations, ledgerTotals] = await Promise.all([
        transparencyRepository.findSettledDonationsByCampaignForAnalytics(campaign.id),
        transparencyRepository.getCampaignLedgerTotals(campaign.id),
      ]);

      const agg = aggregateDonationAnalytics(settledDonations);
      const targetAmount = Number(campaign.targetAmount ?? campaign.target_amount ?? 0);
      const collectedAmount = Number(campaign.collectedAmount ?? campaign.collected_amount ?? 0);
      const remainingAmount = Math.max(0, targetAmount - collectedAmount);
      const progressPercent =
        targetAmount > 0 ? Math.min(100, Math.round((collectedAmount / targetAmount) * 100)) : 0;
      const totalDisbursed = Number(ledgerTotals.totalKeluar || 0);
      const cashBalance = Math.max(0, agg.totalAmount - totalDisbursed);

      return {
        campaign: {
          id: campaign.id,
          title: campaign.title,
          slug: campaign.slug,
          status: campaign.status,
          target_amount: targetAmount,
          collected_amount: collectedAmount,
          unit_name: campaign.unitName ?? campaign.unit_name,
          unit_price: Number(campaign.unitPrice ?? campaign.unit_price ?? 0),
          progress_percent: progressPercent,
        },
        kpi: {
          total_settled_amount: agg.totalAmount,
          total_settled_transactions: agg.totalTransactions,
          average_donation_amount: agg.averageDonation,
          total_disbursed_amount: totalDisbursed,
          cash_balance: cashBalance,
          unique_wakif_count: agg.uniqueWakifCount,
          target_amount: targetAmount,
          remaining_amount: remainingAmount,
        },
        daily_trend: agg.dailyTrend,
        weekly_trend: agg.weeklyTrend,
        top_provinces: agg.topProvinces,
        top_cities: agg.topCities,
        fund_breakdown: [
          { label: 'Target', amount: targetAmount },
          { label: 'Terkumpul', amount: collectedAmount },
          { label: 'Tersalurkan', amount: totalDisbursed },
          { label: 'Saldo Kas', amount: cashBalance },
        ],
      };
    },
  };
}
