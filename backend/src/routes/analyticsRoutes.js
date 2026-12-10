import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/rbacMiddleware.js';

export function createAnalyticsRoutes(transparencyController) {
  const router = Router();

  router.get(
    '/summary',
    requireAuth,
    requireRole('NAZHIR', 'SUPER_ADMIN'),
    asyncHandler((req, res) => transparencyController.analyticsSummary(req, res))
  );

  return router;
}
