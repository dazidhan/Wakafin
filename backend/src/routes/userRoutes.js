import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validate } from '../middlewares/validateMiddleware.js';
import { requireAuth } from '../middlewares/authMiddleware.js';
import { createRateLimiter } from '../middlewares/rateLimitMiddleware.js';
import { domicileSchema, changePasswordSchema } from '../validators/auth.schema.js';

export function createUserRoutes(authController, rateLimitOptions = {}) {
  const router = Router();

  const passwordLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 10,
    keyPrefix: 'user-password',
    message: 'Terlalu banyak percobaan ubah password. Silakan coba lagi beberapa menit lagi.',
    ...rateLimitOptions.password,
  });

  router.patch(
    '/domicile',
    requireAuth,
    validate(domicileSchema),
    asyncHandler((req, res) => authController.updateDomicile(req, res))
  );

  router.patch(
    '/password',
    requireAuth,
    passwordLimiter,
    validate(changePasswordSchema),
    asyncHandler((req, res) => authController.changePassword(req, res))
  );

  return router;
}
