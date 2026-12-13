import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';

export function createPaymentRoutes(donationController) {
  const router = Router();
  const handleWebhook = asyncHandler((req, res) => donationController.midtransWebhook(req, res));

  router.post('/midtrans-webhook', handleWebhook);
  router.post('/midtrans/notification', handleWebhook);

  return router;
}
