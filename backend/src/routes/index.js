import { Router } from 'express';
import { createAuthService } from '../services/authService.js';
import { createAuthController } from '../controllers/authController.js';
import { createAuthRoutes } from './authRoutes.js';
import { createUserRoutes } from './userRoutes.js';
import { createCampaignService } from '../services/campaignService.js';
import { createCampaignController } from '../controllers/campaignController.js';
import { createCampaignRoutes } from './campaignRoutes.js';
import { createDonationService } from '../services/donationService.js';
import { createDonationController } from '../controllers/donationController.js';
import { createDonationRoutes } from './donationRoutes.js';
import { createPaymentRoutes } from './paymentRoutes.js';
import { createTransparencyService } from '../services/transparencyService.js';
import { createTransparencyController } from '../controllers/transparencyController.js';
import { createCertificateRoutes } from './certificateRoutes.js';
import { createAnalyticsRoutes } from './analyticsRoutes.js';
import { requireAuth } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/rbacMiddleware.js';
import { sendSuccess } from '../utils/response.js';

export function createApiRouter({
  authService = createAuthService(),
  campaignService = createCampaignService(),
  donationService = createDonationService(),
  transparencyService = createTransparencyService(),
} = {}) {
  const router = Router();
  const authController = createAuthController(authService);
  const campaignController = createCampaignController(campaignService);
  const donationController = createDonationController(donationService);
  const transparencyController = createTransparencyController(transparencyService);

  router.get('/health', (_req, res) => {
    return sendSuccess(res, {
      message: 'Wakafin API berjalan normal.',
      data: {
        status: 'ok',
        service: 'wakafin-backend',
        timestamp: new Date().toISOString(),
      },
    });
  });

  router.use('/auth', createAuthRoutes(authController));
  router.use('/users', createUserRoutes(authController));
  router.use('/campaigns', createCampaignRoutes(campaignController, transparencyController));
  router.use('/donations', createDonationRoutes(donationController));
  router.use('/payments', createPaymentRoutes(donationController));
  router.use('/certificates', createCertificateRoutes(transparencyController));
  router.use('/analytics', createAnalyticsRoutes(transparencyController));

  // Endpoint ping khusus Nazhir untuk verifikasi RBAC (R1 / T9)
  router.get('/nazhir/ping', requireAuth, requireRole('NAZHIR'), (req, res) => {
    return sendSuccess(res, {
      message: 'Akses Nazhir terverifikasi.',
      data: { role: req.user.role },
    });
  });

  return router;
}
