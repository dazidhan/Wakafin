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
import { createAdminService } from '../services/adminService.js';
import { createAdminController } from '../controllers/adminController.js';
import { createAdminRoutes } from './adminRoutes.js';
import { createNazhirApplicationService } from '../services/nazhirApplicationService.js';
import { createNazhirApplicationController } from '../controllers/nazhirApplicationController.js';
import { createNazhirApplicationRoutes } from './nazhirApplicationRoutes.js';
import { createDisbursementService } from '../services/disbursementService.js';
import { createDisbursementController } from '../controllers/disbursementController.js';
import { createDisbursementRoutes } from './disbursementRoutes.js';
import { requireAuth } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/rbacMiddleware.js';
import { sendSuccess } from '../utils/response.js';

export function createApiRouter({
  authService = createAuthService(),
  campaignService = createCampaignService(),
  donationService = createDonationService(),
  transparencyService = createTransparencyService(),
  adminService = createAdminService(),
  nazhirApplicationService = createNazhirApplicationService(),
  disbursementService = createDisbursementService(),
  rateLimitOptions = {},
} = {}) {
  const router = Router();
  const authController = createAuthController(authService);
  const campaignController = createCampaignController(campaignService);
  const donationController = createDonationController(donationService);
  const transparencyController = createTransparencyController(transparencyService);
  const adminController = createAdminController(adminService);
  const nazhirApplicationController = createNazhirApplicationController(nazhirApplicationService);
  const disbursementController = createDisbursementController(disbursementService);

  // Attach authService so requireAuth performs live user active-status & role verification
  router.use((req, _res, next) => {
    req.authService = authService;
    next();
  });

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

  router.use('/auth', createAuthRoutes(authController, rateLimitOptions));
  router.use('/users', createUserRoutes(authController, rateLimitOptions));
  router.use(
    '/campaigns',
    createCampaignRoutes(campaignController, transparencyController, disbursementController)
  );
  router.use('/donations', createDonationRoutes(donationController));
  router.use('/payments', createPaymentRoutes(donationController));
  router.use('/certificates', createCertificateRoutes(transparencyController, rateLimitOptions));
  router.use('/analytics', createAnalyticsRoutes(transparencyController));
  router.use(
    '/nazhir-applications',
    createNazhirApplicationRoutes(nazhirApplicationController)
  );
  router.use('/disbursements', createDisbursementRoutes(disbursementController));
  router.use(
    '/admin',
    createAdminRoutes(
      adminController,
      nazhirApplicationController,
      campaignController,
      disbursementController
    )
  );

  // Endpoint ping khusus Nazhir / Super Admin untuk verifikasi RBAC (R1 / T9)
  router.get('/nazhir/ping', requireAuth, requireRole('NAZHIR', 'SUPER_ADMIN'), (req, res) => {
    return sendSuccess(res, {
      message: 'Akses Nazhir terverifikasi.',
      data: { role: req.user.role },
    });
  });

  return router;
}
