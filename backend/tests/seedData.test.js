import { describe, it, expect } from 'vitest';
import {
  DEMO_USERS,
  DEMO_CAMPAIGNS,
  DEMO_DONATIONS,
  DEMO_EXPENSES,
  DEMO_MILESTONES,
  DEMO_AUDIT_LOGS,
  DEMO_NAZHIR_APPLICATIONS,
  DEMO_DISBURSEMENTS,
} from '../prisma/seedData.js';

describe('Demo Seed Dataset — Accounting & Referential Integrity', () => {
  it('covers 9 users (1 SUPER_ADMIN, 1 NAZHIR, 7 WAKIF) across >= 5 unique provinces for Top-5 Regions analytics', () => {
    expect(DEMO_USERS).toHaveLength(9);
    expect(DEMO_USERS.filter((u) => u.role === 'SUPER_ADMIN')).toHaveLength(1);
    expect(DEMO_USERS.filter((u) => u.role === 'NAZHIR')).toHaveLength(1);
    const wakifProvinces = new Set(
      DEMO_USERS.filter((u) => u.role === 'WAKIF').map((u) => u.province)
    );
    expect(wakifProvinces.size).toBeGreaterThanOrEqual(5);
    expect(DEMO_AUDIT_LOGS.length).toBeGreaterThanOrEqual(3);
  });

  it('covers all 4 public campaign statuses plus MENUNGGU_PERSETUJUAN and links every campaign to a Nazhir owner', () => {
    const statuses = new Set(DEMO_CAMPAIGNS.map((c) => c.status));
    expect(statuses.has('PENGGALANGAN')).toBe(true);
    expect(statuses.has('TERDANAI')).toBe(true);
    expect(statuses.has('AKTIF')).toBe(true);
    expect(statuses.has('DITUTUP')).toBe(true);
    expect(statuses.has('MENUNGGU_PERSETUJUAN')).toBe(true);
    for (const c of DEMO_CAMPAIGNS) {
      expect(c.createdById).toBeTruthy();
    }
    expect(DEMO_NAZHIR_APPLICATIONS.some((a) => a.status === 'PENDING')).toBe(true);
    expect(DEMO_NAZHIR_APPLICATIONS.some((a) => a.status === 'APPROVED')).toBe(true);
  });

  it('matches collectedAmount === SUM(SETTLEMENT donations) and keeps every ledger balance >= 0', () => {
    for (const campaign of DEMO_CAMPAIGNS) {
      const settledDonations = DEMO_DONATIONS.filter(
        (d) => d.campaignId === campaign.id && d.paymentStatus === 'SETTLEMENT'
      );
      const sumSettled = settledDonations.reduce((acc, d) => acc + d.amount, 0);
      expect(sumSettled).toBe(campaign.collectedAmount);

      for (const d of settledDonations) {
        if (d.packageQty !== null) {
          expect(d.amount).toBe(d.packageQty * campaign.unitPrice);
        } else {
          expect(d.amount).toBeGreaterThanOrEqual(10000);
        }
        expect(d.certificateCode).toMatch(/^WKF-2026-DEMO\d{2}$/);
      }

      const expenses = DEMO_EXPENSES.filter((e) => e.campaignId === campaign.id);
      const sumExpenses = expenses.reduce((acc, e) => acc + e.amount, 0);
      expect(sumSettled - sumExpenses).toBeGreaterThanOrEqual(0);
    }
  });

  it('includes T3 (PENDING/EXPIRED), T6 (anonymous SETTLEMENT), and T8 (DITUTUP < 100% with closureNote + PENUTUPAN milestone)', () => {
    expect(DEMO_DONATIONS.some((d) => d.paymentStatus === 'PENDING')).toBe(true);
    expect(DEMO_DONATIONS.some((d) => d.paymentStatus === 'EXPIRED')).toBe(true);
    expect(
      DEMO_DONATIONS.some((d) => d.paymentStatus === 'SETTLEMENT' && d.isAnonymous === true)
    ).toBe(true);
    expect(
      DEMO_DONATIONS.some(
        (d) => d.paymentStatus === 'SETTLEMENT' && d.packageQty === null && d.amount >= 10000
      )
    ).toBe(true);

    const closed = DEMO_CAMPAIGNS.find((c) => c.status === 'DITUTUP');
    expect(closed.collectedAmount).toBeLessThan(closed.targetAmount);
    expect(closed.closureNote.length).toBeGreaterThanOrEqual(15);
    expect(
      DEMO_MILESTONES.some((m) => m.campaignId === closed.id && m.phase === 'PENUTUPAN')
    ).toBe(true);
  });

  it('provides valid Indonesian geo coordinates across 5 distinct regions for Peta Project', () => {
    const locations = new Set();
    for (const c of DEMO_CAMPAIGNS) {
      expect(typeof c.locationName).toBe('string');
      expect(c.locationName.length).toBeGreaterThanOrEqual(5);
      expect(c.latitude).toBeGreaterThanOrEqual(-11);
      expect(c.latitude).toBeLessThanOrEqual(6);
      expect(c.longitude).toBeGreaterThanOrEqual(95);
      expect(c.longitude).toBeLessThanOrEqual(141);
      locations.add(c.locationName);
    }
    expect(locations.size).toBeGreaterThanOrEqual(5);
  });

  it('keeps multi-package definitions aligned with primary unit and keeps Escrow disbursements within collectedAmount', () => {
    const multiPkgCampaigns = DEMO_CAMPAIGNS.filter((c) => Array.isArray(c.unitPackages));
    expect(multiPkgCampaigns.length).toBeGreaterThanOrEqual(3);
    for (const c of multiPkgCampaigns) {
      expect(c.unitPackages.length).toBeGreaterThanOrEqual(2);
      expect(c.unitPackages.length).toBeLessThanOrEqual(4);
      expect(c.unitPackages[0].name).toBe(c.unitName);
      expect(c.unitPackages[0].price).toBe(c.unitPrice);
    }

    for (const app of DEMO_NAZHIR_APPLICATIONS) {
      expect(app.bankName).toBeTruthy();
      expect(app.bankAccountNumber).toBeTruthy();
      expect(app.bankAccountHolder).toBeTruthy();
    }

    expect(DEMO_DISBURSEMENTS.some((d) => d.status === 'PENDING')).toBe(true);
    expect(DEMO_DISBURSEMENTS.some((d) => d.status === 'DISBURSED' && d.transferProofUrl)).toBe(true);

    for (const c of DEMO_CAMPAIGNS) {
      const reserved = DEMO_DISBURSEMENTS.filter(
        (d) => d.campaignId === c.id && (d.status === 'PENDING' || d.status === 'DISBURSED')
      ).reduce((sum, d) => sum + d.amount, 0);
      expect(reserved).toBeLessThanOrEqual(c.collectedAmount);

      const disbursed = DEMO_DISBURSEMENTS.filter(
        (d) => d.campaignId === c.id && d.status === 'DISBURSED'
      ).reduce((sum, d) => sum + d.amount, 0);
      const expenses = DEMO_EXPENSES.filter((e) => e.campaignId === c.id).reduce(
        (sum, e) => sum + e.amount,
        0
      );
      expect(expenses).toBeLessThanOrEqual(disbursed);
      expect(disbursed).toBeLessThanOrEqual(c.collectedAmount);
    }

    // Program #1 (Sumur Bor) must showcase both INCOME & EXPENSE while remaining open for new endowments
    const sumurBor = DEMO_CAMPAIGNS[0];
    const sumurBorExpenses = DEMO_EXPENSES.filter((e) => e.campaignId === sumurBor.id).reduce(
      (sum, e) => sum + e.amount,
      0
    );
    const sumurBorDisbursed = DEMO_DISBURSEMENTS.filter(
      (d) => d.campaignId === sumurBor.id && d.status === 'DISBURSED'
    ).reduce((sum, d) => sum + d.amount, 0);
    expect(sumurBorExpenses).toBe(3500000);
    expect(sumurBorDisbursed).toBe(3500000);
    expect(sumurBor.collectedAmount - sumurBorExpenses).toBeGreaterThan(0);
  });
});
