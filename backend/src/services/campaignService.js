import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { AppError } from '../utils/response.js';
import { prismaCampaignRepository } from '../repositories/campaignRepository.js';
import { prismaAuditRepository } from '../repositories/auditRepository.js';
import { uploadImageBuffer } from '../lib/supabase.js';

function slugify(text) {
  const base = text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 180);
  return base || 'program-wakaf';
}

export function formatCampaignDTO(campaign) {
  const target = Number(campaign.targetAmount ?? campaign.target_amount ?? 0);
  const collected = Number(campaign.collectedAmount ?? campaign.collected_amount ?? 0);
  const sisaTarget = Math.max(0, target - collected);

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
    created_at: campaign.createdAt ?? campaign.created_at,
  };

  if (campaign._count?.donations !== undefined) {
    dto.wakif_count = campaign._count.donations;
  }

  if (Array.isArray(campaign.donations)) {
    dto.wakif_count = campaign.donations.length;
    dto.recent_donors = campaign.donations.map((d) => ({
      id: d.id,
      display_name: d.isAnonymous ? 'Hamba Allah' : d.user?.name || 'Wakif',
      city: d.user?.city || null,
      province: d.user?.province || null,
      package_qty: d.packageQty,
      amount: Number(d.amount),
      prayer_note: d.prayerNote ?? d.prayer_note ?? null,
      paid_at: d.paidAt ?? d.createdAt,
    }));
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
      return campaigns.map(formatCampaignDTO);
    },

    async listPublicPrayers({ limit = 6 } = {}) {
      if (typeof campaignRepository.findPublicPrayers !== 'function') {
        return [];
      }
      const rows = await campaignRepository.findPublicPrayers({ limit });
      return rows
        .filter((d) => typeof (d.prayerNote ?? d.prayer_note) === 'string' && (d.prayerNote ?? d.prayer_note).trim().length > 0)
        .map((d) => ({
          id: d.id,
          wakif_name: d.isAnonymous ?? d.is_anonymous ? 'Hamba Allah' : d.user?.name || 'Wakif',
          city: d.user?.city || null,
          province: d.user?.province || null,
          campaign_title: d.campaign?.title || 'Program Wakaf',
          campaign_slug: d.campaign?.slug || null,
          prayer_note: (d.prayerNote ?? d.prayer_note).trim(),
          paid_at: d.paidAt ?? d.paid_at ?? d.createdAt ?? null,
        }));
    },

    async getCampaignDetail(idOrSlug) {
      const campaign = await campaignRepository.findByIdOrSlug(idOrSlug);
      if (!campaign) {
        throw new AppError(404, 'CAMPAIGN_NOT_FOUND', 'Program wakaf tidak ditemukan.');
      }
      return formatCampaignDTO(campaign);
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

      const created = await campaignRepository.create({
        title: payload.title,
        slug,
        description: payload.description,
        bannerUrl,
        targetAmount: BigInt(payload.target_amount),
        collectedAmount: BigInt(0),
        unitName: payload.unit_name,
        unitPrice: BigInt(payload.unit_price),
        status: 'PENGGALANGAN',
        deadline: new Date(payload.deadline),
        nazhirContact: payload.nazhir_contact,
        locationName: payload.location_name ?? null,
        latitude: payload.latitude ?? null,
        longitude: payload.longitude ?? null,
      });

      if (actor && auditRepository?.logAction) {
        await auditRepository.logAction({
          actorId: actor.id,
          actorRole: actor.role,
          action: 'CREATE_CAMPAIGN',
          targetType: 'CAMPAIGN',
          targetId: created.id,
          summary: `Membuat program wakaf baru "${created.title}".`,
        });
      }

      return formatCampaignDTO(created);
    },

    async updateCampaign(id, payload, file) {
      const existing = await campaignRepository.findById(id);
      if (!existing) {
        throw new AppError(404, 'CAMPAIGN_NOT_FOUND', 'Program wakaf tidak ditemukan.');
      }

      const updateData = {};
      if (payload.title !== undefined) updateData.title = payload.title;
      if (payload.description !== undefined) updateData.description = payload.description;
      if (payload.target_amount !== undefined) updateData.targetAmount = BigInt(payload.target_amount);
      if (payload.unit_name !== undefined) updateData.unitName = payload.unit_name;
      if (payload.unit_price !== undefined) updateData.unitPrice = BigInt(payload.unit_price);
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
      if (nextTarget < nextUnitPrice) {
        throw new AppError(
          400,
          'INVALID_TARGET_AMOUNT',
          'Target dana harus lebih besar atau sama dengan harga per unit.'
        );
      }

      const updated = await campaignRepository.update(id, updateData);
      return formatCampaignDTO(updated);
    },

    async deleteCampaign(id, actor = null) {
      const existing = await campaignRepository.findById(id);
      if (!existing) {
        throw new AppError(404, 'CAMPAIGN_NOT_FOUND', 'Program wakaf tidak ditemukan.');
      }

      const settledCount = await campaignRepository.countSettledDonations(id);
      if (settledCount > 0) {
        throw new AppError(
          409,
          'CAMPAIGN_HAS_SETTLED_DONATIONS',
          'Kampanye tidak dapat dihapus karena sudah memiliki transaksi wakaf berstatus SETTLEMENT.'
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
