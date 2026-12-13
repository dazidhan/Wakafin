import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { createApp } from '../src/app.js';
import { createAuthService } from '../src/services/authService.js';
import { createCampaignService } from '../src/services/campaignService.js';
import { createDonationService } from '../src/services/donationService.js';
import { createTransparencyService } from '../src/services/transparencyService.js';
import { createAdminService } from '../src/services/adminService.js';
import { createNazhirApplicationService } from '../src/services/nazhirApplicationService.js';
import { createInMemoryRepositories } from './helpers/inMemoryStore.js';

describe('Fase NG-2 — Dual-Gate Nazhir Governance, Campaign Approval Gate & Multi-Nazhir Isolation', () => {
  let app;
  let repos;
  let actors;
  let superAdminToken;
  let nazhirAToken;
  let nazhirBToken;
  let wakifToken;

  beforeEach(async () => {
    repos = createInMemoryRepositories();
    actors = await repos.seedDefaultActors();

    // Seed second independent Nazhir (Nazhir B) to test Multi-Nazhir Isolation
    const nazhirBHash = await bcrypt.hash('Nazhir123!', 10);
    await repos.userRepository.create({
      name: 'Yayasan Wakaf Nusantara B',
      email: 'nazhir2@wakafin.id',
      passwordHash: nazhirBHash,
      role: 'NAZHIR',
      isActive: true,
      province: 'Jawa Tengah',
      city: 'Kota Semarang',
    });

    const mockImageUpload = async ({ folder }) => `https://storage.example.test/${folder}/img.jpg`;
    const mockDocUpload = async ({ folder }) => `https://storage.example.test/${folder}/sk-dkm.pdf`;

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

    app = createApp({
      authService,
      campaignService,
      donationService,
      transparencyService,
      adminService,
      nazhirApplicationService,
    });

    const saLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'superadmin@wakafin.id', password: 'SuperAdmin123!' });
    superAdminToken = saLogin.body.data.token;

    const nALogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nazhir@wakafin.id', password: 'Nazhir123!' });
    nazhirAToken = nALogin.body.data.token;

    const nBLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nazhir2@wakafin.id', password: 'Nazhir123!' });
    nazhirBToken = nBLogin.body.data.token;

    const wLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'wakif1@wakafin.id', password: 'Wakif123!' });
    wakifToken = wLogin.body.data.token;
  });

  it('Gate 1 (Nazhir Application): rejects missing document/pact, enforces reject reason, and promotes WAKIF -> NAZHIR on APPROVE', async () => {
    const baseFields = {
      organization_name: 'DKM Masjid Al-Hidayah Sleman',
      organization_type: 'DKM_MASJID',
      legal_number: 'SK-DKM/042/KUA-SLM/XI/2026',
      province: 'DI Yogyakarta',
      city: 'Kabupaten Sleman',
      address: 'Dusun Kaliurang Selatan RT 04 RW 02, Pakem, Kabupaten Sleman',
      phone: '081855443322',
      profile_summary:
        'Dewan Kemakmuran Masjid yang mengelola kegiatan ibadah harian dan program wakaf masyarakat sekitar.',
      bank_name: 'Bank Syariah Indonesia (BSI)',
      bank_account_number: '7192837465',
      bank_account_holder: 'DKM Masjid Al-Hidayah Sleman',
    };

    // 1. Missing legal document -> 400 LEGAL_DOCUMENT_REQUIRED
    const noDocRes = await request(app)
      .post('/api/nazhir-applications')
      .set('Authorization', `Bearer ${wakifToken}`)
      .send({ ...baseFields, integrity_accepted: true });
    expect(noDocRes.status).toBe(400);
    expect(noDocRes.body.error.code).toBe('LEGAL_DOCUMENT_REQUIRED');

    // 2. Integrity pact false -> 400 INTEGRITY_PACT_REQUIRED
    const noPactRes = await request(app)
      .post('/api/nazhir-applications')
      .set('Authorization', `Bearer ${wakifToken}`)
      .field('organization_name', baseFields.organization_name)
      .field('organization_type', baseFields.organization_type)
      .field('legal_number', baseFields.legal_number)
      .field('province', baseFields.province)
      .field('city', baseFields.city)
      .field('address', baseFields.address)
      .field('phone', baseFields.phone)
      .field('profile_summary', baseFields.profile_summary)
      .field('bank_name', baseFields.bank_name)
      .field('bank_account_number', baseFields.bank_account_number)
      .field('bank_account_holder', baseFields.bank_account_holder)
      .field('integrity_accepted', 'false')
      .attach('legal_document', Buffer.from('%PDF-1.4'), {
        filename: 'sk-dkm.pdf',
        contentType: 'application/pdf',
      });
    expect(noPactRes.status).toBe(400);
    expect(noPactRes.body.error.code).toBe('INTEGRITY_PACT_REQUIRED');

    // 3. Invalid mime type (.txt) -> 400 INVALID_FILE_TYPE
    const badMimeRes = await request(app)
      .post('/api/nazhir-applications')
      .set('Authorization', `Bearer ${wakifToken}`)
      .field('organization_name', baseFields.organization_name)
      .field('organization_type', baseFields.organization_type)
      .field('legal_number', baseFields.legal_number)
      .field('province', baseFields.province)
      .field('city', baseFields.city)
      .field('address', baseFields.address)
      .field('phone', baseFields.phone)
      .field('profile_summary', baseFields.profile_summary)
      .field('bank_name', baseFields.bank_name)
      .field('bank_account_number', baseFields.bank_account_number)
      .field('bank_account_holder', baseFields.bank_account_holder)
      .field('integrity_accepted', 'true')
      .attach('legal_document', Buffer.from('plain text'), {
        filename: 'notes.txt',
        contentType: 'text/plain',
      });
    expect(badMimeRes.status).toBe(400);
    expect(badMimeRes.body.error.code).toBe('INVALID_FILE_TYPE');

    // 4. Valid PDF submission -> 201 PENDING
    const submitRes = await request(app)
      .post('/api/nazhir-applications')
      .set('Authorization', `Bearer ${wakifToken}`)
      .field('organization_name', baseFields.organization_name)
      .field('organization_type', baseFields.organization_type)
      .field('legal_number', baseFields.legal_number)
      .field('province', baseFields.province)
      .field('city', baseFields.city)
      .field('address', baseFields.address)
      .field('phone', baseFields.phone)
      .field('profile_summary', baseFields.profile_summary)
      .field('bank_name', baseFields.bank_name)
      .field('bank_account_number', baseFields.bank_account_number)
      .field('bank_account_holder', baseFields.bank_account_holder)
      .field('integrity_accepted', 'true')
      .attach('legal_document', Buffer.from('%PDF-1.4 mock'), {
        filename: 'sk-dkm.pdf',
        contentType: 'application/pdf',
      });
    expect(submitRes.status).toBe(201);
    const firstAppId = submitRes.body.data.application.id;
    expect(submitRes.body.data.application.status).toBe('PENDING');
    expect(submitRes.body.data.application.has_legal_document).toBe(true);
    expect(submitRes.body.data.application.legal_document_url).toBeUndefined();
    expect(submitRes.body.data.application.bank_name).toBe('Bank Syariah Indonesia (BSI)');
    expect(submitRes.body.data.application.bank_account_number).toBe('7192837465');

    // 5. Duplicate PENDING blocked -> 409
    const dupRes = await request(app)
      .post('/api/nazhir-applications')
      .set('Authorization', `Bearer ${wakifToken}`)
      .send({
        ...baseFields,
        integrity_accepted: true,
        legal_document_url: 'https://storage.example.test/legal-docs/sk.pdf',
      });
    expect(dupRes.status).toBe(409);
    expect(dupRes.body.error.code).toBe('PENDING_APPLICATION_EXISTS');

    // 6. Non-admin cannot view admin queue -> 403
    const forbiddenQueue = await request(app)
      .get('/api/admin/nazhir-applications')
      .set('Authorization', `Bearer ${nazhirAToken}`);
    expect(forbiddenQueue.status).toBe(403);

    // 7. Reject without valid reason -> 400
    const badReject = await request(app)
      .patch(`/api/admin/nazhir-applications/${firstAppId}/review`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ decision: 'REJECT', review_note: 'kurang' });
    expect(badReject.status).toBe(400);

    // 8. Valid reject -> REJECTED + user can re-apply
    const rejectRes = await request(app)
      .patch(`/api/admin/nazhir-applications/${firstAppId}/review`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        decision: 'REJECT',
        review_note: 'Nomor SK belum mencantumkan stempel KUA setempat, mohon unggah ulang.',
      });
    expect(rejectRes.status).toBe(200);
    expect(rejectRes.body.data.application.status).toBe('REJECTED');

    const resubmitApp = await request(app)
      .post('/api/nazhir-applications')
      .set('Authorization', `Bearer ${wakifToken}`)
      .send({
        ...baseFields,
        integrity_accepted: true,
        legal_document_url: 'https://storage.example.test/legal-docs/sk-revisi.pdf',
      });
    expect(resubmitApp.status).toBe(201);
    const secondAppId = resubmitApp.body.data.application.id;

    // 9. Super Admin APPROVE -> upgrades WAKIF to NAZHIR + logs audit
    const approveRes = await request(app)
      .patch(`/api/admin/nazhir-applications/${secondAppId}/review`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ decision: 'APPROVE' });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.application.status).toBe('APPROVED');
    expect(approveRes.body.data.application.applicant.role).toBe('NAZHIR');

    // Live role sync: existing token now passes /api/nazhir/ping!
    const pingRes = await request(app)
      .get('/api/nazhir/ping')
      .set('Authorization', `Bearer ${wakifToken}`);
    expect(pingRes.status).toBe(200);
    expect(pingRes.body.data.role).toBe('NAZHIR');

    // Audit trail recorded
    const logsRes = await request(app)
      .get('/api/admin/audit-logs')
      .set('Authorization', `Bearer ${superAdminToken}`);
    const actions = logsRes.body.data.logs.map((l) => l.action);
    expect(actions).toContain('APPROVE_NAZHIR_APPLICATION');
    expect(actions).toContain('REJECT_NAZHIR_APPLICATION');
  });

  it('Gate 2 (Campaign Approval Gate): NAZHIR campaign starts MENUNGGU_PERSETUJUAN, supports REJECT -> revise -> resubmit -> APPROVE, while SUPER_ADMIN publishes directly', async () => {
    // 1. NAZHIR creates campaign -> MENUNGGU_PERSETUJUAN
    const draftRes = await request(app)
      .post('/api/campaigns')
      .set('Authorization', `Bearer ${nazhirAToken}`)
      .send({
        title: 'Wakaf Panel Surya Masjid Al-Hidayah',
        description: 'Pengadaan sistem panel surya 3 kWp untuk penerangan masjid dan TPA.',
        target_amount: 10000000,
        unit_name: '1 Paket Sel Surya',
        unit_price: 100000,
        deadline: '2027-02-28T23:59:59.000Z',
        nazhir_contact: 'nazhir@wakafin.id',
      });
    expect(draftRes.status).toBe(201);
    const draft = draftRes.body.data.campaign;
    expect(draft.status).toBe('MENUNGGU_PERSETUJUAN');
    expect(draft.created_by_id).toBe(actors.nazhir.id);
    expect(draft.nazhir.organization_name).toBe('Nazhir Amanah');
    expect(draft.nazhir.is_verified).toBe(true);

    // 2. Hidden from public list & public detail, and checkout blocked (409)
    const pubList = await request(app).get('/api/campaigns');
    expect(pubList.body.data.campaigns).toHaveLength(0);

    const guestDetail = await request(app).get(`/api/campaigns/${draft.slug}`);
    expect(guestDetail.status).toBe(404);

    // Owner can preview their own draft
    const ownerDetail = await request(app)
      .get(`/api/campaigns/${draft.slug}`)
      .set('Authorization', `Bearer ${nazhirAToken}`);
    expect(ownerDetail.status).toBe(200);

    // Checkout blocked while unapproved
    const blockedCheckout = await request(app)
      .post('/api/donations/checkout')
      .set('Authorization', `Bearer ${wakifToken}`)
      .send({ campaign_id: draft.id, amount: 50000, ikrar_accepted: true });
    expect(blockedCheckout.status).toBe(409);
    expect(blockedCheckout.body.error.code).toBe('CAMPAIGN_NOT_OPEN');

    // Milestone blocked while unapproved
    const blockedMs = await request(app)
      .post(`/api/campaigns/${draft.id}/milestones`)
      .set('Authorization', `Bearer ${nazhirAToken}`)
      .send({
        phase: 'PENGADAAN',
        title: 'Mulai pengadaan',
        description: 'Uji blokir milestone pada program belum disetujui.',
      });
    expect(blockedMs.status).toBe(409);
    expect(blockedMs.body.error.code).toBe('CAMPAIGN_NOT_APPROVED');

    // 3. Super Admin rejects with note -> DITOLAK
    const rejectRes = await request(app)
      .patch(`/api/admin/campaigns/${draft.id}/review`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        decision: 'REJECT',
        review_note: 'Mohon lengkapi rincian spesifikasi inverter dan lokasi pemasangan panel.',
      });
    expect(rejectRes.status).toBe(200);
    expect(rejectRes.body.data.campaign.status).toBe('DITOLAK');
    expect(rejectRes.body.data.campaign.review_note).toContain('inverter');

    // 4. Owner edits and resubmits -> back to MENUNGGU_PERSETUJUAN
    await request(app)
      .patch(`/api/campaigns/${draft.id}`)
      .set('Authorization', `Bearer ${nazhirAToken}`)
      .send({
        description:
          'Pengadaan sistem panel surya 3 kWp lengkap inverter hybrid 3000W untuk Masjid Al-Hidayah Sleman.',
      });

    const resubmitRes = await request(app)
      .post(`/api/campaigns/${draft.id}/resubmit`)
      .set('Authorization', `Bearer ${nazhirAToken}`);
    expect(resubmitRes.status).toBe(200);
    expect(resubmitRes.body.data.campaign.status).toBe('MENUNGGU_PERSETUJUAN');
    expect(resubmitRes.body.data.campaign.review_note).toBeNull();

    // 5. Super Admin approves -> PENGGALANGAN & publicly visible
    const approveRes = await request(app)
      .patch(`/api/admin/campaigns/${draft.id}/review`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ decision: 'APPROVE' });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.campaign.status).toBe('PENGGALANGAN');

    // 6. SUPER_ADMIN creates campaign -> directly PENGGALANGAN
    const saCampaignRes = await request(app)
      .post('/api/campaigns')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        title: 'Wakaf Sumur Bor Program Pusat',
        description: 'Program resmi yang langsung ditayangkan oleh Super Admin pusat.',
        target_amount: 8000000,
        unit_name: '1 Meter Pipa',
        unit_price: 100000,
        deadline: '2027-02-28T23:59:59.000Z',
        nazhir_contact: 'pusat@wakafin.id',
      });
    expect(saCampaignRes.status).toBe(201);
    expect(saCampaignRes.body.data.campaign.status).toBe('PENGGALANGAN');

    const pubListAfter = await request(app).get('/api/campaigns');
    expect(pubListAfter.body.data.campaigns).toHaveLength(2);
  });

  it('Multi-Nazhir Isolation & Certificate Nazhir Identity: blocks Nazhir B (403) from mutating Nazhir A campaign and shows Nazhir on certificate', async () => {
    // Give Nazhir A an APPROVED application so organization_name resolves from lembaga profile
    await repos.nazhirApplicationRepository.create({
      userId: actors.nazhir.id,
      organizationName: 'Lembaga Wakaf Amanah Nusantara',
      organizationType: 'LEMBAGA_WAKAF',
      legalNumber: 'BWI-3.3.00412/2025',
      province: 'DKI Jakarta',
      city: 'Jakarta Selatan',
      address: 'Jl. Kemang Timur No. 28',
      phone: '081234567890',
      profileSummary: 'Lembaga nazhir terdaftar pengelola aset fisik umat.',
      legalDocumentUrl: 'https://storage.example.test/legal-docs/bwi.pdf',
      integrityAccepted: true,
      status: 'APPROVED',
      reviewedById: actors.superAdmin.id,
      reviewedAt: new Date(),
    });

    // Nazhir A creates campaign & Super Admin approves
    const createRes = await request(app)
      .post('/api/campaigns')
      .set('Authorization', `Bearer ${nazhirAToken}`)
      .send({
        title: 'Wakaf Perpustakaan Desa Mandiri',
        description: 'Pengadaan rak buku dan 300 koleksi bacaan santri.',
        target_amount: 5000000,
        unit_name: '1 Paket Buku',
        unit_price: 100000,
        deadline: '2027-02-28T23:59:59.000Z',
        nazhir_contact: 'nazhir@wakafin.id',
      });
    const campId = createRes.body.data.campaign.id;

    await request(app)
      .patch(`/api/admin/campaigns/${campId}/review`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ decision: 'APPROVE' });

    // Settle 1 donation so ledger has balance & certificate exists
    const checkout = await request(app)
      .post('/api/donations/checkout')
      .set('Authorization', `Bearer ${wakifToken}`)
      .send({ campaign_id: campId, package_qty: 2, ikrar_accepted: true });

    const settle = await request(app)
      .post(`/api/donations/${checkout.body.data.order_id}/check-status`)
      .set('Authorization', `Bearer ${wakifToken}`);
    const certCode = settle.body.data.certificate.certificate_code;

    // Nazhir B sees 0 campaigns in /api/campaigns/mine
    const nazhirBMine = await request(app)
      .get('/api/campaigns/mine')
      .set('Authorization', `Bearer ${nazhirBToken}`);
    expect(nazhirBMine.body.data.campaigns).toHaveLength(0);

    // Nazhir B blocked (403 FORBIDDEN_CAMPAIGN_OWNER) on edit, delete, status, expense, milestone
    const editB = await request(app)
      .patch(`/api/campaigns/${campId}`)
      .set('Authorization', `Bearer ${nazhirBToken}`)
      .send({ title: 'Coba Ubah Judul Orang Lain' });
    expect(editB.status).toBe(403);
    expect(editB.body.error.code).toBe('FORBIDDEN_CAMPAIGN_OWNER');

    const delB = await request(app)
      .delete(`/api/campaigns/${campId}`)
      .set('Authorization', `Bearer ${nazhirBToken}`);
    expect(delB.status).toBe(403);
    expect(delB.body.error.code).toBe('FORBIDDEN_CAMPAIGN_OWNER');

    const statusB = await request(app)
      .patch(`/api/campaigns/${campId}/status`)
      .set('Authorization', `Bearer ${nazhirBToken}`)
      .send({
        action: 'CLOSE_CAMPAIGN',
        closure_note: 'Mencoba menutup program milik nazhir lain secara tidak sah.',
      });
    expect(statusB.status).toBe(403);
    expect(statusB.body.error.code).toBe('FORBIDDEN_CAMPAIGN_OWNER');

    const expB = await request(app)
      .post(`/api/campaigns/${campId}/expenses`)
      .set('Authorization', `Bearer ${nazhirBToken}`)
      .field('amount', '50000')
      .field('description', 'Mencoba catat pengeluaran di program Nazhir A')
      .attach('receipt', Buffer.from('jpg'), { filename: 'nota.jpg', contentType: 'image/jpeg' });
    expect(expB.status).toBe(403);
    expect(expB.body.error.code).toBe('FORBIDDEN_CAMPAIGN_OWNER');

    const msB = await request(app)
      .post(`/api/campaigns/${campId}/milestones`)
      .set('Authorization', `Bearer ${nazhirBToken}`)
      .send({
        phase: 'PENGADAAN',
        title: 'Update tidak sah',
        description: 'Mencoba update milestone program Nazhir A.',
      });
    expect(msB.status).toBe(403);
    expect(msB.body.error.code).toBe('FORBIDDEN_CAMPAIGN_OWNER');

    // Nazhir A (owner) CAN edit & record expense on their own campaign
    const expA = await request(app)
      .post(`/api/campaigns/${campId}/expenses`)
      .set('Authorization', `Bearer ${nazhirAToken}`)
      .field('amount', '50000')
      .field('description', 'Pembelian rak buku tahap pertama')
      .attach('receipt', Buffer.from('jpg'), { filename: 'nota.jpg', contentType: 'image/jpeg' });
    expect(expA.status).toBe(201);

    // Public certificate verification & /donations/me include verified Nazhir organization name
    const certRes = await request(app).get(`/api/certificates/${certCode}`);
    expect(certRes.status).toBe(200);
    expect(certRes.body.data.campaign.nazhir_name).toBe('Lembaga Wakaf Amanah Nusantara');
    expect(certRes.body.data.campaign.nazhir.is_verified).toBe(true);

    const myDonations = await request(app)
      .get('/api/donations/me')
      .set('Authorization', `Bearer ${wakifToken}`);
    expect(myDonations.body.data.donations[0].nazhir_name).toBe('Lembaga Wakaf Amanah Nusantara');
  });
});
