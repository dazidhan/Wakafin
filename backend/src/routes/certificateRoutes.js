import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth } from '../middlewares/authMiddleware.js';
import { createRateLimiter } from '../middlewares/rateLimitMiddleware.js';

export function createCertificateRoutes(transparencyController, rateLimitOptions = {}) {
  const router = Router();

  const verifyLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 30,
    keyPrefix: 'cert-verify',
    message: 'Terlalu banyak permintaan verifikasi sertifikat, silakan coba beberapa saat lagi',
    ...(rateLimitOptions.certificateVerify || {}),
  });

  router.get(
    '/:code/private',
    requireAuth,
    asyncHandler((req, res) => transparencyController.getPrivateCertificate(req, res))
  );

  router.get(
    '/:code',
    verifyLimiter,
    asyncHandler((req, res) => transparencyController.verifyCertificate(req, res))
  );

  return router;
}
