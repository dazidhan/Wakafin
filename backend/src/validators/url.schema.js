import { z } from 'zod';

/**
 * Validates that a URL string uses a safe HTTP/HTTPS scheme.
 * Blocks dangerous schemes like javascript:, data:, vbscript:, or file:.
 * In production, only https: is permitted.
 */
export function isSafeHttpUrl(val, { allowHttpInNonProd = true } = {}) {
  try {
    const parsed = new URL(val);
    if (parsed.protocol === 'https:') return true;
    if (
      allowHttpInNonProd &&
      parsed.protocol === 'http:' &&
      process.env.NODE_ENV !== 'production'
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function safeHttpUrl(message = 'Tautan URL tidak valid') {
  return z
    .string()
    .trim()
    .refine((val) => isSafeHttpUrl(val), { message });
}
