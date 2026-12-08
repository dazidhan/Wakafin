import { describe, it, expect } from 'vitest';
import {
  calculateMaxPackages,
  clampPackageQty,
  calculateTotalAmount,
} from '../src/utils/calculator.js';

describe('UnitCalculator helpers (R2 / T2 overfunding guard)', () => {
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
});
