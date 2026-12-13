import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/rbacMiddleware.js';
import { validate } from '../middlewares/validateMiddleware.js';
import { disbursementQuerySchema } from '../validators/disbursement.schema.js';

export function createDisbursementRoutes(disbursementController) {
  const router = Router();

  router.get(
    '/mine',
    requireAuth,
    requireRole('NAZHIR', 'SUPER_ADMIN'),
    validate(disbursementQuerySchema, 'query'),
    asyncHandler((req, res) => disbursementController.mine(req, res))
  );

  return router;
}
