import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validate } from '../middlewares/validateMiddleware.js';
import { requireAuth } from '../middlewares/authMiddleware.js';
import { createRateLimiter } from '../middlewares/rateLimitMiddleware.js';
import { registerSchema, loginSchema } from '../validators/auth.schema.js';

export function createAuthRoutes(authController, rateLimitOptions = {}) {
  const router = Router();

  const registerLimiter = createRateLimiter({
    windowMs: 60 * 60 * 1000,
    max: 5,
    keyPrefix: 'auth-register',
    message: 'Terlalu banyak percobaan pendaftaran dari alamat ini. Silakan coba lagi nanti.',
    ...rateLimitOptions.register,
  });

  const loginLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 10,
    keyPrefix: 'auth-login',
    message: 'Terlalu banyak percobaan login. Silakan tunggu beberapa menit lalu coba lagi.',
    ...rateLimitOptions.login,
  });

  router.post(
    '/register',
    registerLimiter,
    validate(registerSchema),
    asyncHandler((req, res) => authController.register(req, res))
  );
  router.post(
    '/login',
    loginLimiter,
    validate(loginSchema),
    asyncHandler((req, res) => authController.login(req, res))
  );
  router.get('/me', requireAuth, asyncHandler((req, res) => authController.me(req, res)));

  return router;
}
