import { AppError } from '../utils/response.js';

/**
 * In-memory fixed-window rate limiter (zero external dependencies).
 * Protects sensitive authentication endpoints against brute-force & spam.
 * Disabled by default in NODE_ENV=test unless explicitly enabled via `enabled: true`.
 */
export function createRateLimiter({
  windowMs = 15 * 60 * 1000,
  max = 10,
  keyPrefix = 'rl',
  message = 'Terlalu banyak permintaan. Silakan coba lagi beberapa saat lagi.',
  enabled,
} = {}) {
  const isEnabled = enabled ?? process.env.NODE_ENV !== 'test';
  const hits = new Map();

  function pruneExpired(now) {
    if (hits.size <= 500) return;
    for (const [key, entry] of hits.entries()) {
      if (now >= entry.resetAt) {
        hits.delete(key);
      }
    }
  }

  function middleware(req, res, next) {
    if (!isEnabled) return next();

    const now = Date.now();
    pruneExpired(now);

    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const bucketKey = `${keyPrefix}:${ip}`;
    const existing = hits.get(bucketKey);

    if (!existing || now >= existing.resetAt) {
      hits.set(bucketKey, { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (existing.count >= max) {
      const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSeconds));
      return next(
        new AppError(429, 'RATE_LIMIT_EXCEEDED', message, [
          { field: 'retry_after_seconds', message: `Coba lagi dalam ${retryAfterSeconds} detik.` },
        ])
      );
    }

    existing.count += 1;
    return next();
  }

  middleware.reset = () => hits.clear();

  return middleware;
}
