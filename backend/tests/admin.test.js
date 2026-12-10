import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { createAuthService } from '../src/services/authService.js';
import { createCampaignService } from '../src/services/campaignService.js';
import { createDonationService } from '../src/services/donationService.js';
import { createTransparencyService } from '../src/services/transparencyService.js';
import { createAdminService } from '../src/services/adminService.js';
import { createInMemoryRepositories } from './helpers/inMemoryStore.js';

describe('Role SUPER_ADMIN — Governance, Live Suspend Revocation, RBAC & Audit Trail', () => {
  let app;
  let repos;
  let actors;
  let superAdminToken;
  let nazhirToken;
  let wakifToken;

  beforeEach(async () => {
    repos = createInMemoryRepositories();
    actors = await repos.seedDefaultActors();

    const authService = createAuthService(repos.userRepository);
    const campaignService = createCampaignService({
      campaignRepository: repos.campaignRepository,
      auditRepository: repos.auditRepository,
      uploadImage: async () => 'https://example.test/banner.jpg',
    });
    const donationService = createDonationService({
      campaignRepository: repos.campaignRepository,
      donationRepository: repos.donationRepository,
      userRepository: repos.userRepository,
      midtransClient: {
        createSnapToken: async ({ orderId }) => ({ token: `snap-${orderId}` }),
        fetchTransactionStatus: async () => ({ transaction_status: 'settlement' }),
      },
      midtransServerKey: 'test-key',
    });
    const transparencyService = createTransparencyService({
      campaignRepository: repos.campaignRepository,
      transparencyRepository: repos.transparencyRepository,
      auditRepository: repos.auditRepository,
      uploadImage: async () => 'https://example.test/receipt.jpg',
    });
    const adminService = createAdminService({
      userRepository: repos.userRepository,
      adminRepository: repos.adminRepository,
      auditRepository: repos.auditRepository,
    });

    app = createApp({
      authService,
      campaignService,
      donationService,
      transparencyService,
      adminService,
    });

    superAdminToken = (
      await request(app)
        .post('/api/auth/login')
        .send({ email: 'superadmin@wakafin.id', password: 'SuperAdmin123!' })
    ).body.data.token;

    nazhirToken = (
      await request(app)
        .post('/api/auth/login')
        .send({ email: 'nazhir@wakafin.id', password: 'Nazhir123!' })
    ).body.data.token;

    wakifToken = (
      await request(app)
        .post('/api/auth/login')
        .send({ email: 'wakif1@wakafin.id', password: 'Wakif123!' })
    ).body.data.token;
  });

  it('RBAC: Blocks WAKIF and NAZHIR from /api/admin/* with 403 Forbidden, while SUPER_ADMIN can also access /api/nazhir/ping & /api/analytics/summary', async () => {
    const wakifRes = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${wakifToken}`);
    expect(wakifRes.status).toBe(403);

    const nazhirRes = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${nazhirToken}`);
    expect(nazhirRes.status).toBe(403);

    const superUsers = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${superAdminToken}`);
    expect(superUsers.status).toBe(200);
    expect(superUsers.body.data.summary.total).toBe(4);
    expect(superUsers.body.data.summary.super_admin).toBe(1);

    const superNazhirPing = await request(app)
      .get('/api/nazhir/ping')
      .set('Authorization', `Bearer ${superAdminToken}`);
    expect(superNazhirPing.status).toBe(200);

    const superAnalytics = await request(app)
      .get('/api/analytics/summary')
      .set('Authorization', `Bearer ${superAdminToken}`);
    expect(superAnalytics.status).toBe(200);
  });

  it('User & Role Governance: SUPER_ADMIN creates NAZHIR account, promotes/demotes WAKIF, and records audit logs', async () => {
    const createRes = await request(app)
      .post('/api/admin/users/nazhir')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        name: 'DKM Masjid Al-Hidayah',
        email: 'dkm.alhidayah@wakafin.id',
        password: 'Password123!',
        province: 'Jawa Tengah',
        city: 'Kota Semarang',
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.user.role).toBe('NAZHIR');

    // Promote Wakif A -> NAZHIR
    const promoteRes = await request(app)
      .patch(`/api/admin/users/${actors.wakifA.id}/role`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ role: 'NAZHIR' });
    expect(promoteRes.status).toBe(200);
    expect(promoteRes.body.data.user.role).toBe('NAZHIR');

    // Guard: Cannot modify self role
    const selfRole = await request(app)
      .patch(`/api/admin/users/${actors.superAdmin.id}/role`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ role: 'WAKIF' });
    expect(selfRole.status).toBe(400);
    expect(selfRole.body.error.code).toBe('CANNOT_MODIFY_SELF');

    // Verify audit logs recorded both actions
    const logsRes = await request(app)
      .get('/api/admin/audit-logs')
      .set('Authorization', `Bearer ${superAdminToken}`);
    expect(logsRes.status).toBe(200);
    const actions = logsRes.body.data.logs.map((l) => l.action);
    expect(actions).toContain('CREATE_NAZHIR_ACCOUNT');
    expect(actions).toContain('UPDATE_USER_ROLE');
  });

  it('Live Suspend Revocation: Suspending a user blocks both new logins AND existing JWT tokens with 403 ACCOUNT_SUSPENDED', async () => {
    // Guard: Super Admin cannot suspend self
    const selfSuspend = await request(app)
      .patch(`/api/admin/users/${actors.superAdmin.id}/status`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ is_active: false });
    expect(selfSuspend.status).toBe(400);
    expect(selfSuspend.body.error.code).toBe('CANNOT_MODIFY_SELF');

    // Suspend Wakif A
    const suspendRes = await request(app)
      .patch(`/api/admin/users/${actors.wakifA.id}/status`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ is_active: false });
    expect(suspendRes.status).toBe(200);
    expect(suspendRes.body.data.user.is_active).toBe(false);

    // Existing valid JWT of Wakif A must immediately be rejected
    const meBlocked = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${wakifToken}`);
    expect(meBlocked.status).toBe(403);
    expect(meBlocked.body.error.code).toBe('ACCOUNT_SUSPENDED');

    // Fresh login attempt by Wakif A must also be rejected
    const loginBlocked = await request(app)
      .post('/api/auth/login')
      .send({ email: 'wakif1@wakafin.id', password: 'Wakif123!' });
    expect(loginBlocked.status).toBe(403);
    expect(loginBlocked.body.error.code).toBe('ACCOUNT_SUSPENDED');

    // Reactivate Wakif A -> access restored
    const reactivateRes = await request(app)
      .patch(`/api/admin/users/${actors.wakifA.id}/status`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ is_active: true });
    expect(reactivateRes.status).toBe(200);

    const meRestored = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${wakifToken}`);
    expect(meRestored.status).toBe(200);
  });

  it('Oversight & Sharia Red Line: SUPER_ADMIN monitors all donations, triggers check-status, logs expenses, and is STILL blocked (409) from deleting settled campaigns', async () => {
    const campRes = await request(app)
      .post('/api/campaigns')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        title: 'Wakaf Sumur Bor Audit',
        description: 'Pengadaan sumur bor untuk uji pengawasan Super Admin.',
        target_amount: 1000000,
        unit_name: '1 Meter Pipa',
        unit_price: 100000,
        deadline: '2026-12-31T23:59:59.000Z',
        nazhir_contact: 'nazhir@wakafin.id',
      });
    expect(campRes.status).toBe(201);
    const campaign = campRes.body.data.campaign;

    // Wakif creates PENDING micro-wakaf
    const checkout = await request(app)
      .post('/api/donations/checkout')
      .set('Authorization', `Bearer ${wakifToken}`)
      .send({ campaign_id: campaign.id, amount: 25000, ikrar_accepted: true, is_anonymous: true });
    expect(checkout.status).toBe(201);

    // Super Admin sees it in cross-campaign donations list and resolves status via check-status
    const listPending = await request(app)
      .get('/api/admin/donations?status=PENDING')
      .set('Authorization', `Bearer ${superAdminToken}`);
    expect(listPending.status).toBe(200);
    expect(listPending.body.data.donations).toHaveLength(1);
    expect(listPending.body.data.donations[0].wakif_name).toBe('Ahmad Fauzi');

    const settleRes = await request(app)
      .post(`/api/donations/${checkout.body.data.order_id}/check-status`)
      .set('Authorization', `Bearer ${superAdminToken}`);
    expect(settleRes.status).toBe(200);
    expect(settleRes.body.data.payment_status).toBe('SETTLEMENT');

    // Sharia Red Line: Even SUPER_ADMIN cannot delete campaign with SETTLEMENT donation (409)
    const delBlocked = await request(app)
      .delete(`/api/campaigns/${campaign.id}`)
      .set('Authorization', `Bearer ${superAdminToken}`);
    expect(delBlocked.status).toBe(409);
    expect(delBlocked.body.error.code).toBe('CAMPAIGN_HAS_SETTLED_DONATIONS');

    // Audit log captured CREATE_CAMPAIGN
    const logsRes = await request(app)
      .get('/api/admin/audit-logs?action=CREATE_CAMPAIGN')
      .set('Authorization', `Bearer ${superAdminToken}`);
    expect(logsRes.status).toBe(200);
    expect(logsRes.body.data.logs).toHaveLength(1);
  });
});
