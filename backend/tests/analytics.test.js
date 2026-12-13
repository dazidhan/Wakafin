import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { createAuthService } from '../src/services/authService.js';
import { createCampaignService } from '../src/services/campaignService.js';
import { createDonationService } from '../src/services/donationService.js';
import { createTransparencyService } from '../src/services/transparencyService.js';
import { createInMemoryRepositories } from './helpers/inMemoryStore.js';

describe('Sprint 3 Fase 3A — Nazhir Analytics Summary (R8 / T3 SETTLEMENT-Only / T9 RBAC)', () => {
  let app;
  let repos;
  let nazhirToken;
  let wakifAToken;
  let wakifBToken;
  let campaign;

  beforeEach(async () => {
    repos = createInMemoryRepositories();
    const actors = await repos.seedDefaultActors();

    campaign = await repos.campaignRepository.create({
      title: 'Wakaf Perpustakaan Madrasah',
      slug: 'wakaf-perpustakaan-madrasah',
      description: 'Pengadaan rak dan buku santri.',
      bannerUrl: 'https://example.test/banner.jpg',
      targetAmount: BigInt(5000000),
      collectedAmount: BigInt(0),
      unitName: '1 Paket Buku',
      unitPrice: BigInt(100000),
      status: 'PENGGALANGAN',
      deadline: new Date('2026-12-31T23:59:59.000Z'),
      nazhirContact: 'nazhir@wakafin.id',
      createdById: actors.nazhir.id,
    });

    const authService = createAuthService(repos.userRepository);
    const campaignService = createCampaignService({ campaignRepository: repos.campaignRepository });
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
    });

    app = createApp({ authService, campaignService, donationService, transparencyService });

    nazhirToken = (
      await request(app)
        .post('/api/auth/login')
        .send({ email: 'nazhir@wakafin.id', password: 'Nazhir123!' })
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

  it('T9: Rejects WAKIF accessing GET /api/analytics/summary with 403 Forbidden', async () => {
    const res = await request(app)
      .get('/api/analytics/summary')
      .set('Authorization', `Bearer ${wakifAToken}`);
    expect(res.status).toBe(403);
  });

  it('T3 & R8: Aggregates only SETTLEMENT donations for daily trend and Top-5 regions', async () => {
    // Wakif A (Jawa Barat): 300.000 SETTLEMENT
    const c1 = await request(app)
      .post('/api/donations/checkout')
      .set('Authorization', `Bearer ${wakifAToken}`)
      .send({ campaign_id: campaign.id, package_qty: 3, ikrar_accepted: true });
    await request(app)
      .post(`/api/donations/${c1.body.data.order_id}/check-status`)
      .set('Authorization', `Bearer ${wakifAToken}`);

    // Wakif B (Banten): 100.000 SETTLEMENT + 500.000 PENDING (must be ignored!)
    const c2 = await request(app)
      .post('/api/donations/checkout')
      .set('Authorization', `Bearer ${wakifBToken}`)
      .send({ campaign_id: campaign.id, package_qty: 1, ikrar_accepted: true });
    await request(app)
      .post(`/api/donations/${c2.body.data.order_id}/check-status`)
      .set('Authorization', `Bearer ${wakifBToken}`);

    await request(app)
      .post('/api/donations/checkout')
      .set('Authorization', `Bearer ${wakifBToken}`)
      .send({ campaign_id: campaign.id, package_qty: 5, ikrar_accepted: true });

    const res = await request(app)
      .get('/api/analytics/summary')
      .set('Authorization', `Bearer ${nazhirToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.total_settled_amount).toBe(400000);
    expect(res.body.data.total_settled_transactions).toBe(2);
    expect(res.body.data.daily_trend).toHaveLength(1);
    expect(res.body.data.daily_trend[0].transactions).toBe(2);
    expect(res.body.data.weekly_trend).toHaveLength(1);
    expect(res.body.data.top_regions[0].region).toBe('Jawa Barat');
    expect(res.body.data.top_regions[0].total_amount).toBe(300000);
    expect(res.body.data.top_regions[1].region).toBe('Banten');
    expect(res.body.data.top_regions[1].total_amount).toBe(100000);
    expect(res.body.data.top_cities[0].region).toBe('Kota Bandung');
    expect(res.body.data.top_cities[1].region).toBe('Tangerang Selatan');
    expect(res.body.data.kpi.unique_wakif_count).toBe(2);
    expect(res.body.data.kpi.average_donation_amount).toBe(200000);
    expect(res.body.data.campaign_performance).toHaveLength(1);
  });

  it('Per-Campaign Public Analytics: GET /api/campaigns/:id/analytics isolates campaign data, works without auth by id/slug, and leaks zero PII', async () => {
    const otherCampaign = await repos.campaignRepository.create({
      title: 'Wakaf Sumur Bor Lain',
      slug: 'wakaf-sumur-bor-lain',
      description: 'Program lain untuk uji isolasi.',
      bannerUrl: 'https://example.test/other.jpg',
      targetAmount: BigInt(1000000),
      collectedAmount: BigInt(0),
      unitName: '1 Meter Pipa',
      unitPrice: BigInt(100000),
      status: 'PENGGALANGAN',
      deadline: new Date('2026-12-31T23:59:59.000Z'),
      nazhirContact: 'nazhir@wakafin.id',
    });

    // Donation on target campaign (SETTLEMENT Rp 25.000)
    const c1 = await request(app)
      .post('/api/donations/checkout')
      .set('Authorization', `Bearer ${wakifAToken}`)
      .send({ campaign_id: campaign.id, amount: 25000, ikrar_accepted: true });
    await request(app)
      .post(`/api/donations/${c1.body.data.order_id}/check-status`)
      .set('Authorization', `Bearer ${wakifAToken}`);

    // Donation on OTHER campaign (SETTLEMENT Rp 100.000 — must NOT bleed into target campaign!)
    const cOther = await request(app)
      .post('/api/donations/checkout')
      .set('Authorization', `Bearer ${wakifBToken}`)
      .send({ campaign_id: otherCampaign.id, package_qty: 1, ikrar_accepted: true });
    await request(app)
      .post(`/api/donations/${cOther.body.data.order_id}/check-status`)
      .set('Authorization', `Bearer ${wakifBToken}`);

    // PENDING donation on target campaign (must NOT be counted!)
    await request(app)
      .post('/api/donations/checkout')
      .set('Authorization', `Bearer ${wakifBToken}`)
      .send({ campaign_id: campaign.id, amount: 50000, ikrar_accepted: true });

    // Expense on target campaign
    await repos.transparencyRepository.createExpenseEntry({
      campaignId: campaign.id,
      amount: 10000,
      description: 'Pembelian alat tulis',
      receiptUrl: 'https://example.test/nota.jpg',
    });

    const pubRes = await request(app).get(`/api/campaigns/${campaign.slug}/analytics`);
    expect(pubRes.status).toBe(200);
    expect(pubRes.body.data.campaign.id).toBe(campaign.id);
    expect(pubRes.body.data.kpi.total_settled_amount).toBe(25000);
    expect(pubRes.body.data.kpi.total_settled_transactions).toBe(1);
    expect(pubRes.body.data.kpi.total_disbursed_amount).toBe(10000);
    expect(pubRes.body.data.kpi.cash_balance).toBe(15000);
    expect(pubRes.body.data.daily_trend).toHaveLength(1);
    expect(pubRes.body.data.weekly_trend).toHaveLength(1);
    expect(pubRes.body.data.top_provinces[0].region).toBe('Jawa Barat');
    expect(pubRes.body.data.top_cities[0].region).toBe('Kota Bandung');
    expect(pubRes.body.data.fund_breakdown).toHaveLength(4);

    // Ensure zero PII leaked in public campaign analytics JSON
    const serialized = JSON.stringify(pubRes.body.data);
    expect(serialized).not.toContain('wakif1@wakafin.id');
    expect(serialized).not.toContain('Ahmad Fauzi');

    // Unknown slug returns 404
    const notFound = await request(app).get('/api/campaigns/tidak-ada-slug/analytics');
    expect(notFound.status).toBe(404);
  });
});
