import { describe, it, expect } from 'vitest';
import { formatRupiah, hitungPersen } from '../src/utils/formatters.js';

describe('Frontend formatters', () => {
  it('formatRupiah formats Indonesian currency without decimals', () => {
    const formatted = formatRupiah(150000);
    expect(formatted).toContain('150.000');
  });

  it('hitungPersen caps progress percentage at 100 and handles zero target', () => {
    expect(hitungPersen(25000000, 25000000)).toBe(100);
    expect(hitungPersen(30000000, 25000000)).toBe(100);
    expect(hitungPersen(10000, 0)).toBe(0);
    expect(hitungPersen(28500000, 45000000)).toBe(63);
  });
});
