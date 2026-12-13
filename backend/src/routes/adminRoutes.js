import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validate } from '../middlewares/validateMiddleware.js';
import { requireAuth } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/rbacMiddleware.js';
import { uploadSingleDocument } from '../middlewares/uploadMiddleware.js';
import {
  adminUserQuerySchema,
  createNazhirSchema,
  updateUserRoleSchema,
  updateUserStatusSchema,
  adminDonationQuerySchema,
  auditLogQuerySchema,
} from '../validators/admin.schema.js';
import {
  adminNazhirApplicationQuerySchema,
  reviewDecisionSchema,
} from '../validators/nazhirApplication.schema.js';
import {
  disbursementQuerySchema,
  reviewDisbursementSchema,
} from '../validators/disbursement.schema.js';

export function createAdminRoutes(
  adminController,
  nazhirApplicationController,
  campaignController,
  disbursementController
) {
  const router = Router();

  // Seluruh endpoint /api/admin/* eksklusif untuk SUPER_ADMIN
  router.use(requireAuth, requireRole('SUPER_ADMIN'));

  router.get(
    '/users',
    validate(adminUserQuerySchema, 'query'),
    asyncHandler((req, res) => adminController.listUsers(req, res))
  );

  router.post(
    '/users/nazhir',
    validate(createNazhirSchema),
    asyncHandler((req, res) => adminController.createNazhir(req, res))
  );

  router.patch(
    '/users/:id/role',
    validate(updateUserRoleSchema),
    asyncHandler((req, res) => adminController.updateUserRole(req, res))
  );

  router.patch(
    '/users/:id/status',
    validate(updateUserStatusSchema),
    asyncHandler((req, res) => adminController.updateUserStatus(req, res))
  );

  router.get(
    '/donations',
    validate(adminDonationQuerySchema, 'query'),
    asyncHandler((req, res) => adminController.listDonations(req, res))
  );

  router.get(
    '/audit-logs',
    validate(auditLogQuerySchema, 'query'),
    asyncHandler((req, res) => adminController.listAuditLogs(req, res))
  );

  if (nazhirApplicationController) {
    router.get(
      '/nazhir-applications',
      validate(adminNazhirApplicationQuerySchema, 'query'),
      asyncHandler((req, res) => nazhirApplicationController.listAll(req, res))
    );

    router.patch(
      '/nazhir-applications/:id/review',
      validate(reviewDecisionSchema),
      asyncHandler((req, res) => nazhirApplicationController.review(req, res))
    );
  }

  if (campaignController) {
    router.patch(
      '/campaigns/:id/review',
      validate(reviewDecisionSchema),
      asyncHandler((req, res) => campaignController.review(req, res))
    );
  }

  if (disbursementController) {
    router.get(
      '/disbursements',
      validate(disbursementQuerySchema, 'query'),
      asyncHandler((req, res) => disbursementController.listAdmin(req, res))
    );

    router.patch(
      '/disbursements/:id/review',
      uploadSingleDocument('transfer_proof'),
      validate(reviewDisbursementSchema),
      asyncHandler((req, res) => disbursementController.review(req, res))
    );
  }

  return router;
}
