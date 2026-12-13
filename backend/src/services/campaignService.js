import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { AppError } from '../utils/response.js';
import {
  prismaCampaignRepository,
  PUBLIC_CAMPAIGN_STATUSES,
} from '../repositories/campaignRepository.js';
import { prismaAuditRepository } from '../repositories/auditRepository.js';
import { uploadImageBuffer } from '../lib/supabase.js';

export const UNAPPROVED_CAMPAIGN_STATUSES = new Set(['MENUNGGU_PERSETUJUAN', 'DITOLAK']);

function slugify(text) {
  const base = text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 180);
  return base || 'program-wakaf';
}

export function formatNazhirIdentity(createdBy) {
  if (!createdBy) {
    return {
      id: null,
      name: 'Nazhir Amanah Nusantara',
      organization_name: 'Nazhir Amanah Nusantara',
      organization_type: 'LEMBAGA_WAKAF',
      is_verified: true,
    };
  }

  const approvedApp = Array.isArray(createdBy.nazhirApplications)
    ? createdBy.nazhirApplications[0]
    : null;

  return {
    id: createdBy.id ?? null,
    name: createdBy.name ?? 'Nazhir Wakafin',
    organization_name: approvedApp?.organizationName || createdBy.name || 'Nazhir Wakafin',
    organization_type:
      approvedApp?.organizationType ||
      (createdBy.role === 'SUPER_ADMIN' ? 'PLATFORM_PUSAT' : 'LEMBAGA_WAKAF'),
    is_verified: true,
  };
}

export function assertCampaignOwnership(campaign, actor) {
  if (!actor) {
    throw new AppError(401, 'UNAUTHORIZED', 'Autentikasi diperlukan untuk mengelola program wakaf');
  }
  if (actor.role === 'SUPER_ADMIN') return;
  if (actor.role === 'NAZHIR' && campaign.createdById === actor.id) return;
  throw new AppError(
    403,
    'FORBIDDEN_CAMPAIGN_OWNER',
    'Anda hanya dapat mengelola program wakaf yang dibuat oleh lembaga Nazhir Anda sendiri'
  );
}

export function normalizeUnitPackages(campaign) {
  const raw = campaign?.unitPackages ?? campaign?.unit_packages;
  if (Array.isArray(raw) && raw.length > 0) {
    return raw.slice(0, 4).map((pkg, idx) => ({
      id: pkg.id || `pkg-${idx + 1}`,
      name: String(pkg.name || '').trim(),
      price: Number(pkg.price || 0),
    }));
  }
  const fallbackName = campaign?.unitName ?? campaign?.unit_name ?? 'Paket Wakaf';
  const fallbackPrice = Number(campaign?.unitPrice ?? campaign?.unit_price ?? 0);
  return [{ id: 'pkg-1', name: fallbackName, price: fallbackPrice }];
}

export function formatCampaignDTO(campaign, { includeInternal = false } = {}) {
  const target = Number(campaign.targetAmount ?? campaign.target_amount ?? 0);
  const collected = Number(campaign.collectedAmount ?? campaign.collected_amount ?? 0);
  const sisaTarget = Math.max(0, target - collected);
  const unitPackages = normalizeUnitPackages(campaign);

  const dto = {
    id: campaign.id,
    title: campaign.title,
    slug: campaign.slug,
    description: campaign.description,
    banner_url: campaign.bannerUrl ?? campaign.banner_url,
    target_amount: target,
    collected_amount: collected,
    sisa_target: sisaTarget,
    unit_name: campaign.unitName ?? campaign.unit_name,
    unit_price: Number(campaign.unitPrice ?? campaign.unit_price ?? 0),
    unit_packages: unitPackages,
    status: campaign.status,
    deadline: campaign.deadline,
    closure_note: campaign.closureNote ?? campaign.closure_note ?? null,
    nazhir_contact: campaign.nazhirContact ?? campaign.nazhir_contact,
    location_name: campaign.locationName ?? campaign.location_name ?? null,
    latitude:
      campaign.latitude !== undefined && campaign.latitude !== null
        ? Number(campaign.latitude)
        : null,
    longitude:
      campaign.longitude !== undefined && campaign.longitude !== null
        ? Number(campaign.longitude)
        : null,
    nazhir: formatNazhirIdentity(campaign.createdBy),
    created_at: campaign.createdAt ?? campaign.created_at,
  };

  if (includeInternal) {
    dto.created_by_id = campaign.createdById ?? campaign.created_by_id ?? null;
    dto.review_note = campaign.reviewNote ?? campaign.review_note ?? null;
    dto.reviewed_at = campaign.reviewedAt ?? campaign.reviewed_at ?? null;
  }

  if (campaign._count?.donations !== undefined) {
    dto.wakif_count = campaign._count.donations;
  }

  if (Array.isArray(campaign.donations)) {
    dto.wakif_count = campaign.donations.length;
    dto.recent_donors = campaign.donations.map((d) => {
      const isAnon = Boolean(d.isAnonymous ?? d.is_anonymous);
      return {
        id: d.id,
        display_name: isAnon ? 'Hamba Allah' : d.user?.name || 'Wakif',
        city: isAnon ? null : d.user?.city || null,
        province: isAnon ? null : d.user?.province || null,
        package_qty: d.packageQty,
        package_label: d.packageLabel ?? d.package_label ?? null,
        amount: Number(d.amount),
        prayer_note: d.prayerNote ?? d.prayer_note ?? null,
        paid_at: d.paidAt ?? d.createdAt,
      };
    });
  }

  return dto;
}

export function createCampaignService({
  campaignRepository = prismaCampaignRepository,
  auditRepository = campaignRepository === prismaCampaignRepository ? prismaAuditRepository : null,
  uploadImage = uploadImageBuffer,
} = {}) {
  return {
    async listCampaigns({ status } = {}) {
      const campaigns = await campaignRepository.findAll({ status });
      return campaigns
        .filter((c) => PUBLIC_CAMPAIGN_STATUSES.includes(c.status))
        .map((c) => formatCampaignDTO(c, { includeInternal: false }));
    },

    async listMyCampaigns(actor, { status } = {}) {
      const isSuperAdmin = actor?.role === 'SUPER_ADMIN';
      const campaigns =
        typeof campaignRepository.findForOwnerOrAdmin === 'function'
          ? await campaignRepository.findForOwnerOrAdmin({
              createdById: isSuperAdmin ? null : actor.id,
              status,
            })
          : await campaignRepository.findAll({ status: status === 'ALL' ? undefined : status });

      const filtered = isSuperAdmin
        ? campaigns
        : campaigns.filter((c) => c.createdById === actor.id);

      return filtered.map((c) => formatCampaignDTO(c, { includeInternal: true }));
    },

    async listPublicPrayers({ limit = 6 } = {}) {
      if (typeof campaignRepository.findPublicPrayers !== 'function') {
        return [];
      }
      const rows = await campaignRepository.findPublicPrayers({ limit });
      return rows
        .filter((d) => typeof (d.prayerNote ?? d.prayer_note) === 'string' && (d.prayerNote ?? d.prayer_note).trim().length > 0)
        .map((d) => {
          const isAnon = Boolean(d.isAnonymous ?? d.is_anonymous);
          return {
            id: d.id,
            wakif_name: isAnon ? 'Hamba Allah' : d.user?.name || 'Wakif',
            city: isAnon ? null : d.user?.city || null,
            province: isAnon ? null : d.user?.province || null,
            campaign_title: d.campaign?.title || 'Program Wakaf',
            campaign_slug: d.campaign?.slug || null,
            prayer_note: (d.prayerNote ?? d.prayer_note).trim(),
            paid_at: d.paidAt ?? d.paid_at ?? d.createdAt ?? null,
          };
        });
    },

    async getCampaignDetail(idOrSlug, actor = null) {
      const campaign = await campaignRepository.findByIdOrSlug(idOrSlug);
      if (!campaign) {
        throw new AppError(404, 'CAMPAIGN_NOT_FOUND', 'Program wakaf tidak ditemukan.');
      }

      const isOwnerOrAdmin =
        actor?.role === 'SUPER_ADMIN' ||
        (actor?.role === 'NAZHIR' && campaign.createdById === actor.id);

      if (UNAPPROVED_CAMPAIGN_STATUSES.has(campaign.status) && !isOwnerOrAdmin) {
        throw new AppError(404, 'CAMPAIGN_NOT_FOUND', 'Program wakaf tidak ditemukan.');
      }

      return formatCampaignDTO(campaign, { includeInternal: isOwnerOrAdmin });
    },

    async createCampaign(payload, file, actor = null) {
      let bannerUrl = payload.banner_url;
      if (file) {
        bannerUrl = await uploadImage({
          buffer: file.buffer,
          mimetype: file.mimetype,
          folder: 'banners',
        });
      }
      if (!bannerUrl) {
        const storageBase = (
          env.SUPABASE_URL || 'https://wrkmcwwjekbycyehqyux.supabase.co'
        ).replace(/\/+$/, '');
        const bucket = env.SUPABASE_BUCKET || 'wakafin-assets';
        bannerUrl = `${storageBase}/storage/v1/object/public/${bucket}/demo/banner-masjid-courtyard.jpg`;
      }

      let slug = slugify(payload.title);
      const existingSlug = await campaignRepository.findBySlug(slug);
      if (existingSlug) {
        slug = `${slug}-${crypto.randomBytes(3).toString('hex')}`;
      }

      const isSuperAdmin = actor?.role === 'SUPER_ADMIN';
      const initialStatus = isSuperAdmin ? 'PENGGALANGAN' : 'MENUNGGU_PERSETUJUAN';

      const normalizedPackages =
        Array.isArray(payload.unit_packages) && payload.unit_packages.length > 0
          ? payload.unit_packages.slice(0, 4).map((pkg, idx) => ({
              id: pkg.id || `pkg-${idx + 1}`,
              name: pkg.name.trim(),
              price: Number(pkg.price),
            }))
          : [
              {
                id: 'pkg-1',
                name: payload.unit_name.trim(),
                price: Number(payload.unit_price),
              },
            ];

      const primaryPkg = normalizedPackages[0];

      const created = await campaignRepository.create({
        title: payload.title,
        slug,
        description: payload.description,
        bannerUrl,
        targetAmount: BigInt(payload.target_amount),
        collectedAmount: BigInt(0),
        unitName: primaryPkg.name,
        unitPrice: BigInt(primaryPkg.price),
        unitPackages: normalizedPackages,
        status: initialStatus,
        deadline: new Date(payload.deadline),
        nazhirContact: payload.nazhir_contact,
        locationName: payload.location_name ?? null,
        latitude: payload.latitude ?? null,
        longitude: payload.longitude ?? null,
        createdById: actor?.id ?? null,
        reviewNote: null,
        reviewedById: isSuperAdmin ? actor.id : null,
        reviewedAt: isSuperAdmin ? new Date() : null,
      });

      if (actor && auditRepository?.logAction) {
        await auditRepository.logAction({
          actorId: actor.id,
          actorRole: actor.role,
          action: 'CREATE_CAMPAIGN',
          targetType: 'CAMPAIGN',
          targetId: created.id,
          summary: isSuperAdmin
            ? `Membuat dan langsung menayangkan program wakaf "${created.title}".`
            : `Mengajukan draf program wakaf "${created.title}" untuk persetujuan pusat.`,
        });
      }

      return formatCampaignDTO(created, { includeInternal: true });
    },

    async updateCampaign(id, payload, file, actor = null) {
      const existing = await campaignRepository.findById(id);
      if (!existing) {
        throw new AppError(404, 'CAMPAIGN_NOT_FOUND', 'Program wakaf tidak ditemukan.');
      }

      assertCampaignOwnership(existing, actor);

      const updateData = {};
      if (payload.title !== undefined) updateData.title = payload.title;
      if (payload.description !== undefined) updateData.description = payload.description;
      if (payload.target_amount !== undefined) updateData.targetAmount = BigInt(payload.target_amount);
      if (Array.isArray(payload.unit_packages) && payload.unit_packages.length > 0) {
        const normalizedPackages = payload.unit_packages.slice(0, 4).map((pkg, idx) => ({
          id: pkg.id || `pkg-${idx + 1}`,
          name: pkg.name.trim(),
          price: Number(pkg.price),
        }));
        updateData.unitPackages = normalizedPackages;
        updateData.unitName = normalizedPackages[0].name;
        updateData.unitPrice = BigInt(normalizedPackages[0].price);
      } else {
        if (payload.unit_name !== undefined) updateData.unitName = payload.unit_name;
        if (payload.unit_price !== undefined) updateData.unitPrice = BigInt(payload.unit_price);
      }
      if (payload.deadline !== undefined) updateData.deadline = new Date(payload.deadline);
      if (payload.nazhir_contact !== undefined) updateData.nazhirContact = payload.nazhir_contact;
      if (payload.location_name !== undefined) updateData.locationName = payload.location_name;
      if (payload.latitude !== undefined) updateData.latitude = payload.latitude;
      if (payload.longitude !== undefined) updateData.longitude = payload.longitude;

      if (file) {
        updateData.bannerUrl = await uploadImage({
          buffer: file.buffer,
          mimetype: file.mimetype,
          folder: 'banners',
        });
      } else if (payload.banner_url !== undefined) {
        updateData.bannerUrl = payload.banner_url;
      }

      const nextTarget = updateData.targetAmount ?? existing.targetAmount;
      const nextUnitPrice = updateData.unitPrice ?? existing.unitPrice;
      const maxPackagePrice = Array.isArray(updateData.unitPackages)
        ? updateData.unitPackages.reduce(
            (max, pkg) => (BigInt(pkg.price) > max ? BigInt(pkg.price) : max),
            BigInt(0)
          )
        : nextUnitPrice;
      if (nextTarget < maxPackagePrice) {
        throw new AppError(
          400,
          'INVALID_TARGET_AMOUNT',
          'Target dana harus lebih besar atau sama dengan harga paket aset tertinggi.'
        );
      }

      const updated = await campaignRepository.update(id, updateData);
      return formatCampaignDTO(updated, { includeInternal: true });
    },

    async resubmitCampaign(id, actor) {
      const existing = await campaignRepository.findById(id);
      if (!existing) {
        throw new AppError(404, 'CAMPAIGN_NOT_FOUND', 'Program wakaf tidak ditemukan.');
      }

      assertCampaignOwnership(existing, actor);

      if (existing.status !== 'DITOLAK') {
        throw new AppError(
          409,
          'CAMPAIGN_NOT_REJECTED',
          'Hanya program yang memerlukan revisi yang dapat diajukan ulang untuk persetujuan'
        );
      }

      const updated = await campaignRepository.update(id, {
        status: 'MENUNGGU_PERSETUJUAN',
        reviewNote: null,
      });

      if (actor && auditRepository?.logAction) {
        await auditRepository.logAction({
          actorId: actor.id,
          actorRole: actor.role,
          action: 'RESUBMIT_CAMPAIGN',
          targetType: 'CAMPAIGN',
          targetId: existing.id,
          summary: `Mengajukan ulang program "${existing.title}" setelah revisi untuk verifikasi pusat.`,
        });
      }

      return formatCampaignDTO(updated, { includeInternal: true });
    },

    async reviewCampaign(id, actor, { decision, review_note }) {
      const existing = await campaignRepository.findById(id);
      if (!existing) {
        throw new AppError(404, 'CAMPAIGN_NOT_FOUND', 'Program wakaf tidak ditemukan.');
      }

      if (existing.status !== 'MENUNGGU_PERSETUJUAN') {
        throw new AppError(
          409,
          'CAMPAIGN_NOT_PENDING_REVIEW',
          'Program ini sudah diproses dan tidak berada dalam antrean persetujuan'
        );
      }

      const trimmedNote =
        typeof review_note === 'string' && review_note.trim() ? review_note.trim() : null;

      if (decision === 'APPROVE') {
        const approved = await campaignRepository.update(id, {
          status: 'PENGGALANGAN',
          reviewNote: trimmedNote,
          reviewedById: actor.id,
          reviewedAt: new Date(),
        });

        if (auditRepository?.logAction) {
          await auditRepository.logAction({
            actorId: actor.id,
            actorRole: actor.role,
            action: 'APPROVE_CAMPAIGN',
            targetType: 'CAMPAIGN',
            targetId: approved.id,
            summary: `Menyetujui dan menayangkan program wakaf "${approved.title}" ke publik.`,
          });
        }

        return formatCampaignDTO(approved, { includeInternal: true });
      }

      if (!trimmedNote || trimmedNote.length < 10) {
        throw new AppError(
          400,
          'REVIEW_NOTE_REQUIRED',
          'Alasan penolakan program wajib diisi minimal 10 karakter agar Nazhir dapat melakukan revisi.'
        );
      }

      const rejected = await campaignRepository.update(id, {
        status: 'DITOLAK',
        reviewNote: trimmedNote,
        reviewedById: actor.id,
        reviewedAt: new Date(),
      });

      if (auditRepository?.logAction) {
        await auditRepository.logAction({
          actorId: actor.id,
          actorRole: actor.role,
          action: 'REJECT_CAMPAIGN',
          targetType: 'CAMPAIGN',
          targetId: rejected.id,
          summary: `Menolak tayang program wakaf "${rejected.title}" dengan catatan revisi.`,
        });
      }

      return formatCampaignDTO(rejected, { includeInternal: true });
    },

    async deleteCampaign(id, actor = null) {
      const existing = await campaignRepository.findById(id);
      if (!existing) {
        throw new AppError(404, 'CAMPAIGN_NOT_FOUND', 'Program wakaf tidak ditemukan.');
      }

      assertCampaignOwnership(existing, actor);

      const settledCount = await campaignRepository.countSettledDonations(id);
      if (settledCount > 0) {
        throw new AppError(
          409,
          'CAMPAIGN_HAS_SETTLED_DONATIONS',
          'Program wakaf tidak dapat dihapus karena sudah memiliki transaksi wakaf yang terverifikasi'
        );
      }

      await campaignRepository.delete(id);

      if (actor && auditRepository?.logAction) {
        await auditRepository.logAction({
          actorId: actor.id,
          actorRole: actor.role,
          action: 'DELETE_CAMPAIGN',
          targetType: 'CAMPAIGN',
          targetId: existing.id,
          summary: `Menghapus program wakaf kosong "${existing.title}".`,
        });
      }

      return { id, deleted: true };
    },
  };
}
