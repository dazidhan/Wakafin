import crypto from 'node:crypto';
import { AppError } from '../utils/response.js';
import { prismaCampaignRepository } from '../repositories/campaignRepository.js';
import { prismaDonationRepository } from '../repositories/donationRepository.js';
import { prismaUserRepository } from '../repositories/userRepository.js';
import {
  defaultMidtransClient,
  mapMidtransStatus,
  verifyMidtransSignature,
} from '../lib/midtrans.js';
import { MIN_WAKAF_AMOUNT, formatRupiahID } from '../utils/wakafFormat.js';
import { formatNazhirIdentity, normalizeUnitPackages } from './campaignService.js';

const SNAP_SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 jam (masa berlaku standar Snap Token Midtrans)

function generateOrderId() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `WKF-${datePart}-${rand}`;
}

function isDemoSnapToken(snapToken) {
  return typeof snapToken === 'string' && snapToken.startsWith('demo-snap-');
}

function isSnapSessionExpired(donation, nowMs = Date.now()) {
  const token = donation?.snapToken ?? donation?.snap_token ?? null;
  if (!token || isDemoSnapToken(token)) return true;
  const createdRaw = donation?.createdAt ?? donation?.created_at;
  if (!createdRaw) return false;
  const createdMs = new Date(createdRaw).getTime();
  if (!Number.isFinite(createdMs)) return false;
  return nowMs - createdMs > SNAP_SESSION_TTL_MS;
}

function formatCertificateBrief(cert) {
  if (!cert) return null;
  return {
    certificate_code: cert.certificateCode ?? cert.certificate_code,
    wakif_name: cert.wakifName ?? cert.wakif_name,
    amount: Number(cert.amount),
    package_qty:
      cert.packageQty !== undefined ? cert.packageQty : (cert.package_qty ?? null),
    package_label: cert.packageLabel ?? cert.package_label ?? null,
  };
}

export function formatDonationDTO(d) {
  const nazhir = d.campaign ? formatNazhirIdentity(d.campaign.createdBy) : null;
  return {
    id: d.id,
    order_id: d.orderId ?? d.order_id,
    user_id: d.userId ?? d.user_id,
    campaign_id: d.campaignId ?? d.campaign_id,
    campaign_title: d.campaign?.title ?? null,
    campaign_slug: d.campaign?.slug ?? null,
    campaign_status: d.campaign?.status ?? null,
    nazhir_name: nazhir?.organization_name ?? null,
    nazhir,
    unit_name: d.packageLabel ?? d.package_label ?? d.campaign?.unitName ?? null,
    unit_price: d.campaign?.unitPrice !== undefined ? Number(d.campaign.unitPrice) : null,
    package_qty: d.packageQty !== undefined ? d.packageQty : (d.package_qty ?? null),
    package_label: d.packageLabel ?? d.package_label ?? null,
    amount: Number(d.amount),
    is_anonymous: Boolean(d.isAnonymous ?? d.is_anonymous),
    ikrar_accepted: Boolean(d.ikrarAccepted ?? d.ikrar_accepted),
    prayer_note: d.prayerNote ?? d.prayer_note ?? null,
    payment_status: d.paymentStatus ?? d.payment_status,
    snap_token: d.snapToken ?? d.snap_token ?? null,
    paid_at: d.paidAt ?? d.paid_at ?? null,
    created_at: d.createdAt ?? d.created_at ?? null,
    certificate: d.certificate
      ? {
          id: d.certificate.id,
          certificate_code: d.certificate.certificateCode ?? d.certificate.certificate_code,
          wakif_name: d.certificate.wakifName ?? d.certificate.wakif_name,
          amount: Number(d.certificate.amount),
          package_qty:
            d.certificate.packageQty !== undefined
              ? d.certificate.packageQty
              : (d.certificate.package_qty ?? null),
          package_label: d.certificate.packageLabel ?? d.certificate.package_label ?? null,
          issued_at: d.certificate.issuedAt ?? d.certificate.issued_at,
        }
      : null,
  };
}

export function createDonationService({
  campaignRepository = prismaCampaignRepository,
  donationRepository = prismaDonationRepository,
  userRepository = prismaUserRepository,
  midtransClient = defaultMidtransClient,
  midtransServerKey,
} = {}) {
  return {
    async createCheckout(
      userId,
      {
        campaign_id,
        package_qty,
        package_index = 0,
        amount: customAmount,
        ikrar_accepted,
        is_anonymous = false,
        prayer_note = null,
      }
    ) {
      // T1: Wajib menyetujui Lafaz Ikrar Wakaf Digital
      if (ikrar_accepted !== true) {
        throw new AppError(
          400,
          'IKRAR_REQUIRED',
          'Wakif wajib menyetujui Lafaz Ikrar Wakaf Digital sebelum melanjutkan pembayaran.'
        );
      }

      const [campaign, user] = await Promise.all([
        campaignRepository.findById(campaign_id),
        userRepository.findById(userId),
      ]);

      if (!campaign) {
        throw new AppError(404, 'CAMPAIGN_NOT_FOUND', 'Program wakaf tidak ditemukan.');
      }
      if (!user) {
        throw new AppError(404, 'USER_NOT_FOUND', 'Akun Wakif tidak ditemukan.');
      }

      // T5: Tolak transaksi baru jika kampanye bukan PENGGALANGAN
      if (campaign.status !== 'PENGGALANGAN') {
        throw new AppError(
          409,
          'CAMPAIGN_NOT_OPEN',
          'Program wakaf ini sedang tidak membuka penggalangan dana baru'
        );
      }

      const targetAmount = BigInt(campaign.targetAmount);
      const collectedAmount = BigInt(campaign.collectedAmount);
      const sisaTarget = targetAmount > collectedAmount ? targetAmount - collectedAmount : BigInt(0);

      if (sisaTarget <= BigInt(0)) {
        throw new AppError(
          409,
          'CAMPAIGN_NOT_OPEN',
          'Target dana program wakaf ini sudah terpenuhi.'
        );
      }

      const isCustomAmountMode = customAmount !== undefined && customAmount !== null;
      let amount;
      let storedPackageQty;
      let storedPackageLabel = null;
      let midtransItem;

      if (isCustomAmountMode) {
        amount = BigInt(customAmount);
        const minAllowed = sisaTarget < MIN_WAKAF_AMOUNT ? sisaTarget : MIN_WAKAF_AMOUNT;

        if (amount < minAllowed) {
          throw new AppError(
            400,
            'MIN_AMOUNT_NOT_MET',
            `Minimal nominal wakaf untuk program ini adalah ${formatRupiahID(minAllowed)}.`
          );
        }

        // T2: Pencegahan overfunding
        if (amount > sisaTarget) {
          throw new AppError(
            400,
            'OVERFUNDING_EXCEEDED',
            `Nominal wakaf (${formatRupiahID(amount)}) melebihi sisa kebutuhan dana (${formatRupiahID(sisaTarget)})`
          );
        }

        storedPackageQty = null;
        storedPackageLabel = null;
        midtransItem = {
          id: campaign.id,
          name: `Patungan Wakaf - ${campaign.title}`,
          unitPrice: Number(amount),
          quantity: 1,
        };
      } else {
        const packages = normalizeUnitPackages(campaign);
        const idx = Number(package_index ?? 0);
        const selectedPkg = packages[idx];
        if (!selectedPkg) {
          throw new AppError(
            400,
            'INVALID_PACKAGE_OPTION',
            'Opsi paket aset yang dipilih tidak tersedia pada program ini.'
          );
        }

        amount = BigInt(package_qty) * BigInt(selectedPkg.price);

        // T2: Pencegahan overfunding
        if (amount > sisaTarget) {
          throw new AppError(
            400,
            'OVERFUNDING_EXCEEDED',
            `Nominal wakaf (${formatRupiahID(amount)}) melebihi sisa kebutuhan dana (${formatRupiahID(sisaTarget)})`
          );
        }

        storedPackageQty = package_qty;
        storedPackageLabel = selectedPkg.name;
        midtransItem = {
          id: campaign.id,
          name: `${campaign.title} (${selectedPkg.name})`,
          unitPrice: Number(selectedPkg.price),
          quantity: package_qty,
        };
      }

      const orderId = generateOrderId();
      const snap = await midtransClient.createSnapToken({
        orderId,
        amount: Number(amount),
        customer: { name: user.name, email: user.email },
        item: midtransItem,
      });

      const created = await donationRepository.createDonation({
        orderId,
        userId,
        campaignId: campaign.id,
        packageQty: storedPackageQty,
        packageLabel: storedPackageLabel,
        amount,
        isAnonymous: Boolean(is_anonymous),
        ikrarAccepted: true,
        prayerNote: typeof prayer_note === 'string' && prayer_note.trim() ? prayer_note.trim() : null,
        paymentStatus: 'PENDING',
        snapToken: snap.token,
      });

      return {
        order_id: orderId,
        snap_token: snap.token,
        amount: Number(amount),
        donation: formatDonationDTO(created),
      };
    },

    async getMyDonations(userId) {
      const donations = await donationRepository.findByUserId(userId);
      const formatted = donations.map(formatDonationDTO);
      const totalSettled = formatted
        .filter((d) => d.payment_status === 'SETTLEMENT')
        .reduce((sum, d) => sum + d.amount, 0);

      return {
        total_settled_amount: totalSettled,
        settled_count: formatted.filter((d) => d.payment_status === 'SETTLEMENT').length,
        donations: formatted,
      };
    },

    async handleMidtransWebhook(payload) {
      // T10: Verifikasi signature_key SHA-512
      const valid = verifyMidtransSignature(payload, midtransServerKey);
      if (!valid) {
        throw new AppError(
          401,
          'INVALID_WEBHOOK_SIGNATURE',
          'Signature webhook Midtrans tidak valid.'
        );
      }

      // Midtrans Dashboard "Test notification URL" mengirim order_id sintetis payment_notif_test_*
      // yang ditandatangani sah dengan Server Key tetapi tidak ada di tabel donations.
      if (
        typeof payload?.order_id === 'string' &&
        payload.order_id.startsWith('payment_notif_test_')
      ) {
        return {
          order_id: payload.order_id,
          payment_status: 'TEST_ACKNOWLEDGED',
          already_settled: false,
          campaign_status: null,
          certificate: null,
        };
      }

      const targetStatus = mapMidtransStatus(payload.transaction_status, payload.fraud_status);
      const result = await donationRepository.runSettlementTransaction({
        orderId: payload.order_id,
        targetStatus,
      });

      return {
        order_id: payload.order_id,
        payment_status: result.paymentStatus,
        already_settled: result.alreadySettled,
        campaign_status: result.campaignStatus ?? null,
        certificate: result.certificate
          ? {
              certificate_code:
                result.certificate.certificateCode ?? result.certificate.certificate_code,
              wakif_name: result.certificate.wakifName ?? result.certificate.wakif_name,
              amount: Number(result.certificate.amount),
              package_qty:
                result.certificate.packageQty !== undefined
                  ? result.certificate.packageQty
                  : (result.certificate.package_qty ?? null),
              package_label:
                result.certificate.packageLabel ?? result.certificate.package_label ?? null,
            }
          : null,
      };
    },

    async checkDonationStatus(orderId, actor) {
      const donation = await donationRepository.findByOrderId(orderId);
      if (!donation) {
        throw new AppError(404, 'DONATION_NOT_FOUND', 'Transaksi wakaf tidak ditemukan.');
      }

      // Object-level authorization: ketat hanya pemilik transaksi atau Admin Pusat (SUPER_ADMIN)
      if (actor?.role !== 'SUPER_ADMIN' && donation.userId !== actor?.id) {
        throw new AppError(
          403,
          'FORBIDDEN_RESOURCE',
          'Anda tidak memiliki izin untuk memeriksa status transaksi ini'
        );
      }

      if (donation.paymentStatus === 'SETTLEMENT') {
        return {
          order_id: orderId,
          payment_status: 'SETTLEMENT',
          already_settled: true,
          certificate: formatCertificateBrief(donation.certificate),
        };
      }

      if (donation.paymentStatus === 'EXPIRED' || donation.paymentStatus === 'FAILED') {
        return {
          order_id: orderId,
          payment_status: donation.paymentStatus,
          already_settled: false,
          campaign_status: null,
          certificate: null,
        };
      }

      // Order simulasi seed (demo-snap-*) tidak pernah dikirim ke Midtrans — tandai EXPIRED secara atomik
      if (isDemoSnapToken(donation.snapToken)) {
        const expiredResult = await donationRepository.runSettlementTransaction({
          orderId,
          targetStatus: 'EXPIRED',
        });
        return {
          order_id: orderId,
          payment_status: expiredResult.paymentStatus,
          already_settled: false,
          campaign_status: null,
          certificate: null,
        };
      }

      const statusPayload = await midtransClient.fetchTransactionStatus(orderId);
      if (statusPayload?.not_found || String(statusPayload?.status_code) === '404') {
        if (isSnapSessionExpired(donation)) {
          const expiredResult = await donationRepository.runSettlementTransaction({
            orderId,
            targetStatus: 'EXPIRED',
          });
          return {
            order_id: orderId,
            payment_status: expiredResult.paymentStatus,
            already_settled: false,
            campaign_status: null,
            certificate: null,
          };
        }
        return {
          order_id: orderId,
          payment_status: 'PENDING',
          already_settled: false,
          campaign_status: null,
          certificate: null,
          awaiting_payment_selection: true,
        };
      }

      const targetStatus = mapMidtransStatus(
        statusPayload.transaction_status,
        statusPayload.fraud_status
      );

      const result = await donationRepository.runSettlementTransaction({
        orderId,
        targetStatus,
      });

      return {
        order_id: orderId,
        payment_status: result.paymentStatus,
        already_settled: result.alreadySettled,
        campaign_status: result.campaignStatus ?? null,
        certificate: formatCertificateBrief(result.certificate),
      };
    },

    async cancelDonation(orderId, actor) {
      const donation = await donationRepository.findByOrderId(orderId);
      if (!donation) {
        throw new AppError(404, 'DONATION_NOT_FOUND', 'Transaksi wakaf tidak ditemukan');
      }

      // Object-level authorization: hanya pemilik transaksi atau Admin Pusat (SUPER_ADMIN)
      if (actor?.role !== 'SUPER_ADMIN' && donation.userId !== actor?.id) {
        throw new AppError(
          403,
          'FORBIDDEN_RESOURCE',
          'Anda tidak memiliki izin untuk membatalkan transaksi ini'
        );
      }

      // Garis merah akuntansi & syariah: transaksi lunas tidak dapat dibatalkan
      if (donation.paymentStatus === 'SETTLEMENT') {
        throw new AppError(
          409,
          'CANNOT_CANCEL_SETTLED',
          'Transaksi wakaf yang sudah terverifikasi lunas tidak dapat dibatalkan'
        );
      }

      if (donation.paymentStatus === 'FAILED' || donation.paymentStatus === 'EXPIRED') {
        return {
          order_id: orderId,
          payment_status: donation.paymentStatus,
          already_settled: false,
          cancelled: donation.paymentStatus === 'FAILED',
          campaign_status: null,
          certificate: null,
        };
      }

      // Proteksi anti-race-condition untuk transaksi non-demo:
      // Cek status aktual di Midtrans terlebih dahulu agar dana yang terlanjur dibayar tidak hilang.
      if (!isDemoSnapToken(donation.snapToken)) {
        const statusPayload = await midtransClient.fetchTransactionStatus(orderId);
        if (!statusPayload?.not_found && String(statusPayload?.status_code) !== '404') {
          const remoteStatus = mapMidtransStatus(
            statusPayload.transaction_status,
            statusPayload.fraud_status
          );
          if (remoteStatus === 'SETTLEMENT') {
            const settledResult = await donationRepository.runSettlementTransaction({
              orderId,
              targetStatus: 'SETTLEMENT',
            });
            return {
              order_id: orderId,
              payment_status: settledResult.paymentStatus,
              already_settled: settledResult.alreadySettled,
              settled_instead_of_cancel: true,
              cancelled: false,
              campaign_status: settledResult.campaignStatus ?? null,
              certificate: formatCertificateBrief(settledResult.certificate),
            };
          }

          if (remoteStatus === 'PENDING' && typeof midtransClient.cancelTransaction === 'function') {
            await midtransClient.cancelTransaction(orderId);
          }
        }
      }

      const result = await donationRepository.runSettlementTransaction({
        orderId,
        targetStatus: 'FAILED',
      });

      return {
        order_id: orderId,
        payment_status: result.paymentStatus,
        already_settled: false,
        cancelled: true,
        campaign_status: null,
        certificate: null,
      };
    },
  };
}
