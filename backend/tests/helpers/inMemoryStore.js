import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { AppError } from '../../src/utils/response.js';
import { formatWakafLedgerDescription } from '../../src/utils/wakafFormat.js';

/**
 * In-memory repositories for fast, deterministic Vitest + Supertest verification
 * without requiring an external Supabase database connection.
 */
export function createInMemoryRepositories() {
  const users = new Map();
  const campaigns = new Map();
  const donations = new Map();
  const certificates = new Map();
  const ledgerEntries = new Map();
  const assetMilestones = new Map();
  const auditLogs = new Map();
  const nazhirApplications = new Map();
  const disbursementRequests = new Map();

  const PUBLIC_STATUSES = ['PENGGALANGAN', 'TERDANAI', 'AKTIF', 'DITUTUP'];

  function hydrateCreatedBy(createdById) {
    if (!createdById) return null;
    const owner = users.get(createdById);
    if (!owner) return null;
    const approvedApps = Array.from(nazhirApplications.values())
      .filter((a) => a.userId === owner.id && a.status === 'APPROVED')
      .sort((a, b) => (b.reviewedAt ?? b.createdAt) - (a.reviewedAt ?? a.createdAt))
      .slice(0, 1)
      .map((a) => ({
        organizationName: a.organizationName,
        organizationType: a.organizationType,
        province: a.province,
        city: a.city,
      }));
    return {
      id: owner.id,
      name: owner.name,
      role: owner.role,
      nazhirApplications: approvedApps,
    };
  }

  const userRepository = {
    async findByEmail(email) {
      for (const u of users.values()) {
        if (u.email === email) return u;
      }
      return null;
    },
    async findById(id) {
      return users.get(id) ?? null;
    },
    async create(data) {
      const user = { id: crypto.randomUUID(), isActive: true, createdAt: new Date(), ...data };
      users.set(user.id, user);
      return user;
    },
    async updateDomicile(id, { province, city }) {
      const u = users.get(id);
      if (!u) return null;
      const updated = { ...u, province, city };
      users.set(id, updated);
      return updated;
    },
  };

  const campaignRepository = {
    async findAll({ status } = {}) {
      const list = Array.from(campaigns.values())
        .filter((c) => (status ? c.status === status : PUBLIC_STATUSES.includes(c.status)))
        .sort((a, b) => b.createdAt - a.createdAt)
        .map((c) => {
          const settledCount = Array.from(donations.values()).filter(
            (d) => d.campaignId === c.id && d.paymentStatus === 'SETTLEMENT'
          ).length;
          return {
            ...c,
            createdBy: hydrateCreatedBy(c.createdById),
            _count: { donations: settledCount },
          };
        });
      return list;
    },
    async findForOwnerOrAdmin({ createdById = null, status } = {}) {
      return Array.from(campaigns.values())
        .filter((c) => {
          if (createdById && c.createdById !== createdById) return false;
          if (status && status !== 'ALL' && c.status !== status) return false;
          return true;
        })
        .sort((a, b) => b.createdAt - a.createdAt)
        .map((c) => {
          const settledCount = Array.from(donations.values()).filter(
            (d) => d.campaignId === c.id && d.paymentStatus === 'SETTLEMENT'
          ).length;
          return {
            ...c,
            createdBy: hydrateCreatedBy(c.createdById),
            _count: { donations: settledCount },
          };
        });
    },
    async findByIdOrSlug(idOrSlug) {
      let found = campaigns.get(idOrSlug) ?? null;
      if (!found) {
        for (const c of campaigns.values()) {
          if (c.slug === idOrSlug) {
            found = c;
            break;
          }
        }
      }
      if (!found) return null;

      const settledDonations = Array.from(donations.values())
        .filter((d) => d.campaignId === found.id && d.paymentStatus === 'SETTLEMENT')
        .sort((a, b) => (b.paidAt ?? b.createdAt) - (a.paidAt ?? a.createdAt))
        .map((d) => {
          const u = users.get(d.userId);
          return {
            ...d,
            user: u ? { name: u.name, city: u.city, province: u.province } : null,
          };
        });

      return { ...found, createdBy: hydrateCreatedBy(found.createdById), donations: settledDonations };
    },
    async findById(id) {
      const found = campaigns.get(id);
      if (!found) return null;
      return { ...found, createdBy: hydrateCreatedBy(found.createdById) };
    },
    async findBySlug(slug) {
      for (const c of campaigns.values()) {
        if (c.slug === slug) return c;
      }
      return null;
    },
    async create(data) {
      const c = { id: crypto.randomUUID(), createdAt: new Date(), createdById: null, ...data };
      campaigns.set(c.id, c);
      return { ...c, createdBy: hydrateCreatedBy(c.createdById) };
    },
    async update(id, data) {
      const existing = campaigns.get(id);
      if (!existing) return null;
      const updated = { ...existing, ...data };
      campaigns.set(id, updated);
      return { ...updated, createdBy: hydrateCreatedBy(updated.createdById) };
    },
    async countSettledDonations(campaignId) {
      return Array.from(donations.values()).filter(
        (d) => d.campaignId === campaignId && d.paymentStatus === 'SETTLEMENT'
      ).length;
    },
    async delete(id) {
      const existing = campaigns.get(id);
      campaigns.delete(id);
      return existing;
    },
    async findPublicPrayers({ limit = 6 } = {}) {
      const take = Math.min(20, Math.max(1, Number(limit) || 6));
      return Array.from(donations.values())
        .filter(
          (d) =>
            d.paymentStatus === 'SETTLEMENT' &&
            typeof d.prayerNote === 'string' &&
            d.prayerNote.trim().length > 0
        )
        .sort((a, b) => (b.paidAt ?? b.createdAt) - (a.paidAt ?? a.createdAt))
        .slice(0, take)
        .map((d) => {
          const u = users.get(d.userId);
          const c = campaigns.get(d.campaignId);
          return {
            ...d,
            user: u ? { name: u.name, city: u.city, province: u.province } : null,
            campaign: c ? { id: c.id, title: c.title, slug: c.slug } : null,
          };
        });
    },
  };

  const donationRepository = {
    async createDonation(data) {
      const d = { id: crypto.randomUUID(), createdAt: new Date(), paidAt: null, ...data };
      donations.set(d.id, d);
      const c = campaigns.get(d.campaignId);
      return { ...d, campaign: c };
    },
    async findByOrderId(orderId) {
      for (const d of donations.values()) {
        if (d.orderId === orderId) {
          const cert = Array.from(certificates.values()).find((x) => x.donationId === d.id) ?? null;
          return {
            ...d,
            user: users.get(d.userId) ?? null,
            campaign: campaigns.get(d.campaignId) ?? null,
            certificate: cert,
          };
        }
      }
      return null;
    },
    async findByUserId(userId) {
      return Array.from(donations.values())
        .filter((d) => d.userId === userId)
        .sort((a, b) => b.createdAt - a.createdAt)
        .map((d) => {
          const cert = Array.from(certificates.values()).find((x) => x.donationId === d.id) ?? null;
          const camp = campaigns.get(d.campaignId) ?? null;
          return {
            ...d,
            campaign: camp ? { ...camp, createdBy: hydrateCreatedBy(camp.createdById) } : null,
            certificate: cert,
          };
        });
    },
    async runSettlementTransaction({ orderId, targetStatus }) {
      let donation = null;
      for (const d of donations.values()) {
        if (d.orderId === orderId) {
          donation = d;
          break;
        }
      }
      if (!donation) {
        throw new AppError(404, 'DONATION_NOT_FOUND', 'Transaksi wakaf tidak ditemukan.');
      }

      if (donation.paymentStatus === 'SETTLEMENT') {
        const existingCert =
          Array.from(certificates.values()).find((x) => x.donationId === donation.id) ?? null;
        const campaign = campaigns.get(donation.campaignId);
        return {
          alreadySettled: true,
          paymentStatus: 'SETTLEMENT',
          campaignStatus: campaign?.status,
          certificate: existingCert,
        };
      }

      if (targetStatus !== 'SETTLEMENT') {
        donation.paymentStatus = targetStatus;
        return {
          alreadySettled: false,
          paymentStatus: targetStatus,
          certificate: null,
        };
      }

      const campaign = campaigns.get(donation.campaignId);
      const user = users.get(donation.userId);
      const paidAt = new Date();

      donation.paymentStatus = 'SETTLEMENT';
      donation.paidAt = paidAt;

      const nextCollected = BigInt(campaign.collectedAmount) + BigInt(donation.amount);
      const nextStatus =
        nextCollected >= BigInt(campaign.targetAmount) && campaign.status === 'PENGGALANGAN'
          ? 'TERDANAI'
          : campaign.status;

      campaign.collectedAmount = nextCollected;
      campaign.status = nextStatus;

      const cert = {
        id: crypto.randomUUID(),
        donationId: donation.id,
        certificateCode: `WKF-2026-${crypto.randomBytes(6).toString('hex').toUpperCase()}`,
        wakifName: user?.name || 'Wakif',
        amount: BigInt(donation.amount),
        packageQty: donation.packageQty ?? null,
        packageLabel: donation.packageLabel ?? null,
        issuedAt: paidAt,
      };
      certificates.set(cert.id, cert);

      const publicWakifLabel = donation.isAnonymous ? 'Hamba Allah' : user?.name || 'Wakif';
      const entry = {
        id: crypto.randomUUID(),
        campaignId: campaign.id,
        donationId: donation.id,
        type: 'MASUK',
        amount: BigInt(donation.amount),
        description: formatWakafLedgerDescription({
          publicWakifLabel,
          packageQty: donation.packageQty ?? null,
          amount: donation.amount,
          unitName: donation.packageLabel || campaign.unitName,
        }),
        receiptUrl: null,
        createdAt: paidAt,
      };
      ledgerEntries.set(entry.id, entry);

      return {
        alreadySettled: false,
        paymentStatus: 'SETTLEMENT',
        campaignStatus: nextStatus,
        collectedAmount: Number(nextCollected),
        certificate: cert,
      };
    },
  };

  async function seedDefaultActors() {
    const [nazhirHash, wakifHash, superAdminHash] = await Promise.all([
      bcrypt.hash('Nazhir123!', 10),
      bcrypt.hash('Wakif123!', 10),
      bcrypt.hash('SuperAdmin123!', 10),
    ]);

    const superAdmin = await userRepository.create({
      name: 'Super Admin Wakafin',
      email: 'superadmin@wakafin.id',
      passwordHash: superAdminHash,
      role: 'SUPER_ADMIN',
      isActive: true,
      province: 'DKI Jakarta',
      city: 'Jakarta Selatan',
    });

    const nazhir = await userRepository.create({
      name: 'Nazhir Amanah',
      email: 'nazhir@wakafin.id',
      passwordHash: nazhirHash,
      role: 'NAZHIR',
      isActive: true,
      province: 'DKI Jakarta',
      city: 'Jakarta Selatan',
    });

    const wakifA = await userRepository.create({
      name: 'Ahmad Fauzi',
      email: 'wakif1@wakafin.id',
      passwordHash: wakifHash,
      role: 'WAKIF',
      isActive: true,
      province: 'Jawa Barat',
      city: 'Kota Bandung',
    });

    const wakifB = await userRepository.create({
      name: 'Siti Rahmawati',
      email: 'wakif2@wakafin.id',
      passwordHash: wakifHash,
      role: 'WAKIF',
      isActive: true,
      province: 'Banten',
      city: 'Tangerang Selatan',
    });

    return { superAdmin, nazhir, wakifA, wakifB };
  }

  const transparencyRepository = {
    async findCertificateByCode(code) {
      for (const cert of certificates.values()) {
        if (cert.certificateCode === code) {
          const d = donations.get(cert.donationId);
          const c = d ? campaigns.get(d.campaignId) : null;
          return {
            ...cert,
            donation: d
              ? {
                  ...d,
                  campaign: c ? { ...c, createdBy: hydrateCreatedBy(c.createdById) } : null,
                }
              : null,
          };
        }
      }
      return null;
    },
    async findLedgerByCampaign(campaignId, type) {
      return Array.from(ledgerEntries.values())
        .filter((e) => e.campaignId === campaignId && (!type || type === 'ALL' || e.type === type))
        .sort((a, b) => b.createdAt - a.createdAt);
    },
    async getCampaignLedgerTotals(campaignId) {
      let totalMasuk = BigInt(0);
      let totalKeluar = BigInt(0);
      for (const e of ledgerEntries.values()) {
        if (e.campaignId !== campaignId) continue;
        if (e.type === 'MASUK') totalMasuk += BigInt(e.amount);
        else if (e.type === 'KELUAR') totalKeluar += BigInt(e.amount);
      }
      return {
        totalMasuk: Number(totalMasuk),
        totalKeluar: Number(totalKeluar),
        saldoTersisa: Number(totalMasuk - totalKeluar),
      };
    },
    async createExpenseEntry({ campaignId, amount, description, receiptUrl }) {
      const entry = {
        id: crypto.randomUUID(),
        campaignId,
        donationId: null,
        type: 'KELUAR',
        amount: BigInt(amount),
        description,
        receiptUrl: receiptUrl ?? null,
        createdAt: new Date(),
      };
      ledgerEntries.set(entry.id, entry);
      return entry;
    },
    async findMilestonesByCampaign(campaignId) {
      return Array.from(assetMilestones.values())
        .filter((m) => m.campaignId === campaignId)
        .sort((a, b) => b.createdAt - a.createdAt);
    },
    async createMilestoneAndSyncCampaign({ campaignId, phase, title, description, photoUrl }) {
      const ms = {
        id: crypto.randomUUID(),
        campaignId,
        phase,
        title,
        description,
        photoUrl: photoUrl ?? null,
        createdAt: new Date(),
      };
      assetMilestones.set(ms.id, ms);
      if (phase === 'AKTIF') {
        const c = campaigns.get(campaignId);
        if (c) c.status = 'AKTIF';
      }
      return ms;
    },
    async closeCampaignWithAuditMilestone({ campaignId, closureNote }) {
      const c = campaigns.get(campaignId);
      c.status = 'DITUTUP';
      c.closureNote = closureNote ?? null;
      const ms = {
        id: crypto.randomUUID(),
        campaignId,
        phase: 'PENUTUPAN',
        title: 'Penutupan Program & Catatan Penyesuaian Aset Wakaf',
        description:
          closureNote ||
          'Program wakaf telah ditutup oleh Nazhir setelah target penghimpunan terpenuhi.',
        photoUrl: null,
        createdAt: new Date(),
      };
      assetMilestones.set(ms.id, ms);
      return { campaign: c, milestone: ms };
    },
    async findAllSettledDonationsForAnalytics({ createdById = null } = {}) {
      return Array.from(donations.values())
        .filter((d) => {
          if (d.paymentStatus !== 'SETTLEMENT') return false;
          if (!createdById) return true;
          const camp = campaigns.get(d.campaignId);
          return camp?.createdById === createdById;
        })
        .sort((a, b) => (a.paidAt ?? a.createdAt) - (b.paidAt ?? b.createdAt))
        .map((d) => {
          const u = users.get(d.userId);
          return {
            id: d.id,
            userId: d.userId,
            campaignId: d.campaignId,
            amount: d.amount,
            paidAt: d.paidAt,
            createdAt: d.createdAt,
            user: u ? { province: u.province, city: u.city } : null,
          };
        });
    },
    async findSettledDonationsByCampaignForAnalytics(campaignId) {
      return Array.from(donations.values())
        .filter((d) => d.campaignId === campaignId && d.paymentStatus === 'SETTLEMENT')
        .sort((a, b) => (a.paidAt ?? a.createdAt) - (b.paidAt ?? b.createdAt))
        .map((d) => {
          const u = users.get(d.userId);
          return {
            id: d.id,
            userId: d.userId,
            campaignId: d.campaignId,
            amount: d.amount,
            paidAt: d.paidAt,
            createdAt: d.createdAt,
            user: u ? { province: u.province, city: u.city } : null,
          };
        });
    },
    async findAnalyticsCampaignOverview({ createdById = null } = {}) {
      return Array.from(campaigns.values())
        .filter((c) => {
          if (!PUBLIC_STATUSES.includes(c.status)) return false;
          if (createdById && c.createdById !== createdById) return false;
          return true;
        })
        .sort((a, b) => b.createdAt - a.createdAt)
        .map((c) => {
          let disbursedAmount = 0;
          for (const e of ledgerEntries.values()) {
            if (e.campaignId === c.id && e.type === 'KELUAR') {
              disbursedAmount += Number(e.amount);
            }
          }
          return {
            id: c.id,
            title: c.title,
            slug: c.slug,
            status: c.status,
            targetAmount: Number(c.targetAmount),
            collectedAmount: Number(c.collectedAmount),
            disbursedAmount,
          };
        });
    },
  };

  const auditRepository = {
    async logAction({ actorId, actorRole, action, targetType, targetId = null, summary }) {
      const log = {
        id: crypto.randomUUID(),
        actorId: actorId ?? null,
        actorRole,
        action,
        targetType,
        targetId: targetId ? String(targetId) : null,
        summary,
        createdAt: new Date(),
      };
      auditLogs.set(log.id, log);
      const actor = actorId ? users.get(actorId) : null;
      return {
        ...log,
        actor: actor
          ? { id: actor.id, name: actor.name, email: actor.email, role: actor.role }
          : null,
      };
    },
    async findLogs({ action, limit = 100 } = {}) {
      return Array.from(auditLogs.values())
        .filter((l) => (!action ? true : l.action === action))
        .sort((a, b) => b.createdAt - a.createdAt)
        .slice(0, limit)
        .map((l) => {
          const actor = l.actorId ? users.get(l.actorId) : null;
          return {
            ...l,
            actor: actor
              ? { id: actor.id, name: actor.name, email: actor.email, role: actor.role }
              : null,
          };
        });
    },
  };

  const adminRepository = {
    async listUsers({ role, search } = {}) {
      const q = search ? search.trim().toLowerCase() : '';
      return Array.from(users.values())
        .filter((u) => {
          if (role && role !== 'ALL' && u.role !== role) return false;
          if (q && !u.name.toLowerCase().includes(q) && !u.email.toLowerCase().includes(q)) {
            return false;
          }
          return true;
        })
        .sort((a, b) => b.createdAt - a.createdAt)
        .map((u) => ({
          ...u,
          _count: {
            donations: Array.from(donations.values()).filter((d) => d.userId === u.id).length,
          },
        }));
    },
    async countActiveSuperAdmins() {
      return Array.from(users.values()).filter(
        (u) => u.role === 'SUPER_ADMIN' && u.isActive !== false
      ).length;
    },
    async updateUserRole(id, role) {
      const u = users.get(id);
      if (!u) return null;
      const updated = { ...u, role };
      users.set(id, updated);
      return updated;
    },
    async updateUserStatus(id, isActive) {
      const u = users.get(id);
      if (!u) return null;
      const updated = { ...u, isActive };
      users.set(id, updated);
      return updated;
    },
    async listAllDonations({ status, campaignId, limit = 100 } = {}) {
      return Array.from(donations.values())
        .filter((d) => {
          if (status && status !== 'ALL' && d.paymentStatus !== status) return false;
          if (campaignId && d.campaignId !== campaignId) return false;
          return true;
        })
        .sort((a, b) => b.createdAt - a.createdAt)
        .slice(0, limit)
        .map((d) => ({
          ...d,
          user: users.get(d.userId) ?? null,
          campaign: campaigns.get(d.campaignId) ?? null,
          certificate:
            Array.from(certificates.values()).find((c) => c.donationId === d.id) ?? null,
        }));
    },
  };

  function hydrateApplication(app) {
    if (!app) return null;
    const applicant = users.get(app.userId) ?? null;
    const reviewer = app.reviewedById ? users.get(app.reviewedById) ?? null : null;
    return {
      ...app,
      user: applicant
        ? {
            id: applicant.id,
            name: applicant.name,
            email: applicant.email,
            role: applicant.role,
            province: applicant.province,
            city: applicant.city,
          }
        : null,
      reviewedBy: reviewer
        ? { id: reviewer.id, name: reviewer.name, email: reviewer.email }
        : null,
    };
  }

  const nazhirApplicationRepository = {
    async create(data) {
      const now = new Date();
      const app = {
        id: crypto.randomUUID(),
        reviewNote: null,
        reviewedById: null,
        reviewedAt: null,
        createdAt: now,
        updatedAt: now,
        ...data,
      };
      nazhirApplications.set(app.id, app);
      return hydrateApplication(app);
    },
    async findById(id) {
      return hydrateApplication(nazhirApplications.get(id));
    },
    async findPendingByUserId(userId) {
      for (const app of nazhirApplications.values()) {
        if (app.userId === userId && app.status === 'PENDING') return app;
      }
      return null;
    },
    async findByUserId(userId) {
      return Array.from(nazhirApplications.values())
        .filter((a) => a.userId === userId)
        .sort((a, b) => b.createdAt - a.createdAt)
        .map(hydrateApplication);
    },
    async findLatestApprovedByUserId(userId) {
      const approved = Array.from(nazhirApplications.values())
        .filter((a) => a.userId === userId && a.status === 'APPROVED')
        .sort((a, b) => (b.reviewedAt ?? b.createdAt) - (a.reviewedAt ?? a.createdAt));
      return approved[0] ? hydrateApplication(approved[0]) : null;
    },
    async findAll({ status } = {}) {
      return Array.from(nazhirApplications.values())
        .filter((a) => (!status || status === 'ALL' ? true : a.status === status))
        .sort((a, b) => b.createdAt - a.createdAt)
        .map(hydrateApplication);
    },
    async approveApplicationTransaction({ applicationId, reviewerId, reviewNote }) {
      const app = nazhirApplications.get(applicationId);
      if (!app) return null;
      const applicant = users.get(app.userId);
      if (applicant && applicant.role === 'WAKIF') {
        users.set(applicant.id, { ...applicant, role: 'NAZHIR' });
      }
      const updated = {
        ...app,
        status: 'APPROVED',
        reviewNote: reviewNote ?? null,
        reviewedById: reviewerId,
        reviewedAt: new Date(),
        updatedAt: new Date(),
      };
      nazhirApplications.set(app.id, updated);
      return hydrateApplication(updated);
    },
    async rejectApplication({ applicationId, reviewerId, reviewNote }) {
      const app = nazhirApplications.get(applicationId);
      if (!app) return null;
      const updated = {
        ...app,
        status: 'REJECTED',
        reviewNote,
        reviewedById: reviewerId,
        reviewedAt: new Date(),
        updatedAt: new Date(),
      };
      nazhirApplications.set(app.id, updated);
      return hydrateApplication(updated);
    },
  };

  function hydrateDisbursement(d) {
    if (!d) return null;
    const camp = campaigns.get(d.campaignId) ?? null;
    const requester = d.requestedById ? users.get(d.requestedById) ?? null : null;
    const reviewer = d.reviewedById ? users.get(d.reviewedById) ?? null : null;
    return {
      ...d,
      campaign: camp
        ? {
            id: camp.id,
            title: camp.title,
            slug: camp.slug,
            status: camp.status,
            collectedAmount: camp.collectedAmount,
            targetAmount: camp.targetAmount,
          }
        : null,
      requestedBy: requester
        ? { id: requester.id, name: requester.name, email: requester.email, role: requester.role }
        : null,
      reviewedBy: reviewer
        ? { id: reviewer.id, name: reviewer.name, email: reviewer.email }
        : null,
    };
  }

  const disbursementRepository = {
    async create(data) {
      const now = new Date();
      const row = {
        id: crypto.randomUUID(),
        transferProofUrl: null,
        reviewNote: null,
        reviewedById: null,
        reviewedAt: null,
        createdAt: now,
        updatedAt: now,
        ...data,
      };
      disbursementRequests.set(row.id, row);
      return hydrateDisbursement(row);
    },
    async findById(id) {
      return hydrateDisbursement(disbursementRequests.get(id));
    },
    async findByCampaignId(campaignId) {
      return Array.from(disbursementRequests.values())
        .filter((d) => d.campaignId === campaignId)
        .sort((a, b) => b.createdAt - a.createdAt)
        .map(hydrateDisbursement);
    },
    async findForOwnerOrAdmin({ requestedById = null, status } = {}) {
      return Array.from(disbursementRequests.values())
        .filter((d) => {
          if (requestedById && d.requestedById !== requestedById) return false;
          if (status && status !== 'ALL' && d.status !== status) return false;
          return true;
        })
        .sort((a, b) => b.createdAt - a.createdAt)
        .map(hydrateDisbursement);
    },
    async getCampaignEscrowBreakdown(campaignId) {
      let totalPending = BigInt(0);
      let totalDisbursed = BigInt(0);
      for (const d of disbursementRequests.values()) {
        if (d.campaignId !== campaignId) continue;
        if (d.status === 'PENDING') totalPending += BigInt(d.amount);
        else if (d.status === 'DISBURSED') totalDisbursed += BigInt(d.amount);
      }
      return {
        totalPending: Number(totalPending),
        totalDisbursed: Number(totalDisbursed),
        totalReserved: Number(totalPending + totalDisbursed),
      };
    },
    async markDisbursed({ id, reviewerId, transferProofUrl, reviewNote }) {
      const existing = disbursementRequests.get(id);
      if (!existing) return null;
      const updated = {
        ...existing,
        status: 'DISBURSED',
        transferProofUrl,
        reviewNote: reviewNote ?? null,
        reviewedById: reviewerId,
        reviewedAt: new Date(),
        updatedAt: new Date(),
      };
      disbursementRequests.set(id, updated);
      return hydrateDisbursement(updated);
    },
    async markRejected({ id, reviewerId, reviewNote }) {
      const existing = disbursementRequests.get(id);
      if (!existing) return null;
      const updated = {
        ...existing,
        status: 'REJECTED',
        reviewNote,
        reviewedById: reviewerId,
        reviewedAt: new Date(),
        updatedAt: new Date(),
      };
      disbursementRequests.set(id, updated);
      return hydrateDisbursement(updated);
    },
  };

  return {
    stores: {
      users,
      campaigns,
      donations,
      certificates,
      ledgerEntries,
      assetMilestones,
      auditLogs,
      nazhirApplications,
      disbursementRequests,
    },
    userRepository,
    campaignRepository,
    donationRepository,
    transparencyRepository,
    auditRepository,
    adminRepository,
    nazhirApplicationRepository,
    disbursementRepository,
    seedDefaultActors,
  };
}
