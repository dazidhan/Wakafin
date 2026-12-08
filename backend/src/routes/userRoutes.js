import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validate } from '../middlewares/validateMiddleware.js';
import { requireAuth } from '../middlewares/authMiddleware.js';
import { domicileSchema } from '../validators/auth.schema.js';

export function createUserRoutes(authController) {
  const router = Router();

  router.patch(
    '/domicile',
    requireAuth,
    validate(domicileSchema),
    asyncHandler((req, res) => authController.updateDomicile(req, res))
  );

  return router;
}
