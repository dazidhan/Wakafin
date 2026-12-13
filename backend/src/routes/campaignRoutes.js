import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validate } from '../middlewares/validateMiddleware.js';
import { requireAuth, optionalAuth } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/rbacMiddleware.js';
import { uploadSingleImage } from '../middlewares/uploadMiddleware.js';
import {
  campaignQuerySchema,
  myCampaignQuerySchema,
  createCampaignSchema,
  updateCampaignSchema,
} from '../validators/campaign.schema.js';
import {
  ledgerQuerySchema,
  createExpenseSchema,
  createMilestoneSchema,
  updateCampaignStatusSchema,
} from '../validators/transparency.schema.js';
import { createDisbursementSchema } from '../validators/disbursement.schema.js';

export function createCampaignRoutes(
  campaignController,
  transparencyController,
  disbursementController
) {
  const router = Router();

  router.get(
    '/',
    validate(campaignQuerySchema, 'query'),
    asyncHandler((req, res) => campaignController.list(req, res))
  );

  router.get(
    '/mine',
    requireAuth,
    requireRole('NAZHIR', 'SUPER_ADMIN'),
    validate(myCampaignQuerySchema, 'query'),
    asyncHandler((req, res) => campaignController.mine(req, res))
  );

  router.get(
    '/prayers',
    asyncHandler((req, res) => campaignController.prayers(req, res))
  );

  router.get(
    '/:id',
    optionalAuth,
    asyncHandler((req, res) => campaignController.detail(req, res))
  );

  router.post(
    '/',
    requireAuth,
    requireRole('NAZHIR', 'SUPER_ADMIN'),
    uploadSingleImage('banner'),
    validate(createCampaignSchema),
    asyncHandler((req, res) => campaignController.create(req, res))
  );

  router.patch(
    '/:id',
    requireAuth,
    requireRole('NAZHIR', 'SUPER_ADMIN'),
    uploadSingleImage('banner'),
    validate(updateCampaignSchema),
    asyncHandler((req, res) => campaignController.update(req, res))
  );

  router.post(
    '/:id/resubmit',
    requireAuth,
    requireRole('NAZHIR', 'SUPER_ADMIN'),
    asyncHandler((req, res) => campaignController.resubmit(req, res))
  );

  router.delete(
    '/:id',
    requireAuth,
    requireRole('NAZHIR', 'SUPER_ADMIN'),
    asyncHandler((req, res) => campaignController.remove(req, res))
  );

  // Sprint 3: Deadline / Closure Note, Buku Kas Transparansi, & Timeline Siklus Hidup Aset
  router.patch(
    '/:id/status',
    requireAuth,
    requireRole('NAZHIR', 'SUPER_ADMIN'),
    validate(updateCampaignStatusSchema),
    asyncHandler((req, res) => transparencyController.updateCampaignStatus(req, res))
  );

  router.get(
    '/:id/analytics',
    optionalAuth,
    asyncHandler((req, res) => transparencyController.getCampaignAnalytics(req, res))
  );

  router.get(
    '/:id/ledger',
    optionalAuth,
    validate(ledgerQuerySchema, 'query'),
    asyncHandler((req, res) => transparencyController.getLedger(req, res))
  );

  router.post(
    '/:id/expenses',
    requireAuth,
    requireRole('NAZHIR', 'SUPER_ADMIN'),
    uploadSingleImage('receipt'),
    validate(createExpenseSchema),
    asyncHandler((req, res) => transparencyController.createExpense(req, res))
  );

  router.get(
    '/:id/milestones',
    optionalAuth,
    asyncHandler((req, res) => transparencyController.getMilestones(req, res))
  );

  router.post(
    '/:id/milestones',
    requireAuth,
    requireRole('NAZHIR', 'SUPER_ADMIN'),
    uploadSingleImage('photo'),
    validate(createMilestoneSchema),
    asyncHandler((req, res) => transparencyController.createMilestone(req, res))
  );

  if (disbursementController) {
    router.get(
      '/:id/disbursements',
      optionalAuth,
      asyncHandler((req, res) => disbursementController.listByCampaign(req, res))
    );

    router.post(
      '/:id/disbursements',
      requireAuth,
      requireRole('NAZHIR', 'SUPER_ADMIN'),
      validate(createDisbursementSchema),
      asyncHandler((req, res) => disbursementController.request(req, res))
    );
  }

  return router;
}
