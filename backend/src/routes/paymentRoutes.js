import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';

export function createPaymentRoutes(donationController) {
  const router = Router();

  router.post(
    '/midtrans-webhook',
    asyncHandler((req, res) => donationController.midtransWebhook(req, res))
  );

  return router;
}
