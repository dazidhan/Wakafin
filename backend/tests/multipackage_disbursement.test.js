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
import { createDisbursementService } from '../src/services/disbursementService.js';
import { createInMemoryRepositories } from './helpers/inMemoryStore.js';

describe('Fase ME-2 — Multi-Paket Aset (Opsi 2A) & Escrow Disbursement Workflow (Opsi 3A)', () => {
  let app;
  let repos;
  let actors;
  let superAdminToken;
  let nazhirAToken;
  let nazhirBToken;
  let wakifToken;
  let lastMidtransPayload;

  beforeEach(async () => {
    repos = createInMemoryRepositories();
    actors = await repos.seedDefaultActors();
    lastMidtransPayload = null;

    // Seed Nazhir B for Multi-Nazhir Isolation checks
    const nazhirBHash = await bcrypt.hash('Nazhir123!', 10);
    await repos.userRepository.create({
      name: 'Yayasan Wakaf Mandiri B',
      email: 'nazhir2@wakafin.id',
      passwordHash: nazhirBHash,
      role: 'NAZHIR',
      isActive: true,
      province: 'Jawa Tengah',
      city: 'Kota Semarang',
    });

    // Seed approved Nazhir A institutional application with verified bank account
    await repos.nazhirApplicationRepository.create({
      userId: actors.nazhir.id,
      organizationName: 'Lembaga Wakaf Amanah Nusantara',
      organizationType: 'LEMBAGA_WAKAF',
      legalNumber: 'BWI-3.3.00412/2025',
      province: 'DKI Jakarta',
      city: 'Jakarta Selatan',
      address: 'Jl. Kemang Timur No. 28, Pasar Minggu',
      phone: '081234567890',
      profileSummary: 'Lembaga nazhir terdaftar pengelola aset fisik umat.',
      legalDocumentUrl: 'https://storage.example.test/legal-docs/bwi.pdf',
      bankName: 'Bank Syariah Indonesia (BSI)',
      bankAccountNumber: '7189004412',
      bankAccountHolder: 'Lembaga Wakaf Amanah Nusantara',
      integrityAccepted: true,
      status: 'APPROVED',
      reviewedById: actors.superAdmin.id,
      reviewedAt: new Date(),
    });

    const mockImageUpload = async ({ folder }) => `https://storage.example.test/${folder}/img.jpg`;
    const mockDocUpload = async ({ folder }) => `https://storage.example.test/${folder}/proof.pdf`;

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
        createSnapToken: async (payload) => {
          lastMidtransPayload = payload;
          return { token: `snap-${payload.orderId}` };
        },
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

  it('Multi-Paket Aset: creates 1-4 packages, rejects invalid counts/prices, and persists selected package_label through Midtrans, Certificate, and Buku Kas', async () => {
    const baseCampaign = {
      title: 'Wakaf Asrama Santri Pesantren Al-Barokah',
      description: 'Pembangunan ruang asrama dan pengadaan fasilitas belajar santri penghafal Al-Quran.',
      target_amount: 1000000,
      unit_name: '1 Sak Semen',
      unit_price: 75000,
      deadline: '2027-06-30T23:59:59.000Z',
      nazhir_contact: 'nazhir@wakafin.id',
    };

    // 1. Rejects > 4 packages
    const tooManyRes = await request(app)
      .post('/api/campaigns')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        ...baseCampaign,
        unit_packages: [
          { name: 'Paket 1', price: 50000 },
          { name: 'Paket 2', price: 100000 },
          { name: 'Paket 3', price: 150000 },
          { name: 'Paket 4', price: 200000 },
          { name: 'Paket 5', price: 250000 },
        ],
      });
    expect(tooManyRes.status).toBe(400);

    // 2. Rejects package price exceeding target_amount
    const tooExpensiveRes = await request(app)
      .post('/api/campaigns')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        ...baseCampaign,
        unit_packages: [
          { name: '1 Sak Semen', price: 75000 },
          { name: '1 Paket Material Besar', price: 1500000 },
        ],
      });
    expect(tooExpensiveRes.status).toBe(400);

    // 3. Valid 3-package campaign creation syncs legacy unit_name/unit_price to Package #1
    const createRes = await request(app)
      .post('/api/campaigns')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        ...baseCampaign,
        unit_packages: [
          { name: '1 Sak Semen Portland', price: 75000 },
          { name: '1 Meter Keramik Lantai', price: 200000 },
          { name: '1 Set Meja & Rak Santri', price: 450000 },
        ],
      });
    expect(createRes.status).toBe(201);
    const camp = createRes.body.data.campaign;
    expect(camp.unit_name).toBe('1 Sak Semen Portland');
    expect(camp.unit_price).toBe(75000);
    expect(camp.unit_packages).toHaveLength(3);
    expect(camp.unit_packages[1].name).toBe('1 Meter Keramik Lantai');
    expect(camp.unit_packages[1].price).toBe(200000);

    // 4. Checkout with package_index = 1 (Package #2) & qty = 2 -> Rp 400.000
    const checkoutPkg = await request(app)
      .post('/api/donations/checkout')
      .set('Authorization', `Bearer ${wakifToken}`)
      .send({
        campaign_id: camp.id,
        package_index: 1,
        package_qty: 2,
        ikrar_accepted: true,
        prayer_note: 'Semoga ruang belajar santri membawa keberkahan ilmu.',
      });
    expect(checkoutPkg.status).toBe(201);
    expect(checkoutPkg.body.data.amount).toBe(400000);
    expect(checkoutPkg.body.data.donation.package_label).toBe('1 Meter Keramik Lantai');
    expect(lastMidtransPayload.item.name).toContain('1 Meter Keramik Lantai');
    expect(lastMidtransPayload.item.unitPrice).toBe(200000);
    expect(lastMidtransPayload.item.quantity).toBe(2);

    // 5. Overfunding guard on package_index = 2 (qty = 3 -> Rp 1.350.000 > target Rp 1.000.000)
    const overfundRes = await request(app)
      .post('/api/donations/checkout')
      .set('Authorization', `Bearer ${wakifToken}`)
      .send({
        campaign_id: camp.id,
        package_index: 2,
        package_qty: 3,
        ikrar_accepted: true,
      });
    expect(overfundRes.status).toBe(400);
    expect(overfundRes.body.error.code).toBe('OVERFUNDING_EXCEEDED');

    // 6. Settle Package #2 donation -> Certificate & Buku Kas reflect Package #2 label
    const settlePkg = await request(app)
      .post(`/api/donations/${checkoutPkg.body.data.order_id}/check-status`)
      .set('Authorization', `Bearer ${wakifToken}`);
    expect(settlePkg.status).toBe(200);
    const certCode = settlePkg.body.data.certificate.certificate_code;
    expect(settlePkg.body.data.certificate.package_label).toBe('1 Meter Keramik Lantai');

    const verifyCert = await request(app).get(`/api/certificates/${certCode}`);
    expect(verifyCert.status).toBe(200);
    expect(verifyCert.body.data.package_label).toBe('1 Meter Keramik Lantai');
    expect(verifyCert.body.data.package_qty).toBe(2);

    // 7. Flexible Micro-Wakaf (Rp 10.000 without package_qty) works seamlessly on multi-package campaign
    const microCheckout = await request(app)
      .post('/api/donations/checkout')
      .set('Authorization', `Bearer ${wakifToken}`)
      .send({
        campaign_id: camp.id,
        amount: 10000,
        ikrar_accepted: true,
      });
    expect(microCheckout.status).toBe(201);
    expect(microCheckout.body.data.amount).toBe(10000);
    expect(microCheckout.body.data.donation.package_qty).toBeNull();
    expect(microCheckout.body.data.donation.package_label).toBeNull();

    await request(app)
      .post(`/api/donations/${microCheckout.body.data.order_id}/check-status`)
      .set('Authorization', `Bearer ${wakifToken}`);

    // Verify Buku Kas MASUK descriptions for both transactions
    const ledgerRes = await request(app).get(`/api/campaigns/${camp.id}/ledger`);
    expect(ledgerRes.status).toBe(200);
    const descriptions = ledgerRes.body.data.entries.map((e) => e.description);
    expect(descriptions.some((d) => d.includes('2 paket 1 Meter Keramik Lantai'))).toBe(true);
    expect(
      descriptions.some((d) => d.includes('Wakaf patungan dari') && d.includes('10.000'))
    ).toBe(true);

    // Verify detail campaign recent_donors exposes package_label
    const detailRes = await request(app).get(`/api/campaigns/${camp.slug}`);
    expect(detailRes.status).toBe(200);
    expect(
      detailRes.body.data.campaign.recent_donors.some(
        (d) => d.package_label === '1 Meter Keramik Lantai'
      )
    ).toBe(true);
  });

  it('Escrow Disbursement Workflow: auto-resolves verified bank, enforces ownership & anti-double-disbursement, requires transfer proof on DISBURSE, and masks bank publicly', async () => {
    // 1. Nazhir A creates campaign (starts MENUNGGU_PERSETUJUAN)
    const draftRes = await request(app)
      .post('/api/campaigns')
      .set('Authorization', `Bearer ${nazhirAToken}`)
      .send({
        title: 'Wakaf Sumur Bor Air Bersih Desa Harapan',
        description: 'Pengeboran sumur air bersih kedalaman 60 meter lengkap pompa dan tandon.',
        target_amount: 5000000,
        unit_name: '1 Meter Pengeboran',
        unit_price: 250000,
        deadline: '2027-06-30T23:59:59.000Z',
        nazhir_contact: 'nazhir@wakafin.id',
      });
    const campId = draftRes.body.data.campaign.id;

    // Disbursement blocked on unapproved campaign -> 409 CAMPAIGN_NOT_APPROVED
    const unapprovedReq = await request(app)
      .post(`/api/campaigns/${campId}/disbursements`)
      .set('Authorization', `Bearer ${nazhirAToken}`)
      .send({
        amount: 100000,
        purpose: 'Uang muka pengeboran sumur tahap awal untuk survei lokasi.',
      });
    expect(unapprovedReq.status).toBe(409);
    expect(unapprovedReq.body.error.code).toBe('CAMPAIGN_NOT_APPROVED');

    // Approve campaign & settle Rp 1.000.000 donation into Escrow
    await request(app)
      .patch(`/api/admin/campaigns/${campId}/review`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ decision: 'APPROVE' });

    const checkout = await request(app)
      .post('/api/donations/checkout')
      .set('Authorization', `Bearer ${wakifToken}`)
      .send({ campaign_id: campId, package_qty: 4, ikrar_accepted: true });

    await request(app)
      .post(`/api/donations/${checkout.body.data.order_id}/check-status`)
      .set('Authorization', `Bearer ${wakifToken}`);

    // 2. Nazhir B blocked from requesting disbursement on Nazhir A's campaign -> 403
    const forbiddenReq = await request(app)
      .post(`/api/campaigns/${campId}/disbursements`)
      .set('Authorization', `Bearer ${nazhirBToken}`)
      .send({
        amount: 300000,
        purpose: 'Mencoba mengajukan pencairan pada program nazhir lain.',
      });
    expect(forbiddenReq.status).toBe(403);
    expect(forbiddenReq.body.error.code).toBe('FORBIDDEN_CAMPAIGN_OWNER');

    // 3. Nazhir A requests Rp 600.000 -> auto-resolves institutional BSI account from approved application
    const req1 = await request(app)
      .post(`/api/campaigns/${campId}/disbursements`)
      .set('Authorization', `Bearer ${nazhirAToken}`)
      .send({
        amount: 600000,
        purpose: 'Pembelian pipa casing PVC dan pembayaran DP tukang pengeboran tahap 1.',
      });
    expect(req1.status).toBe(201);
    const disb1 = req1.body.data.disbursement;
    expect(disb1.status).toBe('PENDING');
    expect(disb1.bank_name).toBe('Bank Syariah Indonesia (BSI)');
    expect(disb1.bank_account_number).toBe('7189004412');
    expect(disb1.bank_account_holder).toBe('Lembaga Wakaf Amanah Nusantara');

    // 4. Anti-double-disbursement: availableEscrow is now Rp 400.000, requesting Rp 500.000 fails (400)
    const overDisb = await request(app)
      .post(`/api/campaigns/${campId}/disbursements`)
      .set('Authorization', `Bearer ${nazhirAToken}`)
      .send({
        amount: 500000,
        purpose: 'Pengajuan kedua yang sengaja melebihi sisa saldo Escrow tersedia.',
      });
    expect(overDisb.status).toBe(400);
    expect(overDisb.body.error.code).toBe('INSUFFICIENT_ESCROW_BALANCE');

    // 5. Super Admin DISBURSE without transfer proof -> 400 TRANSFER_PROOF_REQUIRED
    const noProofRes = await request(app)
      .patch(`/api/admin/disbursements/${disb1.id}/review`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ decision: 'DISBURSE' });
    expect(noProofRes.status).toBe(400);
    expect(noProofRes.body.error.code).toBe('TRANSFER_PROOF_REQUIRED');

    // 6. Super Admin REJECT without >=10 char note -> 400
    const badReject = await request(app)
      .patch(`/api/admin/disbursements/${disb1.id}/review`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ decision: 'REJECT', review_note: 'kurang' });
    expect(badReject.status).toBe(400);

    // 7. Super Admin valid REJECT -> REJECTED and restores availableEscrow to Rp 1.000.000
    const rejectRes = await request(app)
      .patch(`/api/admin/disbursements/${disb1.id}/review`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        decision: 'REJECT',
        review_note: 'Mohon lampirkan rincian spesifikasi pompa air sebelum pencairan tahap pertama.',
      });
    expect(rejectRes.status).toBe(200);
    expect(rejectRes.body.data.disbursement.status).toBe('REJECTED');

    // Now Nazhir A can request Rp 750.000 (proves rejected Rp 600.000 restored availableEscrow)
    const req2 = await request(app)
      .post(`/api/campaigns/${campId}/disbursements`)
      .set('Authorization', `Bearer ${nazhirAToken}`)
      .send({
        amount: 750000,
        purpose: 'Pengadaan pompa submersible 1.5 HP dan pipa casing PVC lengkap RAB vendor.',
      });
    expect(req2.status).toBe(201);
    const disb2Id = req2.body.data.disbursement.id;

    // 8. Super Admin DISBURSE with mandatory PDF transfer proof -> 200 DISBURSED
    const approveRes = await request(app)
      .patch(`/api/admin/disbursements/${disb2Id}/review`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .field('decision', 'DISBURSE')
      .field('review_note', 'Dana tahap pertama dicairkan via BI-FAST ke rekening BSI lembaga.')
      .attach('transfer_proof', Buffer.from('%PDF-1.4 mock transfer proof'), {
        filename: 'bukti-transfer-bsi.pdf',
        contentType: 'application/pdf',
      });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.disbursement.status).toBe('DISBURSED');
    expect(approveRes.body.data.disbursement.transfer_proof_url).toContain('/disbursements/');

    // 9. Public endpoint masks bank account number, hides REJECTED/PENDING rows & internal fields
    const pubDisb = await request(app).get(`/api/campaigns/${campId}/disbursements`);
    expect(pubDisb.status).toBe(200);
    expect(pubDisb.body.data.summary).toEqual({
      collected_amount: 1000000,
      total_disbursed: 750000,
      available_escrow: 250000,
    });
    expect(pubDisb.body.data.disbursements).toHaveLength(1);
    expect(pubDisb.body.data.disbursements[0].status).toBe('DISBURSED');
    expect(pubDisb.body.data.disbursements[0].bank_account_number).toBe('••••••4412');
    expect(pubDisb.body.data.disbursements[0].requested_by.email).toBeUndefined();
    expect(pubDisb.body.data.disbursements[0].requested_by.id).toBeUndefined();
    expect(pubDisb.body.data.disbursements[0].review_note).toBeNull();

    // 10. Nazhir & Admin private endpoints return unmasked bank account + audit logs recorded
    const myDisb = await request(app)
      .get('/api/disbursements/mine')
      .set('Authorization', `Bearer ${nazhirAToken}`);
    expect(myDisb.status).toBe(200);
    expect(myDisb.body.data.summary.disbursed).toBe(1);
    expect(myDisb.body.data.summary.rejected).toBe(1);
    expect(myDisb.body.data.disbursements[0].bank_account_number).toBe('7189004412');

    const adminQueue = await request(app)
      .get('/api/admin/disbursements?status=DISBURSED')
      .set('Authorization', `Bearer ${superAdminToken}`);
    expect(adminQueue.status).toBe(200);
    expect(adminQueue.body.data.disbursements).toHaveLength(1);

    const auditRes = await request(app)
      .get('/api/admin/audit-logs')
      .set('Authorization', `Bearer ${superAdminToken}`);
    const actions = auditRes.body.data.logs.map((l) => l.action);
    expect(actions).toContain('REQUEST_DISBURSEMENT');
    expect(actions).toContain('REJECT_DISBURSEMENT');
    expect(actions).toContain('APPROVE_DISBURSEMENT');
  });
});
