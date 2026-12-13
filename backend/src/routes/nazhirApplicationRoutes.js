import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/rbacMiddleware.js';
import { uploadSingleDocument } from '../middlewares/uploadMiddleware.js';
import { validate } from '../middlewares/validateMiddleware.js';
import { createNazhirApplicationSchema } from '../validators/nazhirApplication.schema.js';

export function createNazhirApplicationRoutes(nazhirApplicationController) {
  const router = Router();

  router.get(
    '/me',
    requireAuth,
    asyncHandler((req, res) => nazhirApplicationController.mine(req, res))
  );

  router.get(
    '/:id/document',
    requireAuth,
    asyncHandler((req, res) => nazhirApplicationController.getDocument(req, res))
  );

  router.post(
    '/',
    requireAuth,
    requireRole('WAKIF'),
    uploadSingleDocument('legal_document'),
    validate(createNazhirApplicationSchema),
    asyncHandler((req, res) => nazhirApplicationController.submit(req, res))
  );

  return router;
}
