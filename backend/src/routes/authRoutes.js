import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validate } from '../middlewares/validateMiddleware.js';
import { requireAuth } from '../middlewares/authMiddleware.js';
import { registerSchema, loginSchema } from '../validators/auth.schema.js';

export function createAuthRoutes(authController) {
  const router = Router();

  router.post('/register', validate(registerSchema), asyncHandler((req, res) => authController.register(req, res)));
  router.post('/login', validate(loginSchema), asyncHandler((req, res) => authController.login(req, res)));
  router.get('/me', requireAuth, asyncHandler((req, res) => authController.me(req, res)));

  return router;
}
