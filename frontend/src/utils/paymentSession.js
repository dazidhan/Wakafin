export const SNAP_SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 jam

/**
 * Mengevaluasi apakah transaksi wakaf PENDING masih memiliki sesi Midtrans Snap yang valid,
 * sudah kedaluwarsa (>24 jam / token simulasi), atau programnya sudah penuh/ditutup.
 */
export function evaluatePendingPayment(item, nowMs = Date.now()) {
  if (!item || item.payment_status !== 'PENDING') {
    return {
      state: 'NOT_PENDING',
      canResume: false,
      canCheckStatus: false,
      canCancel: false,
      canRepledge: false,
      notice: null,
    };
  }

  const token = item.snap_token || '';
  const isDemoToken = !token || String(token).startsWith('demo-snap-');
  const createdMs = item.created_at ? new Date(item.created_at).getTime() : NaN;
  const isExpiredByAge = Number.isFinite(createdMs) && nowMs - createdMs > SNAP_SESSION_TTL_MS;
  const isCampaignOpen = !item.campaign_status || item.campaign_status === 'PENGGALANGAN';

  if (!isCampaignOpen) {
    return {
      state: 'CAMPAIGN_CLOSED',
      canResume: false,
      canCheckStatus: !isDemoToken,
      canCancel: true,
      canRepledge: false,
      notice:
        item.campaign_status === 'DITUTUP'
          ? 'Program wakaf ini telah ditutup sehingga pembayaran baru tidak lagi dibuka'
          : 'Target dana program ini telah terpenuhi sehingga sesi pembayaran ditutup',
    };
  }

  if (isDemoToken || isExpiredByAge) {
    return {
      state: 'SESSION_EXPIRED',
      canResume: false,
      canCheckStatus: !isDemoToken,
      canCancel: true,
      canRepledge: Boolean(item.campaign_slug),
      notice:
        'Sesi pembayaran telah berakhir. Anda dapat membatalkan transaksi ini atau membuat ikrar baru',
    };
  }

  return {
    state: 'ACTIVE',
    canResume: true,
    canCheckStatus: true,
    canCancel: true,
    canRepledge: false,
    notice: null,
  };
}
