import { describe, it, expect } from 'vitest';
import {
  formatRupiah,
  formatRupiahCompact,
  formatShortDateID,
  hitungPersen,
} from '../src/utils/formatters.js';

describe('Frontend formatters', () => {
  it('formatRupiah formats Indonesian currency without decimals', () => {
    const formatted = formatRupiah(150000);
    expect(formatted).toContain('150.000');
  });

  it('formatRupiahCompact formats millions and thousands cleanly for chart axes', () => {
    expect(formatRupiahCompact(10000000)).toBe('Rp 10 jt');
    expect(formatRupiahCompact(4500000)).toBe('Rp 4,5 jt');
    expect(formatRupiahCompact(500000)).toBe('Rp 500 rb');
    expect(formatRupiahCompact(10000)).toBe('Rp 10 rb');
    expect(formatRupiahCompact(0)).toBe('Rp 0');
  });

  it('formatShortDateID formats ISO date string into Indonesian compact date', () => {
    const formatted = formatShortDateID('2026-12-03');
    expect(formatted).toContain('3');
    expect(formatted.toLowerCase()).toContain('des');
  });

  it('hitungPersen caps progress percentage at 100 and handles zero target', () => {
    expect(hitungPersen(25000000, 25000000)).toBe(100);
    expect(hitungPersen(30000000, 25000000)).toBe(100);
    expect(hitungPersen(10000, 0)).toBe(0);
    expect(hitungPersen(28500000, 45000000)).toBe(63);
  });
});
