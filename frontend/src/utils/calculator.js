import { formatRupiah } from './formatters.js';

export const MIN_WAKAF_AMOUNT = 10000;
export const QUICK_WAKAF_AMOUNTS = [10000, 25000, 50000, 100000];

/**
 * Returns normalized 1-4 package options for a campaign, falling back cleanly
 * to legacy unit_name / unit_price when unit_packages is not populated.
 */
export function getCampaignPackages(campaign) {
  const raw = campaign?.unit_packages;
  if (Array.isArray(raw) && raw.length > 0) {
    return raw.slice(0, 4).map((pkg, idx) => ({
      id: pkg.id || `pkg-${idx + 1}`,
      name: String(pkg.name || '').trim() || `Paket ${idx + 1}`,
      price: Number(pkg.price || 0),
    }));
  }
  return [
    {
      id: 'pkg-1',
      name: campaign?.unit_name || 'Paket Wakaf',
      price: Number(campaign?.unit_price || 0),
    },
  ];
}

/**
 * Pure calculation helpers for UnitCalculator (tested in Vitest).
 */
export function calculateMaxPackages(sisaTarget, unitPrice) {
  const remaining = Number(sisaTarget || 0);
  const price = Number(unitPrice || 0);
  if (remaining <= 0 || price <= 0) return 0;
  return Math.floor(remaining / price);
}

export function clampPackageQty(qty, maxPackages) {
  if (maxPackages <= 0) return 0;
  const parsed = Number.parseInt(qty, 10);
  if (Number.isNaN(parsed) || parsed < 1) return 1;
  return Math.min(parsed, maxPackages);
}

export function calculateTotalAmount(qty, unitPrice) {
  const safeQty = Math.max(0, Number.parseInt(qty, 10) || 0);
  const price = Math.max(0, Number(unitPrice || 0));
  return safeQty * price;
}

export function getEffectiveMinAmount(sisaTarget) {
  const remaining = Math.max(0, Math.floor(Number(sisaTarget || 0)));
  if (remaining <= 0) return 0;
  return Math.min(MIN_WAKAF_AMOUNT, remaining);
}

export function parseRupiahInput(rawValue) {
  const digits = String(rawValue ?? '').replace(/[^\d]/g, '');
  if (!digits) return 0;
  const parsed = Number.parseInt(digits, 10);
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function formatNumberID(num) {
  const safe = Number(num || 0);
  if (!safe) return '';
  return new Intl.NumberFormat('id-ID').format(safe);
}

export function validateCustomAmount(amount, sisaTarget) {
  const max = Math.max(0, Math.floor(Number(sisaTarget || 0)));
  const effectiveMin = getEffectiveMinAmount(max);
  const num = Number(amount);

  if (max <= 0) {
    return {
      valid: false,
      error: 'Target dana program wakaf ini sudah terpenuhi',
      effectiveMin: 0,
      max: 0,
    };
  }

  if (!Number.isFinite(num) || !Number.isInteger(num) || num <= 0) {
    return {
      valid: false,
      error: 'Masukkan nominal wakaf dalam angka Rupiah yang benar',
      effectiveMin,
      max,
    };
  }

  if (num < effectiveMin) {
    return {
      valid: false,
      error: `Minimal nominal wakaf adalah ${formatRupiah(effectiveMin)}`,
      effectiveMin,
      max,
    };
  }

  if (num > max) {
    return {
      valid: false,
      error: `Nominal melebihi sisa kebutuhan dana (${formatRupiah(max)})`,
      effectiveMin,
      max,
    };
  }

  return {
    valid: true,
    error: '',
    effectiveMin,
    max,
  };
}

export function calculateUnitEquivalence(amount, unitPrice) {
  const val = Number(amount || 0);
  const price = Number(unitPrice || 0);
  if (val <= 0 || price <= 0) {
    return {
      ratio: 0,
      percent: 0,
      formattedRatio: '0',
      formattedPercent: '0%',
    };
  }

  const ratio = val / price;
  const isWhole = Math.abs(ratio - Math.round(ratio)) < 1e-9;
  const formattedRatio = isWhole
    ? String(Math.round(ratio))
    : new Intl.NumberFormat('id-ID', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(ratio);

  const rawPercent = ratio * 100;
  let formattedPercent;
  if (rawPercent < 1) {
    formattedPercent = '< 1%';
  } else if (Math.abs(rawPercent - Math.round(rawPercent)) < 0.05) {
    formattedPercent = `${Math.round(rawPercent)}%`;
  } else {
    formattedPercent = `${new Intl.NumberFormat('id-ID', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }).format(rawPercent)}%`;
  }

  return {
    ratio,
    percent: rawPercent,
    formattedRatio,
    formattedPercent,
  };
}

/**
 * Formats wakaf portion cleanly across Daftar Wakif, Riwayat Wakif, Sertifikat, and Verify QR.
 * Never outputs "null paket" or "0 paket".
 */
export function formatWakafPortion({
  amount,
  packageQty,
  unitPrice,
  unitName = '',
  compact = false,
} = {}) {
  if (packageQty !== null && packageQty !== undefined && Number(packageQty) > 0) {
    const qtyNum = Number(packageQty);
    if (compact) return `${qtyNum} paket`;
    return unitName ? `${qtyNum} paket ${unitName}` : `${qtyNum} paket`;
  }

  if (compact) {
    return 'Patungan Wakaf';
  }

  const eq = calculateUnitEquivalence(amount, unitPrice);
  if (eq.ratio >= 0.01) {
    return unitName
      ? `Patungan Wakaf (setara ${eq.formattedRatio} paket ${unitName})`
      : `Patungan Wakaf (setara ${eq.formattedRatio} paket)`;
  }

  return unitName ? `Patungan Wakaf (${unitName})` : 'Patungan Wakaf';
}
