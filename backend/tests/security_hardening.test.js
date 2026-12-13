import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { createApp } from '../src/app.js';
import { createAuthService } from '../src/services/authService.js';
import { createCampaignService, assertCampaignOwnership } from '../src/services/campaignService.js';
import { createDonationService } from '../src/services/donationService.js';
import { createTransparencyService } from '../src/services/transparencyService.js';
import { createAdminService } from '../src/services/adminService.js';
import { createNazhirApplicationService } from '../src/services/nazhirApplicationService.js';
import { createDisbursementService } from '../src/services/disbursementService.js';
import { validateEnvObject } from '../src/config/env.js';
import { createInMemoryRepositories } from './helpers/inMemoryStore.js';

describe('Fase SEC-1 — Security Hardening (Anti-BOLA, Isolasi Tenant, Safe URL & Privasi)', () => {
  let app;
  let repos;
  let actors;
  let nazhirB;
  let superAdminToken;
  let nazhirAToken;
  let nazhirBToken;
  let wakifAToken;
  let wakifBToken;

  beforeEach(async () => {
    repos = createInMemoryRepositories();
    actors = await repos.seedDefaultActors();

    const nazhirBHash = await bcrypt.hash('Nazhir123!', 10);
    nazhirB = await repos.userRepository.create({
      name: 'Yayasan Wakaf Nusantara B',
      email: 'nazhir2@wakafin.id',
      passwordHash: nazhirBHash,
      role: 'NAZHIR',
      isActive: true,
      province: 'Jawa Tengah',
      city: 'Kota Semarang',
    });

    const mockImageUpload = async ({ folder }) => `https://storage.example.test/${folder}/img.jpg`;
    const mockDocUpload = async ({ folder }) => `https://storage.example.test/${folder}/doc.pdf`;

    const authService = createAuthService(repos.userRepository, repos.auditRepository);
    const campaignService = createCampaignService({
      campaignRepository: repos.campaignRepository,
      auditRepository: repos.auditRepository,
      uploadImage: mockImageUpload,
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
      uploadImage: mockImageUpload,
    });
    const adminService = createAdminService({
      userRepository: repos.userRepository,
      adminRepository: repos.adminRepository,
      auditRepository: repos.auditRepository,
    });
    const nazhirApplicationService = createNazhirApplicationService({
      nazhirApplicationRepository: repos.nazhirApplicationRepository,
      auditRepository: repos.auditRepository,
      uploadDocument: mockDocUpload,
    });
    const disbursementService = createDisbursementService({
      campaignRepository: repos.campaignRepository,
      disbursementRepository: repos.disbursementRepository,
      nazhirApplicationRepository: repos.nazhirApplicationRepository,
      auditRepository: repos.auditRepository,
      uploadDocument: mockDocUpload,
    });

    app = createApp({
      authService,
      campaignService,
      donationService,
      transparencyService,
      adminService,
      nazhirApplicationService,
      disbursementService,
    });

    superAdminToken = (
      await request(app)
        .post('/api/auth/login')
        .send({ email: 'superadmin@wakafin.id', password: 'SuperAdmin123!' })
    ).body.data.token;

    nazhirAToken = (
      await request(app)
        .post('/api/auth/login')
        .send({ email: 'nazhir@wakafin.id', password: 'Nazhir123!' })
    ).body.data.token;

    nazhirBToken = (
      await request(app)
        .post('/api/auth/login')
        .send({ email: 'nazhir2@wakafin.id', password: 'Nazhir123!' })
    ).body.data.token;

    wakifAToken = (
      await request(app)
        .post('/api/auth/login')
        .send({ email: 'wakif1@wakafin.id', password: 'Wakif123!' })
    ).body.data.token;

    wakifBToken = (
      await request(app)
        .post('/api/auth/login')
        .send({ email: 'wakif2@wakafin.id', password: 'Wakif123!' })
    ).body.data.token;
  });

  it('T-01: Blocks GUEST, WAKIF, and other NAZHIR from /analytics, /ledger, /milestones, /disbursements of unapproved drafts while allowing owner & SUPER_ADMIN', async () => {
    const draft = await repos.campaignRepository.create({
      title: 'Draf Rahasia Pesantren Al-Qomar',
      slug: 'draf-rahasia-pesantren-al-qomar',
      description: 'Program draf yang belum disetujui admin pusat.',
      bannerUrl: 'https://storage.example.test/banners/draft.jpg',
      targetAmount: BigInt(10000000),
      collectedAmount: BigInt(0),
      unitName: '1 Paket Semen',
      unitPrice: BigInt(100000),
      status: 'MENUNGGU_PERSETUJUAN',
      deadline: new Date('2027-06-30T23:59:59.000Z'),
      nazhirContact: 'nazhir@wakafin.id',
      createdById: actors.nazhir.id,
    });

    const paths = [
      `/api/campaigns/${draft.slug}/analytics`,
      `/api/campaigns/${draft.slug}/ledger`,
      `/api/campaigns/${draft.slug}/milestones`,
      `/api/campaigns/${draft.slug}/disbursements`,
    ];

    for (const p of paths) {
      expect((await request(app).get(p)).status).toBe(404);
      expect(
        (await request(app).get(p).set('Authorization', `Bearer ${wakifAToken}`)).status
      ).toBe(404);
      expect(
        (await request(app).get(p).set('Authorization', `Bearer ${nazhirBToken}`)).status
      ).toBe(404);
      expect(
        (await request(app).get(p).set('Authorization', `Bearer ${nazhirAToken}`)).status
      ).toBe(200);
      expect(
        (await request(app).get(p).set('Authorization', `Bearer ${superAdminToken}`)).status
      ).toBe(200);
    }
  });

  it('T-02: Blocks NAZHIR (both same and cross-tenant) from checking another user donation status; only owner Wakif and SUPER_ADMIN allowed', async () => {
    const campA = await repos.campaignRepository.create({
      title: 'Wakaf Sumur Bor Nazhir A',
      slug: 'wakaf-sumur-bor-nazhir-a',
      description: 'Pengadaan air bersih warga desa.',
      bannerUrl: 'https://storage.example.test/banners/a.jpg',
      targetAmount: BigInt(2000000),
      collectedAmount: BigInt(0),
      unitName: '1 Meter Pipa',
      unitPrice: BigInt(100000),
      status: 'PENGGALANGAN',
      deadline: new Date('2027-06-30T23:59:59.000Z'),
      nazhirContact: 'nazhir@wakafin.id',
      createdById: actors.nazhir.id,
    });

    const checkout = await request(app)
      .post('/api/donations/checkout')
      .set('Authorization', `Bearer ${wakifAToken}`)
      .send({
        campaign_id: campA.id,
        package_qty: 1,
        ikrar_accepted: true,
        is_anonymous: true,
      });
    const orderId = checkout.body.data.order_id;

    // Cross-tenant Nazhir B -> 403
    const resNazhirB = await request(app)
      .post(`/api/donations/${orderId}/check-status`)
      .set('Authorization', `Bearer ${nazhirBToken}`);
    expect(resNazhirB.status).toBe(403);
    expect(resNazhirB.body.error.code).toBe('FORBIDDEN_RESOURCE');

    // Same-campaign Nazhir A -> 403 (strictly owner Wakif or Super Admin)
    const resNazhirA = await request(app)
      .post(`/api/donations/${orderId}/check-status`)
      .set('Authorization', `Bearer ${nazhirAToken}`);
    expect(resNazhirA.status).toBe(403);

    // Other Wakif B -> 403
    const resWakifB = await request(app)
      .post(`/api/donations/${orderId}/check-status`)
      .set('Authorization', `Bearer ${wakifBToken}`);
    expect(resWakifB.status).toBe(403);

    // Owner Wakif A -> 200
    const resOwner = await request(app)
      .post(`/api/donations/${orderId}/check-status`)
      .set('Authorization', `Bearer ${wakifAToken}`);
    expect(resOwner.status).toBe(200);

    // Super Admin -> 200
    const resAdmin = await request(app)
      .post(`/api/donations/${orderId}/check-status`)
      .set('Authorization', `Bearer ${superAdminToken}`);
    expect(resAdmin.status).toBe(200);
  });

  it('S-01: Isolates GET /api/analytics/summary per NAZHIR while SUPER_ADMIN sees global totals', async () => {
    const campA = await repos.campaignRepository.create({
      title: 'Program Lembaga A',
      slug: 'program-lembaga-a',
      description: 'Program wakaf khusus lembaga A.',
      bannerUrl: 'https://storage.example.test/banners/a.jpg',
      targetAmount: BigInt(1000000),
      collectedAmount: BigInt(0),
      unitName: '1 Paket A',
      unitPrice: BigInt(100000),
      status: 'PENGGALANGAN',
      deadline: new Date('2027-06-30T23:59:59.000Z'),
      nazhirContact: 'nazhir@wakafin.id',
      createdById: actors.nazhir.id,
    });

    const campB = await repos.campaignRepository.create({
      title: 'Program Lembaga B',
      slug: 'program-lembaga-b',
      description: 'Program wakaf khusus lembaga B.',
      bannerUrl: 'https://storage.example.test/banners/b.jpg',
      targetAmount: BigInt(2000000),
      collectedAmount: BigInt(0),
      unitName: '1 Paket B',
      unitPrice: BigInt(200000),
      status: 'PENGGALANGAN',
      deadline: new Date('2027-06-30T23:59:59.000Z'),
      nazhirContact: 'nazhir2@wakafin.id',
      createdById: nazhirB.id,
    });

    const cA = await request(app)
      .post('/api/donations/checkout')
      .set('Authorization', `Bearer ${wakifAToken}`)
      .send({ campaign_id: campA.id, package_qty: 2, ikrar_accepted: true });
    await request(app)
      .post(`/api/donations/${cA.body.data.order_id}/check-status`)
      .set('Authorization', `Bearer ${wakifAToken}`);

    const cB = await request(app)
      .post('/api/donations/checkout')
      .set('Authorization', `Bearer ${wakifBToken}`)
      .send({ campaign_id: campB.id, package_qty: 3, ikrar_accepted: true });
    await request(app)
      .post(`/api/donations/${cB.body.data.order_id}/check-status`)
      .set('Authorization', `Bearer ${wakifBToken}`);

    const summaryA = await request(app)
      .get('/api/analytics/summary')
      .set('Authorization', `Bearer ${nazhirAToken}`);
    expect(summaryA.status).toBe(200);
    expect(summaryA.body.data.total_settled_amount).toBe(200000);
    expect(summaryA.body.data.campaign_performance).toHaveLength(1);
    expect(summaryA.body.data.campaign_performance[0].slug).toBe('program-lembaga-a');

    const summaryB = await request(app)
      .get('/api/analytics/summary')
      .set('Authorization', `Bearer ${nazhirBToken}`);
    expect(summaryB.status).toBe(200);
    expect(summaryB.body.data.total_settled_amount).toBe(600000);
    expect(summaryB.body.data.campaign_performance).toHaveLength(1);
    expect(summaryB.body.data.campaign_performance[0].slug).toBe('program-lembaga-b');

    const summaryAdmin = await request(app)
      .get('/api/analytics/summary')
      .set('Authorization', `Bearer ${superAdminToken}`);
    expect(summaryAdmin.status).toBe(200);
    expect(summaryAdmin.body.data.total_settled_amount).toBe(800000);
    expect(summaryAdmin.body.data.campaign_performance).toHaveLength(2);
  });

  it('T-04: Rejects javascript: and data: URLs in validators', async () => {
    const xssAppRes = await request(app)
      .post('/api/nazhir-applications')
      .set('Authorization', `Bearer ${wakifAToken}`)
      .send({
        organization_name: 'DKM Uji Keamanan',
        organization_type: 'DKM_MASJID',
        legal_number: 'SK-001/TEST/2026',
        province: 'Jawa Barat',
        city: 'Kota Bandung',
        address: 'Jalan Uji Keamanan Nomor 123 Bandung',
        phone: '081234567890',
        profile_summary: 'Profil lembaga wakaf untuk pengujian validasi tautan aman.',
        bank_name: 'Bank Syariah Indonesia',
        bank_account_number: '7189004412',
        bank_account_holder: 'DKM Uji Keamanan',
        integrity_accepted: true,
        legal_document_url: 'javascript:alert(document.domain)',
      });
    expect(xssAppRes.status).toBe(400);

    const xssBannerRes = await request(app)
      .post('/api/campaigns')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        title: 'Program Uji Validasi URL',
        description: 'Deskripsi program wakaf minimal sepuluh karakter.',
        target_amount: 1000000,
        unit_name: '1 Paket',
        unit_price: 100000,
        deadline: '2027-06-30T23:59:59.000Z',
        nazhir_contact: 'nazhir@wakafin.id',
        banner_url: 'data:text/html,<script>alert(1)</script>',
      });
    expect(xssBannerRes.status).toBe(400);
  });

  it('S-02, R-01, R-02, R-03: Masks anonymous donor domicile, strips internal fields on public campaign/disbursements, and masks bank account in audit logs', async () => {
    const camp = await repos.campaignRepository.create({
      title: 'Wakaf Klinik Desa Sejahtera',
      slug: 'wakaf-klinik-desa-sejahtera',
      description: 'Pengadaan alat kesehatan dasar klinik desa.',
      bannerUrl: 'https://storage.example.test/banners/klinik.jpg',
      targetAmount: BigInt(1000000),
      collectedAmount: BigInt(0),
      unitName: '1 Paket Alkes',
      unitPrice: BigInt(250000),
      status: 'PENGGALANGAN',
      deadline: new Date('2027-06-30T23:59:59.000Z'),
      nazhirContact: 'nazhir@wakafin.id',
      createdById: actors.nazhir.id,
      reviewNote: 'Catatan internal admin saat review',
    });

    // Anonymous wakaf with prayer note
    const anonCheckout = await request(app)
      .post('/api/donations/checkout')
      .set('Authorization', `Bearer ${wakifAToken}`)
      .send({
        campaign_id: camp.id,
        package_qty: 2,
        ikrar_accepted: true,
        is_anonymous: true,
        prayer_note: 'Semoga bermanfaat bagi warga desa.',
      });
    await request(app)
      .post(`/api/donations/${anonCheckout.body.data.order_id}/check-status`)
      .set('Authorization', `Bearer ${wakifAToken}`);

    // R-01 & R-02: Public detail hides anonymous city/province and strips created_by_id/review_note
    const pubDetail = await request(app).get(`/api/campaigns/${camp.slug}`);
    expect(pubDetail.status).toBe(200);
    const pubCamp = pubDetail.body.data.campaign;
    expect(pubCamp.created_by_id).toBeUndefined();
    expect(pubCamp.review_note).toBeUndefined();
    expect(pubCamp.recent_donors[0].display_name).toBe('Hamba Allah');
    expect(pubCamp.recent_donors[0].city).toBeNull();
    expect(pubCamp.recent_donors[0].province).toBeNull();

    // R-01: Public prayers also mask anonymous donor city/province
    const prayers = await request(app).get('/api/campaigns/prayers');
    expect(prayers.status).toBe(200);
    expect(prayers.body.data.prayers[0].wakif_name).toBe('Hamba Allah');
    expect(prayers.body.data.prayers[0].city).toBeNull();
    expect(prayers.body.data.prayers[0].province).toBeNull();

    // S-02 & R-03: Pending & Rejected disbursements hidden publicly; audit log masks account number
    const disbPending = await request(app)
      .post(`/api/campaigns/${camp.id}/disbursements`)
      .set('Authorization', `Bearer ${nazhirAToken}`)
      .send({
        amount: 200000,
        purpose: 'Pengadaan tensimeter dan perlengkapan medis tahap pertama.',
        bank_name: 'Bank Syariah Indonesia',
        bank_account_number: '7189004412',
        bank_account_holder: 'Nazhir Amanah',
      });
    expect(disbPending.status).toBe(201);

    // Public view sees 0 disbursements & no total_pending while status is PENDING
    const pubDisbBefore = await request(app).get(`/api/campaigns/${camp.slug}/disbursements`);
    expect(pubDisbBefore.status).toBe(200);
    expect(pubDisbBefore.body.data.disbursements).toHaveLength(0);
    expect(pubDisbBefore.body.data.summary.total_pending).toBeUndefined();

    // Owner Nazhir still receives total_pending in summary for DisbursementRequestModal
    const ownerDisbBefore = await request(app)
      .get(`/api/campaigns/${camp.slug}/disbursements`)
      .set('Authorization', `Bearer ${nazhirAToken}`);
    expect(ownerDisbBefore.status).toBe(200);
    expect(ownerDisbBefore.body.data.summary.total_pending).toBe(200000);

    // Approve disbursement & verify audit log does NOT store full raw bank account number
    const approveRes = await request(app)
      .patch(`/api/admin/disbursements/${disbPending.body.data.disbursement.id}/review`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        decision: 'DISBURSE',
        transfer_proof_url: 'https://storage.example.test/disbursements/proof.pdf',
      });
    expect(approveRes.status).toBe(200);

    const auditRes = await request(app)
      .get('/api/admin/audit-logs?action=APPROVE_DISBURSEMENT')
      .set('Authorization', `Bearer ${superAdminToken}`);
    expect(auditRes.body.data.logs[0].summary).not.toContain('7189004412');
    expect(auditRes.body.data.logs[0].summary).toContain('••••••4412');
  });

  it('S-07: Enforces fail-closed assertCampaignOwnership and rejects default JWT_SECRET in production', () => {
    const camp = { id: 'c1', createdById: 'owner-1' };
    expect(() => assertCampaignOwnership(camp, null)).toThrowError();
    expect(() => assertCampaignOwnership(camp, { id: 'owner-1', role: 'WAKIF' })).toThrowError();
    expect(() => assertCampaignOwnership(camp, { id: 'other', role: 'NAZHIR' })).toThrowError();
    expect(() => assertCampaignOwnership(camp, { id: 'owner-1', role: 'NAZHIR' })).not.toThrow();
    expect(() => assertCampaignOwnership(camp, { id: 'admin', role: 'SUPER_ADMIN' })).not.toThrow();

    const prodDefault = validateEnvObject({ NODE_ENV: 'production' });
    expect(prodDefault.success).toBe(false);

    const prodCustom = validateEnvObject({
      NODE_ENV: 'production',
      JWT_SECRET: 'super-strong-production-secret-key-64chars-2026',
    });
    expect(prodCustom.success).toBe(true);
  });
});
