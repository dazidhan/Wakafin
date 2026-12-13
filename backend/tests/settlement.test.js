import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { createAuthService } from '../src/services/authService.js';
import { createCampaignService } from '../src/services/campaignService.js';
import { createDonationService } from '../src/services/donationService.js';
import { computeMidtransSignature } from '../src/lib/midtrans.js';
import { createInMemoryRepositories } from './helpers/inMemoryStore.js';

const TEST_SERVER_KEY = 'SB-Mid-server-TEST-SECRET-KEY';

describe('Sprint 2 Fase 2C — ACID Settlement, Idempotency (T4), Auto-Lock (T5), Anonymity (T6) & SHA-512 (T10)', () => {
  let app;
  let repos;
  let wakifAToken;
  let wakifBToken;
  let campaign;
  let midtransMockStatus;
  let midtransStatusResponseOverride;
  let midtransCancelCalls;

  beforeEach(async () => {
    repos = createInMemoryRepositories();
    await repos.seedDefaultActors();
    midtransMockStatus = 'settlement';
    midtransStatusResponseOverride = null;
    midtransCancelCalls = [];

    campaign = await repos.campaignRepository.create({
      title: 'Wakaf Sumur Bor',
      slug: 'wakaf-sumur-bor',
      description: 'Pengadaan sumur bor air bersih.',
      bannerUrl: 'https://example.test/banner.jpg',
      targetAmount: BigInt(200000),
      collectedAmount: BigInt(0),
      unitName: '1 Meter Pipa',
      unitPrice: BigInt(100000),
      status: 'PENGGALANGAN',
      deadline: new Date('2026-12-31T23:59:59.000Z'),
      nazhirContact: 'nazhir@wakafin.id',
    });

    const authService = createAuthService(repos.userRepository);
    const campaignService = createCampaignService({ campaignRepository: repos.campaignRepository });
    const donationService = createDonationService({
      campaignRepository: repos.campaignRepository,
      donationRepository: repos.donationRepository,
      userRepository: repos.userRepository,
      midtransClient: {
        createSnapToken: async ({ orderId }) => ({ token: `snap-${orderId}` }),
        fetchTransactionStatus: async () =>
          midtransStatusResponseOverride ?? { transaction_status: midtransMockStatus },
        cancelTransaction: async (orderId) => {
          midtransCancelCalls.push(orderId);
          return { cancelled: true };
        },
      },
      midtransServerKey: TEST_SERVER_KEY,
    });

    app = createApp({ authService, campaignService, donationService });

    const loginA = await request(app)
      .post('/api/auth/login')
      .send({ email: 'wakif1@wakafin.id', password: 'Wakif123!' });
    wakifAToken = loginA.body.data.token;

    const loginB = await request(app)
      .post('/api/auth/login')
      .send({ email: 'wakif2@wakafin.id', password: 'Wakif123!' });
    wakifBToken = loginB.body.data.token;
  });

  it('T10: Rejects Midtrans webhook with invalid SHA-512 signature_key (401)', async () => {
    const checkout = await request(app)
      .post('/api/donations/checkout')
      .set('Authorization', `Bearer ${wakifAToken}`)
      .send({ campaign_id: campaign.id, package_qty: 1, ikrar_accepted: true });

    const res = await request(app).post('/api/payments/midtrans-webhook').send({
      order_id: checkout.body.data.order_id,
      status_code: '200',
      gross_amount: '100000.00',
      transaction_status: 'settlement',
      signature_key: 'forged-invalid-signature',
    });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_WEBHOOK_SIGNATURE');
    expect(repos.stores.certificates.size).toBe(0);
    expect(repos.stores.ledgerEntries.size).toBe(0);
  });

  it('T4 & T6: Webhook + Check-Status triggered together is idempotent (1 cert with real name, 1 ledger with Hamba Allah)', async () => {
    const checkout = await request(app)
      .post('/api/donations/checkout')
      .set('Authorization', `Bearer ${wakifAToken}`)
      .send({
        campaign_id: campaign.id,
        package_qty: 1,
        ikrar_accepted: true,
        is_anonymous: true,
      });

    const orderId = checkout.body.data.order_id;
    const webhookPayload = {
      order_id: orderId,
      status_code: '200',
      gross_amount: '100000.00',
      transaction_status: 'settlement',
    };
    webhookPayload.signature_key = computeMidtransSignature(webhookPayload, TEST_SERVER_KEY);

    // 1. Valid webhook settles donation
    const webhookRes = await request(app)
      .post('/api/payments/midtrans-webhook')
      .send(webhookPayload);
    expect(webhookRes.status).toBe(200);
    expect(webhookRes.body.data.payment_status).toBe('SETTLEMENT');
    expect(webhookRes.body.data.already_settled).toBe(false);

    // 2. Fallback check-status called right after -> idempotent NO-OP
    const checkRes = await request(app)
      .post(`/api/donations/${orderId}/check-status`)
      .set('Authorization', `Bearer ${wakifAToken}`);
    expect(checkRes.status).toBe(200);
    expect(checkRes.body.data.already_settled).toBe(true);

    // Assert strictly 1 certificate (real name), 1 ledger entry (Hamba Allah), 1x collected_amount
    expect(repos.stores.certificates.size).toBe(1);
    expect(repos.stores.ledgerEntries.size).toBe(1);
    const cert = Array.from(repos.stores.certificates.values())[0];
    const ledger = Array.from(repos.stores.ledgerEntries.values())[0];
    expect(cert.wakifName).toBe('Ahmad Fauzi');
    expect(ledger.description).toContain('Hamba Allah');
    expect(ledger.description).not.toContain('Ahmad Fauzi');

    const storedCampaign = await repos.campaignRepository.findById(campaign.id);
    expect(Number(storedCampaign.collectedAmount)).toBe(100000);
  });

  it('T5: Settlement reaching 100% auto-locks campaign to TERDANAI and blocks new checkouts with 409', async () => {
    const checkout = await request(app)
      .post('/api/donations/checkout')
      .set('Authorization', `Bearer ${wakifAToken}`)
      .send({
        campaign_id: campaign.id,
        package_qty: 2, // 200.000 = 100% target
        ikrar_accepted: true,
      });

    const settleRes = await request(app)
      .post(`/api/donations/${checkout.body.data.order_id}/check-status`)
      .set('Authorization', `Bearer ${wakifAToken}`);

    expect(settleRes.status).toBe(200);
    expect(settleRes.body.data.campaign_status).toBe('TERDANAI');

    const blockedCheckout = await request(app)
      .post('/api/donations/checkout')
      .set('Authorization', `Bearer ${wakifBToken}`)
      .send({
        campaign_id: campaign.id,
        package_qty: 1,
        ikrar_accepted: true,
      });

    expect(blockedCheckout.status).toBe(409);
    expect(blockedCheckout.body.error.code).toBe('CAMPAIGN_NOT_OPEN');
  });

  it('T3: Expired transaction marks donation EXPIRED without touching collected_amount, certificates, or ledger', async () => {
    midtransMockStatus = 'expire';

    const checkout = await request(app)
      .post('/api/donations/checkout')
      .set('Authorization', `Bearer ${wakifAToken}`)
      .send({ campaign_id: campaign.id, package_qty: 1, ikrar_accepted: true });

    const checkRes = await request(app)
      .post(`/api/donations/${checkout.body.data.order_id}/check-status`)
      .set('Authorization', `Bearer ${wakifAToken}`);

    expect(checkRes.status).toBe(200);
    expect(checkRes.body.data.payment_status).toBe('EXPIRED');
    expect(repos.stores.certificates.size).toBe(0);
    expect(repos.stores.ledgerEntries.size).toBe(0);
    const storedCampaign = await repos.campaignRepository.findById(campaign.id);
    expect(Number(storedCampaign.collectedAmount)).toBe(0);
  });

  it('Object-Level Auth: Wakif B receives 403 when calling check-status on Wakif A order_id', async () => {
    const checkout = await request(app)
      .post('/api/donations/checkout')
      .set('Authorization', `Bearer ${wakifAToken}`)
      .send({ campaign_id: campaign.id, package_qty: 1, ikrar_accepted: true });

    const forbidden = await request(app)
      .post(`/api/donations/${checkout.body.data.order_id}/check-status`)
      .set('Authorization', `Bearer ${wakifBToken}`);

    expect(forbidden.status).toBe(403);
    expect(forbidden.body.error.code).toBe('FORBIDDEN_RESOURCE');
  });

  it('Flexible Micro-Wakaf Settlement: Issues certificate with package_qty=null and clean Buku Kas description without "null paket"', async () => {
    const checkout = await request(app)
      .post('/api/donations/checkout')
      .set('Authorization', `Bearer ${wakifAToken}`)
      .send({ campaign_id: campaign.id, amount: 10000, ikrar_accepted: true });

    expect(checkout.status).toBe(201);

    const settleRes = await request(app)
      .post(`/api/donations/${checkout.body.data.order_id}/check-status`)
      .set('Authorization', `Bearer ${wakifAToken}`);

    expect(settleRes.status).toBe(200);
    expect(settleRes.body.data.payment_status).toBe('SETTLEMENT');

    const cert = Array.from(repos.stores.certificates.values())[0];
    const ledger = Array.from(repos.stores.ledgerEntries.values())[0];
    expect(cert.packageQty).toBeNull();
    expect(Number(cert.amount)).toBe(10000);
    expect(ledger.description).toContain('Wakaf patungan dari Ahmad Fauzi');
    expect(ledger.description).not.toContain('null');
    expect(ledger.description).not.toContain('0 paket');
  });

  it('Midtrans Dashboard Test Notification: returns 200 TEST_ACKNOWLEDGED for signed payment_notif_test_* and 401 when forged', async () => {
    const testPayload = {
      order_id: 'payment_notif_test_G123456_001',
      status_code: '200',
      gross_amount: '10000.00',
      transaction_status: 'settlement',
    };
    const forgedRes = await request(app)
      .post('/api/payments/midtrans-webhook')
      .send({ ...testPayload, signature_key: 'invalid-test-signature' });
    expect(forgedRes.status).toBe(401);

    testPayload.signature_key = computeMidtransSignature(testPayload, TEST_SERVER_KEY);

    const primaryRes = await request(app)
      .post('/api/payments/midtrans-webhook')
      .send(testPayload);
    expect(primaryRes.status).toBe(200);
    expect(primaryRes.body.data.payment_status).toBe('TEST_ACKNOWLEDGED');

    const aliasRes = await request(app)
      .post('/api/payments/midtrans/notification')
      .send(testPayload);
    expect(aliasRes.status).toBe(200);
    expect(aliasRes.body.data.payment_status).toBe('TEST_ACKNOWLEDGED');

    expect(repos.stores.certificates.size).toBe(0);
    expect(repos.stores.ledgerEntries.size).toBe(0);
  });

  it('WD-1 Cancel Pending: Owner Wakif can cancel PENDING donation, calls Midtrans cancel, and marks FAILED', async () => {
    midtransMockStatus = 'pending';
    const checkout = await request(app)
      .post('/api/donations/checkout')
      .set('Authorization', `Bearer ${wakifAToken}`)
      .send({ campaign_id: campaign.id, package_qty: 1, ikrar_accepted: true });

    const orderId = checkout.body.data.order_id;
    const cancelRes = await request(app)
      .post(`/api/donations/${orderId}/cancel`)
      .set('Authorization', `Bearer ${wakifAToken}`);

    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.payment_status).toBe('FAILED');
    expect(cancelRes.body.data.cancelled).toBe(true);
    expect(midtransCancelCalls).toContain(orderId);
    expect(repos.stores.certificates.size).toBe(0);
    expect(repos.stores.ledgerEntries.size).toBe(0);
  });

  it('WD-1 Cancel Anti-IDOR: Wakif B receives 403 when attempting to cancel Wakif A order_id', async () => {
    midtransMockStatus = 'pending';
    const checkout = await request(app)
      .post('/api/donations/checkout')
      .set('Authorization', `Bearer ${wakifAToken}`)
      .send({ campaign_id: campaign.id, package_qty: 1, ikrar_accepted: true });

    const forbidden = await request(app)
      .post(`/api/donations/${checkout.body.data.order_id}/cancel`)
      .set('Authorization', `Bearer ${wakifBToken}`);

    expect(forbidden.status).toBe(403);
    expect(forbidden.body.error.code).toBe('FORBIDDEN_RESOURCE');
  });

  it('WD-1 Cancel Safety: Rejects already SETTLEMENT with 409 and settles instead of canceling when Midtrans reports settlement', async () => {
    // 1. Race condition: local still PENDING, but Midtrans already settled
    midtransMockStatus = 'settlement';
    const checkout = await request(app)
      .post('/api/donations/checkout')
      .set('Authorization', `Bearer ${wakifAToken}`)
      .send({ campaign_id: campaign.id, package_qty: 1, ikrar_accepted: true });

    const orderId = checkout.body.data.order_id;
    const raceCancel = await request(app)
      .post(`/api/donations/${orderId}/cancel`)
      .set('Authorization', `Bearer ${wakifAToken}`);

    expect(raceCancel.status).toBe(200);
    expect(raceCancel.body.data.payment_status).toBe('SETTLEMENT');
    expect(raceCancel.body.data.settled_instead_of_cancel).toBe(true);
    expect(raceCancel.body.data.certificate?.certificate_code).toBeTruthy();
    expect(midtransCancelCalls).toHaveLength(0);

    // 2. Subsequent cancel on now-SETTLEMENT donation -> 409 CANNOT_CANCEL_SETTLED
    const blocked = await request(app)
      .post(`/api/donations/${orderId}/cancel`)
      .set('Authorization', `Bearer ${wakifAToken}`);

    expect(blocked.status).toBe(409);
    expect(blocked.body.error.code).toBe('CANNOT_CANCEL_SETTLED');
  });

  it('WD-1 Smart Check-Status: Marks >24h or demo-snap not_found orders as EXPIRED while keeping fresh <24h not_found as PENDING', async () => {
    midtransStatusResponseOverride = { not_found: true, status_code: '404' };

    // 1. Fresh (<24h) order where Wakif hasn't picked payment method in Snap yet -> stays PENDING
    const freshCheckout = await request(app)
      .post('/api/donations/checkout')
      .set('Authorization', `Bearer ${wakifAToken}`)
      .send({ campaign_id: campaign.id, package_qty: 1, ikrar_accepted: true });

    const freshOrderId = freshCheckout.body.data.order_id;
    const freshCheck = await request(app)
      .post(`/api/donations/${freshOrderId}/check-status`)
      .set('Authorization', `Bearer ${wakifAToken}`);

    expect(freshCheck.status).toBe(200);
    expect(freshCheck.body.data.payment_status).toBe('PENDING');
    expect(freshCheck.body.data.awaiting_payment_selection).toBe(true);

    // 2. Simulate >24h old order -> auto-marks EXPIRED
    const storedFresh = Array.from(repos.stores.donations.values()).find(
      (d) => d.orderId === freshOrderId
    );
    storedFresh.createdAt = new Date(Date.now() - 25 * 60 * 60 * 1000);

    const expiredCheck = await request(app)
      .post(`/api/donations/${freshOrderId}/check-status`)
      .set('Authorization', `Bearer ${wakifAToken}`);

    expect(expiredCheck.status).toBe(200);
    expect(expiredCheck.body.data.payment_status).toBe('EXPIRED');

    // 3. Seed demo-snap-* order -> immediately auto-marks EXPIRED without failing
    const demoCheckout = await request(app)
      .post('/api/donations/checkout')
      .set('Authorization', `Bearer ${wakifAToken}`)
      .send({ campaign_id: campaign.id, package_qty: 1, ikrar_accepted: true });

    const demoOrderId = demoCheckout.body.data.order_id;
    const storedDemo = Array.from(repos.stores.donations.values()).find(
      (d) => d.orderId === demoOrderId
    );
    storedDemo.snapToken = 'demo-snap-pend02';

    const demoCheck = await request(app)
      .post(`/api/donations/${demoOrderId}/check-status`)
      .set('Authorization', `Bearer ${wakifAToken}`);

    expect(demoCheck.status).toBe(200);
    expect(demoCheck.body.data.payment_status).toBe('EXPIRED');
  });
});
