import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validate } from '../middlewares/validateMiddleware.js';
import { requireAuth } from '../middlewares/authMiddleware.js';
import { checkoutSchema } from '../validators/donation.schema.js';

export function createDonationRoutes(donationController) {
  const router = Router();

  router.post(
    '/checkout',
    requireAuth,
    validate(checkoutSchema),
    asyncHandler((req, res) => donationController.checkout(req, res))
  );

  router.get(
    '/me',
    requireAuth,
    asyncHandler((req, res) => donationController.myDonations(req, res))
  );

  router.post(
    '/:order_id/check-status',
    requireAuth,
    asyncHandler((req, res) => donationController.checkStatus(req, res))
  );

  router.post(
    '/:order_id/cancel',
    requireAuth,
    asyncHandler((req, res) => donationController.cancel(req, res))
  );

  return router;
}
