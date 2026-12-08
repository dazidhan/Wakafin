import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';

export function createCertificateRoutes(transparencyController) {
  const router = Router();

  router.get(
    '/:code',
    asyncHandler((req, res) => transparencyController.verifyCertificate(req, res))
  );

  return router;
}
