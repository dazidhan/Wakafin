/**
 * Pure calculation helpers for UnitCalculator (tested in unitCalculator.test.js).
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
