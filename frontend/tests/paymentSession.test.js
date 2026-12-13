import { describe, it, expect } from 'vitest';
import { evaluatePendingPayment, SNAP_SESSION_TTL_MS } from '../src/utils/paymentSession.js';

describe('evaluatePendingPayment (WD-2)', () => {
  const NOW = new Date('2026-12-13T16:00:00.000Z').getTime();

  it('returns ACTIVE when PENDING donation has valid snap token, < 24h age, and open PENGGALANGAN campaign', () => {
    const res = evaluatePendingPayment(
      {
        payment_status: 'PENDING',
        snap_token: 'snap-real-token-123',
        campaign_status: 'PENGGALANGAN',
        campaign_slug: 'wakaf-sumur-bor',
        created_at: new Date(NOW - 2 * 60 * 60 * 1000).toISOString(),
      },
      NOW
    );

    expect(res.state).toBe('ACTIVE');
    expect(res.canResume).toBe(true);
    expect(res.canCheckStatus).toBe(true);
    expect(res.canCancel).toBe(true);
    expect(res.canRepledge).toBe(false);
    expect(res.notice).toBeNull();
  });

  it('returns SESSION_EXPIRED when PENDING donation exceeds 24h TTL on open campaign', () => {
    const res = evaluatePendingPayment(
      {
        payment_status: 'PENDING',
        snap_token: 'snap-real-token-old',
        campaign_status: 'PENGGALANGAN',
        campaign_slug: 'wakaf-sumur-bor',
        created_at: new Date(NOW - SNAP_SESSION_TTL_MS - 60_000).toISOString(),
      },
      NOW
    );

    expect(res.state).toBe('SESSION_EXPIRED');
    expect(res.canResume).toBe(false);
    expect(res.canCheckStatus).toBe(true);
    expect(res.canCancel).toBe(true);
    expect(res.canRepledge).toBe(true);
    expect(res.notice).toContain('Sesi pembayaran telah berakhir');
  });

  it('returns SESSION_EXPIRED and hides Check Status when snap_token is demo-snap-*', () => {
    const res = evaluatePendingPayment(
      {
        payment_status: 'PENDING',
        snap_token: 'demo-snap-pend02',
        campaign_status: 'PENGGALANGAN',
        campaign_slug: 'wakaf-karpet-musholla-al-falah',
        created_at: new Date(NOW - 30 * 60 * 1000).toISOString(),
      },
      NOW
    );

    expect(res.state).toBe('SESSION_EXPIRED');
    expect(res.canResume).toBe(false);
    expect(res.canCheckStatus).toBe(false);
    expect(res.canCancel).toBe(true);
    expect(res.canRepledge).toBe(true);
  });

  it('returns CAMPAIGN_CLOSED when campaign is TERDANAI or DITUTUP even if token is fresh', () => {
    const funded = evaluatePendingPayment(
      {
        payment_status: 'PENDING',
        snap_token: 'snap-real-token-456',
        campaign_status: 'TERDANAI',
        campaign_slug: 'wakaf-karpet-musholla-al-falah',
        created_at: new Date(NOW - 10 * 60 * 1000).toISOString(),
      },
      NOW
    );
    expect(funded.state).toBe('CAMPAIGN_CLOSED');
    expect(funded.canResume).toBe(false);
    expect(funded.canCheckStatus).toBe(true);
    expect(funded.canCancel).toBe(true);
    expect(funded.canRepledge).toBe(false);
    expect(funded.notice).toContain('Target dana program ini telah terpenuhi');

    const closed = evaluatePendingPayment(
      {
        payment_status: 'PENDING',
        snap_token: 'demo-snap-old',
        campaign_status: 'DITUTUP',
        campaign_slug: 'wakaf-ambulans',
        created_at: new Date(NOW - 10 * 60 * 1000).toISOString(),
      },
      NOW
    );
    expect(closed.state).toBe('CAMPAIGN_CLOSED');
    expect(closed.canCheckStatus).toBe(false);
    expect(closed.notice).toContain('Program wakaf ini telah ditutup');
  });

  it('returns NOT_PENDING for SETTLEMENT, EXPIRED, and FAILED donations', () => {
    for (const status of ['SETTLEMENT', 'EXPIRED', 'FAILED']) {
      const res = evaluatePendingPayment({ payment_status: status }, NOW);
      expect(res.state).toBe('NOT_PENDING');
      expect(res.canResume).toBe(false);
      expect(res.canCancel).toBe(false);
    }
  });
});
