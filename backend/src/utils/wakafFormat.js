export const MIN_WAKAF_AMOUNT = BigInt(10000);

export function formatRupiahID(amount) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));
}

/**
 * Formats an automatic Buku Kas (MASUK) description consistently for both
 * whole-package wakaf (packageQty >= 1) and flexible micro-wakaf (packageQty == null).
 */
export function formatWakafLedgerDescription({
  publicWakifLabel,
  packageQty,
  amount,
  unitName,
}) {
  const safeLabel = publicWakifLabel || 'Wakif';
  const safeUnit = unitName || 'Aset Wakaf';
  if (packageQty !== null && packageQty !== undefined && Number(packageQty) > 0) {
    return `Wakaf dari ${safeLabel} (${Number(packageQty)} paket ${safeUnit})`;
  }
  return `Wakaf patungan dari ${safeLabel} (${formatRupiahID(amount)} untuk ${safeUnit})`;
}
