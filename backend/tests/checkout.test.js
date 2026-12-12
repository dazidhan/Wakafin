import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { createAuthService } from '../src/services/authService.js';
import { createCampaignService } from '../src/services/campaignService.js';
import { createDonationService } from '../src/services/donationService.js';
import { createInMemoryRepositories } from './helpers/inMemoryStore.js';

describe('Sprint 2 Fase 2B — Checkout Ikrar (T1), Overfunding Guard (T2), Pending Isolation (T3)', () => {
  let app;
  let repos;
  let wakifToken;
  let openCampaign;
  let fundedCampaign;
  let lastMidtransRequest;

  beforeEach(async () => {
    repos = createInMemoryRepositories();
    await repos.seedDefaultActors();

    openCampaign = await repos.campaignRepository.create({
      title: 'Wakaf Sumur Bor',
      slug: 'wakaf-sumur-bor',
      description: 'Pengadaan sumur bor air bersih.',
      bannerUrl: 'https://example.test/banner.jpg',
      targetAmount: BigInt(500000),
      collectedAmount: BigInt(300000), // sisa_target = 200.000 (maks 2 paket @ 100.000)
      unitName: '1 Meter Pipa',
      unitPrice: BigInt(100000),
      status: 'PENGGALANGAN',
      deadline: new Date('2026-12-31T23:59:59.000Z'),
      nazhirContact: 'nazhir@wakafin.id',
    });

    fundedCampaign = await repos.campaignRepository.create({
      title: 'Wakaf Sudah Terdanai',
      slug: 'wakaf-sudah-terdanai',
      description: 'Sudah 100% terdanai.',
      bannerUrl: 'https://example.test/banner2.jpg',
      targetAmount: BigInt(500000),
      collectedAmount: BigInt(500000),
      unitName: '1 Paket',
      unitPrice: BigInt(100000),
      status: 'TERDANAI',
      deadline: new Date('2026-12-31T23:59:59.000Z'),
      nazhirContact: 'nazhir@wakafin.id',
    });

    const authService = createAuthService(repos.userRepository);
    const campaignService = createCampaignService({ campaignRepository: repos.campaignRepository });
    lastMidtransRequest = null;
    const donationService = createDonationService({
      campaignRepository: repos.campaignRepository,
      donationRepository: repos.donationRepository,
      userRepository: repos.userRepository,
      midtransClient: {
        createSnapToken: async (reqPayload) => {
          lastMidtransRequest = reqPayload;
          return { token: `snap-${reqPayload.orderId}` };
        },
        fetchTransactionStatus: async () => ({ transaction_status: 'pending' }),
      },
      midtransServerKey: 'test-server-key',
    });

    app = createApp({ authService, campaignService, donationService });

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'wakif1@wakafin.id', password: 'Wakif123!' });
    wakifToken = loginRes.body.data.token;
  });

  it('T1: Rejects checkout with 400 IKRAR_REQUIRED when ikrar_accepted is false', async () => {
    const res = await request(app)
      .post('/api/donations/checkout')
      .set('Authorization', `Bearer ${wakifToken}`)
      .send({
        campaign_id: openCampaign.id,
        package_qty: 1,
        ikrar_accepted: false,
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('IKRAR_REQUIRED');
  });

  it('T2: Rejects checkout with 400 OVERFUNDING_EXCEEDED when qty * unit_price exceeds sisa_target', async () => {
    const res = await request(app)
      .post('/api/donations/checkout')
      .set('Authorization', `Bearer ${wakifToken}`)
      .send({
        campaign_id: openCampaign.id,
        package_qty: 3, // 300.000 > sisa_target 200.000
        ikrar_accepted: true,
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('OVERFUNDING_EXCEEDED');
  });

  it('T5: Rejects checkout with 409 CAMPAIGN_NOT_OPEN when campaign is already TERDANAI', async () => {
    const res = await request(app)
      .post('/api/donations/checkout')
      .set('Authorization', `Bearer ${wakifToken}`)
      .send({
        campaign_id: fundedCampaign.id,
        package_qty: 1,
        ikrar_accepted: true,
      });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CAMPAIGN_NOT_OPEN');
  });

  it('T3: Valid checkout creates PENDING donation with snap_token without changing collected_amount', async () => {
    const res = await request(app)
      .post('/api/donations/checkout')
      .set('Authorization', `Bearer ${wakifToken}`)
      .send({
        campaign_id: openCampaign.id,
        package_qty: 2,
        ikrar_accepted: true,
        is_anonymous: false,
      });

    expect(res.status).toBe(201);
    expect(res.body.data.snap_token).toContain('snap-WKF-');
    expect(res.body.data.amount).toBe(200000);
    expect(res.body.data.donation.payment_status).toBe('PENDING');

    const storedCampaign = await repos.campaignRepository.findById(openCampaign.id);
    expect(Number(storedCampaign.collectedAmount)).toBe(300000);
    expect(repos.stores.certificates.size).toBe(0);
    expect(repos.stores.ledgerEntries.size).toBe(0);
  });

  it('Flexible Micro-Wakaf: Accepts custom amount Rp 10.000 with package_qty=null and matching Midtrans item_details', async () => {
    const res = await request(app)
      .post('/api/donations/checkout')
      .set('Authorization', `Bearer ${wakifToken}`)
      .send({
        campaign_id: openCampaign.id,
        amount: 10000,
        ikrar_accepted: true,
        is_anonymous: false,
      });

    expect(res.status).toBe(201);
    expect(res.body.data.amount).toBe(10000);
    expect(res.body.data.donation.package_qty).toBeNull();
    expect(res.body.data.donation.unit_price).toBe(100000);
    expect(lastMidtransRequest.amount).toBe(10000);
    expect(lastMidtransRequest.item.unitPrice).toBe(10000);
    expect(lastMidtransRequest.item.quantity).toBe(1);
  });

  it('Flexible Micro-Wakaf: Rejects custom amount below Rp 10.000 with 400 MIN_AMOUNT_NOT_MET when sisa_target >= 10.000', async () => {
    const res = await request(app)
      .post('/api/donations/checkout')
      .set('Authorization', `Bearer ${wakifToken}`)
      .send({
        campaign_id: openCampaign.id,
        amount: 5000,
        ikrar_accepted: true,
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('MIN_AMOUNT_NOT_MET');
  });

  it('Flexible Micro-Wakaf: Allows exact remaining amount < Rp 10.000 to close campaign target cleanly', async () => {
    const almostDone = await repos.campaignRepository.create({
      title: 'Wakaf Sisa Kecil',
      slug: 'wakaf-sisa-kecil',
      description: 'Tinggal Rp 5.000 lagi.',
      bannerUrl: 'https://example.test/sisa.jpg',
      targetAmount: BigInt(100000),
      collectedAmount: BigInt(95000),
      unitName: '1 Meter Pipa',
      unitPrice: BigInt(100000),
      status: 'PENGGALANGAN',
      deadline: new Date('2026-12-31T23:59:59.000Z'),
      nazhirContact: 'nazhir@wakafin.id',
    });

    const res = await request(app)
      .post('/api/donations/checkout')
      .set('Authorization', `Bearer ${wakifToken}`)
      .send({
        campaign_id: almostDone.id,
        amount: 5000,
        ikrar_accepted: true,
      });

    expect(res.status).toBe(201);
    expect(res.body.data.amount).toBe(5000);
    expect(res.body.data.donation.package_qty).toBeNull();
  });

  it('Flexible Micro-Wakaf (T2): Rejects custom amount exceeding sisa_target with 400 OVERFUNDING_EXCEEDED', async () => {
    const res = await request(app)
      .post('/api/donations/checkout')
      .set('Authorization', `Bearer ${wakifToken}`)
      .send({
        campaign_id: openCampaign.id,
        amount: 250000, // sisa_target = 200.000
        ikrar_accepted: true,
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('OVERFUNDING_EXCEEDED');
  });

  it('Prayer Note (HP-2): Stores optional trimmed prayer_note on checkout and rejects notes > 400 chars', async () => {
    const okRes = await request(app)
      .post('/api/donations/checkout')
      .set('Authorization', `Bearer ${wakifToken}`)
      .send({
        campaign_id: openCampaign.id,
        amount: 25000,
        ikrar_accepted: true,
        prayer_note: '  Semoga menjadi amal jariyah untuk orang tua kami  ',
      });

    expect(okRes.status).toBe(201);
    expect(okRes.body.data.donation.prayer_note).toBe(
      'Semoga menjadi amal jariyah untuk orang tua kami'
    );

    const tooLong = await request(app)
      .post('/api/donations/checkout')
      .set('Authorization', `Bearer ${wakifToken}`)
      .send({
        campaign_id: openCampaign.id,
        amount: 25000,
        ikrar_accepted: true,
        prayer_note: 'a'.repeat(401),
      });

    expect(tooLong.status).toBe(400);
    expect(tooLong.body.error.code).toBe('VALIDATION_ERROR');
  });
});
