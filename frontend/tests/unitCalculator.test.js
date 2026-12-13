import { describe, it, expect } from 'vitest';
import {
  MIN_WAKAF_AMOUNT,
  getCampaignPackages,
  calculateMaxPackages,
  clampPackageQty,
  calculateTotalAmount,
  getEffectiveMinAmount,
  validateCustomAmount,
  calculateUnitEquivalence,
  formatWakafPortion,
} from '../src/utils/calculator.js';

describe('UnitCalculator helpers (R2 / T2 overfunding guard + Flexible Micro-Wakaf)', () => {
  it('calculates maximum packages strictly within sisa_target', () => {
    expect(calculateMaxPackages(250000, 100000)).toBe(2);
    expect(calculateMaxPackages(200000, 100000)).toBe(2);
    expect(calculateMaxPackages(0, 100000)).toBe(0);
    expect(calculateMaxPackages(50000, 100000)).toBe(0);
  });

  it('clamps user qty input between 1 and maxPackages', () => {
    expect(clampPackageQty(0, 5)).toBe(1);
    expect(clampPackageQty(-3, 5)).toBe(1);
    expect(clampPackageQty(10, 5)).toBe(5);
    expect(clampPackageQty('3', 5)).toBe(3);
    expect(clampPackageQty(2, 0)).toBe(0);
  });

  it('computes exact rupiah total without floating-point errors', () => {
    expect(calculateTotalAmount(3, 50000)).toBe(150000);
    expect(calculateTotalAmount(0, 50000)).toBe(0);
  });

  it('validates flexible custom amount starting from Rp 10.000 and handles small remaining target', () => {
    expect(MIN_WAKAF_AMOUNT).toBe(10000);
    expect(validateCustomAmount(10000, 500000).valid).toBe(true);
    expect(validateCustomAmount(9999, 500000).valid).toBe(false);
    expect(validateCustomAmount(500001, 500000).valid).toBe(false);

    // Remaining target < Rp 10.000: allows exact remaining amount so campaign can reach 100%
    expect(getEffectiveMinAmount(5000)).toBe(5000);
    expect(validateCustomAmount(5000, 5000).valid).toBe(true);
    expect(validateCustomAmount(4000, 5000).valid).toBe(false);
  });

  it('calculates readable unit equivalence for micro-wakaf', () => {
    const eq = calculateUnitEquivalence(10000, 100000);
    expect(eq.ratio).toBeCloseTo(0.1);
    expect(eq.formattedRatio).toBe('0,10');
    expect(eq.formattedPercent).toBe('10%');
  });

  it('formats wakaf portion cleanly without ever printing "null paket" or "0 paket"', () => {
    expect(
      formatWakafPortion({
        amount: 200000,
        packageQty: 2,
        unitPrice: 100000,
        unitName: '1 Meter Karpet Sajadah',
      })
    ).toBe('2 paket 1 Meter Karpet Sajadah');

    const microFull = formatWakafPortion({
      amount: 10000,
      packageQty: null,
      unitPrice: 100000,
      unitName: '1 Meter Karpet Sajadah',
    });
    expect(microFull).toContain('Patungan Wakaf');
    expect(microFull).toContain('0,10 paket');
    expect(microFull).not.toContain('null');

    expect(
      formatWakafPortion({
        amount: 10000,
        packageQty: null,
        unitPrice: 100000,
        compact: true,
      })
    ).toBe('Patungan Wakaf');
  });

  it('normalizes 1-4 multi-package options and falls back to legacy unit_name/unit_price', () => {
    const multi = getCampaignPackages({
      unit_name: '1 Sak Semen',
      unit_price: 75000,
      unit_packages: [
        { id: 'p1', name: '1 Sak Semen', price: 75000 },
        { id: 'p2', name: '1 Meter Keramik', price: 200000 },
        { id: 'p3', name: '1 Set Meja', price: 450000 },
        { id: 'p4', name: '1 Paket Penuh', price: 900000 },
        { id: 'p5', name: 'Ignored 5th', price: 1000000 },
      ],
    });
    expect(multi).toHaveLength(4);
    expect(multi[1]).toEqual({ id: 'p2', name: '1 Meter Keramik', price: 200000 });

    const fallback = getCampaignPackages({
      unit_name: '1 Meter Karpet Sajadah',
      unit_price: 100000,
    });
    expect(fallback).toEqual([{ id: 'pkg-1', name: '1 Meter Karpet Sajadah', price: 100000 }]);
  });
});
