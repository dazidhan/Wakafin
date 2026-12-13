import crypto from 'node:crypto';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../utils/response.js';
import { formatWakafLedgerDescription } from '../utils/wakafFormat.js';
import { CREATED_BY_NAZHIR_SELECT } from './campaignRepository.js';

function generateCertificateCode() {
  const year = new Date().getFullYear();
  const rand = crypto.randomBytes(6).toString('hex').toUpperCase();
  return `WKF-${year}-${rand}`;
}

export const prismaDonationRepository = {
  createDonation(data) {
    return prisma.donation.create({
      data,
      include: {
        campaign: {
          select: { id: true, title: true, slug: true, unitName: true, unitPrice: true },
        },
      },
    });
  },

  findByOrderId(orderId) {
    return prisma.donation.findUnique({
      where: { orderId },
      include: {
        user: { select: { id: true, name: true, email: true } },
        campaign: { select: { id: true, title: true, slug: true, unitName: true, unitPrice: true } },
        certificate: true,
      },
    });
  },

  findByUserId(userId) {
    return prisma.donation.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        campaign: {
          select: {
            id: true,
            title: true,
            slug: true,
            status: true,
            unitName: true,
            unitPrice: true,
            createdBy: { select: CREATED_BY_NAZHIR_SELECT },
          },
        },
        certificate: true,
      },
    });
  },

  /**
   * Executes ACID settlement transaction with PostgreSQL row-level locks (FOR UPDATE).
   * Guarantees idempotency (T4), auto-lock at 100% (T5), real-name certificate & anonymous ledger (T6).
   */
  async runSettlementTransaction({ orderId, targetStatus }) {
    return prisma.$transaction(async (tx) => {
      // 1. Lock donation row FOR UPDATE
      const lockedDonations = await tx.$queryRaw`
        SELECT id, order_id, user_id, campaign_id, package_qty, package_label, amount, is_anonymous, payment_status
        FROM donations
        WHERE order_id = ${orderId}
        FOR UPDATE
      `;

      if (!lockedDonations.length) {
        throw new AppError(404, 'DONATION_NOT_FOUND', 'Transaksi wakaf tidak ditemukan.');
      }

      const donation = lockedDonations[0];

      // 2. Idempotency guard: if already SETTLEMENT, return existing certificate without double-mutating
      if (donation.payment_status === 'SETTLEMENT') {
        const existingCert = await tx.certificate.findUnique({
          where: { donationId: donation.id },
        });
        const existingCampaign = await tx.campaign.findUnique({
          where: { id: donation.campaign_id },
        });
        return {
          alreadySettled: true,
          paymentStatus: 'SETTLEMENT',
          campaignStatus: existingCampaign?.status,
          certificate: existingCert,
        };
      }

      // 3. Non-settlement terminal/pending status (EXPIRED / FAILED / PENDING)
      if (targetStatus !== 'SETTLEMENT') {
        if (targetStatus !== donation.payment_status) {
          await tx.donation.update({
            where: { id: donation.id },
            data: { paymentStatus: targetStatus },
          });
        }
        return {
          alreadySettled: false,
          paymentStatus: targetStatus,
          certificate: null,
        };
      }

      // 4. Lock campaign row FOR UPDATE
      const lockedCampaigns = await tx.$queryRaw`
        SELECT id, title, target_amount, collected_amount, unit_name, status
        FROM campaigns
        WHERE id = ${donation.campaign_id}::uuid
        FOR UPDATE
      `;
      const campaign = lockedCampaigns[0];
      const user = await tx.user.findUnique({
        where: { id: donation.user_id },
        select: { id: true, name: true },
      });

      const paidAt = new Date();
      await tx.donation.update({
        where: { id: donation.id },
        data: {
          paymentStatus: 'SETTLEMENT',
          paidAt,
        },
      });

      const nextCollected = BigInt(campaign.collected_amount) + BigInt(donation.amount);
      const nextStatus =
        nextCollected >= BigInt(campaign.target_amount) && campaign.status === 'PENGGALANGAN'
          ? 'TERDANAI'
          : campaign.status;

      await tx.campaign.update({
        where: { id: campaign.id },
        data: {
          collectedAmount: nextCollected,
          status: nextStatus,
        },
      });

      const certificate = await tx.certificate.create({
        data: {
          donationId: donation.id,
          certificateCode: generateCertificateCode(),
          wakifName: user?.name || 'Wakif',
          amount: BigInt(donation.amount),
          packageQty: donation.package_qty ?? null,
          packageLabel: donation.package_label ?? null,
          issuedAt: paidAt,
        },
      });

      const publicWakifLabel = donation.is_anonymous ? 'Hamba Allah' : user?.name || 'Wakif';
      await tx.ledgerEntry.create({
        data: {
          campaignId: campaign.id,
          donationId: donation.id,
          type: 'MASUK',
          amount: BigInt(donation.amount),
          description: formatWakafLedgerDescription({
            publicWakifLabel,
            packageQty: donation.package_qty ?? null,
            amount: donation.amount,
            unitName: donation.package_label || campaign.unit_name,
          }),
        },
      });

      return {
        alreadySettled: false,
        paymentStatus: 'SETTLEMENT',
        campaignStatus: nextStatus,
        collectedAmount: Number(nextCollected),
        certificate,
      };
    });
  },
};
