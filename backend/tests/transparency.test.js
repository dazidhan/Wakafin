import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { createAuthService } from '../src/services/authService.js';
import { createCampaignService } from '../src/services/campaignService.js';
import { createDonationService } from '../src/services/donationService.js';
import { createTransparencyService } from '../src/services/transparencyService.js';
import { createInMemoryRepositories } from './helpers/inMemoryStore.js';

describe('Sprint 3 Fase 3A — Verify QR (T7), Buku Kas, Milestones & Closure Note (T8)', () => {
  let app;
  let repos;
  let nazhirToken;
  let wakifToken;
  let campaign;

  beforeEach(async () => {
    repos = createInMemoryRepositories();
    const actors = await repos.seedDefaultActors();

    campaign = await repos.campaignRepository.create({
      title: 'Wakaf Sumur Bor Desa Sukamaju',
      slug: 'wakaf-sumur-bor-desa-sukamaju',
      description: 'Pengadaan sumur bor air bersih untuk warga.',
      bannerUrl: 'https://example.test/banner.jpg',
      targetAmount: BigInt(1000000),
      collectedAmount: BigInt(0),
      unitName: '1 Meter Pipa',
      unitPrice: BigInt(100000),
      status: 'PENGGALANGAN',
      deadline: new Date('2026-12-31T23:59:59.000Z'),
      nazhirContact: 'nazhir@wakafin.id',
      createdById: actors.nazhir.id,
    });

    const mockUpload = async ({ folder }) => `https://storage.example.test/${folder}/proof.jpg`;
    const authService = createAuthService(repos.userRepository);
    const campaignService = createCampaignService({
      campaignRepository: repos.campaignRepository,
      uploadImage: mockUpload,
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
      uploadImage: mockUpload,
    });

    app = createApp({ authService, campaignService, donationService, transparencyService });

    const nLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nazhir@wakafin.id', password: 'Nazhir123!' });
    nazhirToken = nLogin.body.data.token;

    const wLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'wakif1@wakafin.id', password: 'Wakif123!' });
    wakifToken = wLogin.body.data.token;
  });

  it('T7: GET /api/certificates/:code verifies valid certificate publicly without login and returns 404 on fake code', async () => {
    const checkout = await request(app)
      .post('/api/donations/checkout')
      .set('Authorization', `Bearer ${wakifToken}`)
      .send({
        campaign_id: campaign.id,
        package_qty: 2,
        ikrar_accepted: true,
        is_anonymous: true,
      });

    const settle = await request(app)
      .post(`/api/donations/${checkout.body.data.order_id}/check-status`)
      .set('Authorization', `Bearer ${wakifToken}`);

    const code = settle.body.data.certificate.certificate_code;

    // Public request without Authorization header
    const validRes = await request(app).get(`/api/certificates/${code}`);
    expect(validRes.status).toBe(200);
    expect(validRes.body.data.valid).toBe(true);
    expect(validRes.body.data.wakif_name).toBe('Ahmad Fauzi');
    expect(validRes.body.data.amount).toBe(200000);
    expect(validRes.body.data.campaign.title).toBe('Wakaf Sumur Bor Desa Sukamaju');

    const invalidRes = await request(app).get('/api/certificates/WKF-2026-FAKE00');
    expect(invalidRes.status).toBe(404);
    expect(invalidRes.body.error.code).toBe('CERTIFICATE_NOT_FOUND');
  });

  it('Buku Kas (R6) & Milestones (R7): NAZHIR records expense with receipt & milestone photo, public can filter ledger', async () => {
    // Settle Rp 300.000 first so ledger has balance
    const checkout = await request(app)
      .post('/api/donations/checkout')
      .set('Authorization', `Bearer ${wakifToken}`)
      .send({ campaign_id: campaign.id, package_qty: 3, ikrar_accepted: true });

    await request(app)
      .post(`/api/donations/${checkout.body.data.order_id}/check-status`)
      .set('Authorization', `Bearer ${wakifToken}`);

    // Expense exceeding balance is rejected
    const overExpense = await request(app)
      .post(`/api/campaigns/${campaign.id}/expenses`)
      .set('Authorization', `Bearer ${nazhirToken}`)
      .field('amount', '500000')
      .field('description', 'Pembelian pompa air submersible')
      .attach('receipt', Buffer.from('jpg'), { filename: 'nota.jpg', contentType: 'image/jpeg' });
    expect(overExpense.status).toBe(400);
    expect(overExpense.body.error.code).toBe('INSUFFICIENT_LEDGER_BALANCE');

    // Valid expense with receipt upload
    const okExpense = await request(app)
      .post(`/api/campaigns/${campaign.id}/expenses`)
      .set('Authorization', `Bearer ${nazhirToken}`)
      .field('amount', '120000')
      .field('description', 'Pembelian pipa PVC 4 inch tahap 1')
      .attach('receipt', Buffer.from('jpg'), { filename: 'nota.jpg', contentType: 'image/jpeg' });
    expect(okExpense.status).toBe(201);
    expect(okExpense.body.data.entry.type).toBe('KELUAR');
    expect(okExpense.body.data.entry.receipt_url).toContain('/receipts/');

    // Public ledger check (ALL vs KELUAR)
    const allLedger = await request(app).get(`/api/campaigns/${campaign.slug}/ledger?type=ALL`);
    expect(allLedger.status).toBe(200);
    expect(allLedger.body.data.summary.total_masuk).toBe(300000);
    expect(allLedger.body.data.summary.total_keluar).toBe(120000);
    expect(allLedger.body.data.summary.saldo_tersisa).toBe(180000);
    expect(allLedger.body.data.entries).toHaveLength(2);

    const outLedger = await request(app).get(`/api/campaigns/${campaign.slug}/ledger?type=KELUAR`);
    expect(outLedger.body.data.entries).toHaveLength(1);

    // Add AKTIF milestone -> syncs campaign status to AKTIF
    const msRes = await request(app)
      .post(`/api/campaigns/${campaign.id}/milestones`)
      .set('Authorization', `Bearer ${nazhirToken}`)
      .field('phase', 'AKTIF')
      .field('title', 'Sumur Bor Resmi Beroperasi')
      .field('description', 'Air bersih telah mengalir ke 180 rumah warga Desa Sukamaju.')
      .attach('photo', Buffer.from('jpg'), { filename: 'lapangan.jpg', contentType: 'image/jpeg' });
    expect(msRes.status).toBe(201);

    const milestonesRes = await request(app).get(`/api/campaigns/${campaign.slug}/milestones`);
    expect(milestonesRes.status).toBe(200);
    expect(milestonesRes.body.data.campaign_status).toBe('AKTIF');
    expect(milestonesRes.body.data.milestones).toHaveLength(1);
  });

  it('T8: Closing campaign < 100% rejects empty closure_note (400) and publishes audit milestone when filled', async () => {
    const failClose = await request(app)
      .patch(`/api/campaigns/${campaign.id}/status`)
      .set('Authorization', `Bearer ${nazhirToken}`)
      .send({ action: 'CLOSE_CAMPAIGN', closure_note: '' });

    expect(failClose.status).toBe(400);
    expect(failClose.body.error.code).toBe('CLOSURE_NOTE_REQUIRED');

    const okClose = await request(app)
      .patch(`/api/campaigns/${campaign.id}/status`)
      .set('Authorization', `Bearer ${nazhirToken}`)
      .send({
        action: 'CLOSE_CAMPAIGN',
        closure_note:
          'Dana terkumpul disesuaikan untuk pengadaan sumur dangkal tahap pertama sesuai kaidah wakaf.',
      });

    expect(okClose.status).toBe(200);
    expect(okClose.body.data.campaign.status).toBe('DITUTUP');
    expect(okClose.body.data.milestone.phase).toBe('PENUTUPAN');

    const timeline = await request(app).get(`/api/campaigns/${campaign.id}/milestones`);
    expect(timeline.body.data.closure_note).toContain('sumur dangkal');
    expect(timeline.body.data.milestones[0].phase).toBe('PENUTUPAN');
  });
});
