import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { createAuthService } from '../src/services/authService.js';
import { createCampaignService } from '../src/services/campaignService.js';
import { createDonationService } from '../src/services/donationService.js';
import { createInMemoryRepositories } from './helpers/inMemoryStore.js';

describe('Sprint 2 Fase 2A — Campaign CRUD, Upload Validation, RBAC (T9) & Anonymity Masking (T6)', () => {
  let app;
  let repos;
  let actors;
  let nazhirToken;
  let superAdminToken;
  let wakifToken;

  beforeEach(async () => {
    repos = createInMemoryRepositories();
    actors = await repos.seedDefaultActors();

    const authService = createAuthService(repos.userRepository);
    const campaignService = createCampaignService({
      campaignRepository: repos.campaignRepository,
      uploadImage: async () => 'https://storage.example.test/banners/mock-banner.jpg',
    });
    const donationService = createDonationService({
      campaignRepository: repos.campaignRepository,
      donationRepository: repos.donationRepository,
      userRepository: repos.userRepository,
      midtransClient: {
        createSnapToken: async () => ({ token: 'snap-mock-token' }),
        fetchTransactionStatus: async () => ({ transaction_status: 'settlement' }),
      },
      midtransServerKey: 'test-server-key',
    });

    app = createApp({ authService, campaignService, donationService });

    const nazhirLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nazhir@wakafin.id', password: 'Nazhir123!' });
    nazhirToken = nazhirLogin.body.data.token;

    const superAdminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'superadmin@wakafin.id', password: 'SuperAdmin123!' });
    superAdminToken = superAdminLogin.body.data.token;

    const wakifLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'wakif1@wakafin.id', password: 'Wakif123!' });
    wakifToken = wakifLogin.body.data.token;
  });

  it('T9: WAKIF receives 403 Forbidden when attempting to create a campaign', async () => {
    const res = await request(app)
      .post('/api/campaigns')
      .set('Authorization', `Bearer ${wakifToken}`)
      .send({
        title: 'Wakaf Sumur Bor',
        description: 'Pengadaan sumur bor desa untuk air bersih warga.',
        target_amount: 10000000,
        unit_name: '1 Meter Pipa',
        unit_price: 100000,
        deadline: '2026-12-31T23:59:59.000Z',
        nazhir_contact: 'nazhir@wakafin.id',
      });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN_ROLE');
  });

  it('NAZHIR can create, list, update, and delete an empty campaign with banner upload', async () => {
    const createRes = await request(app)
      .post('/api/campaigns')
      .set('Authorization', `Bearer ${nazhirToken}`)
      .field('title', 'Wakaf Sumur Bor Desa Sukamaju')
      .field('description', 'Pengadaan sumur bor kedalaman 60 meter untuk 180 KK.')
      .field('target_amount', '10000000')
      .field('unit_name', '1 Sak Semen')
      .field('unit_price', '50000')
      .field('deadline', '2026-12-31T23:59:59.000Z')
      .field('nazhir_contact', 'nazhir@wakafin.id')
      .attach('banner', Buffer.from('fake-jpeg-bytes'), {
        filename: 'sumur.jpg',
        contentType: 'image/jpeg',
      });

    expect(createRes.status).toBe(201);
    const campaign = createRes.body.data.campaign;
    expect(campaign.banner_url).toBe('https://storage.example.test/banners/mock-banner.jpg');
    expect(campaign.sisa_target).toBe(10000000);
    expect(campaign.status).toBe('MENUNGGU_PERSETUJUAN');

    // Pending draft hidden from public catalog, visible in owner's /campaigns/mine
    const publicListRes = await request(app).get('/api/campaigns');
    expect(publicListRes.status).toBe(200);
    expect(publicListRes.body.data.campaigns).toHaveLength(0);

    const mineRes = await request(app)
      .get('/api/campaigns/mine')
      .set('Authorization', `Bearer ${nazhirToken}`);
    expect(mineRes.status).toBe(200);
    expect(mineRes.body.data.campaigns).toHaveLength(1);

    const patchRes = await request(app)
      .patch(`/api/campaigns/${campaign.id}`)
      .set('Authorization', `Bearer ${nazhirToken}`)
      .send({ title: 'Wakaf Sumur Bor Sukamaju Tahap 1' });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.campaign.title).toBe('Wakaf Sumur Bor Sukamaju Tahap 1');

    const delRes = await request(app)
      .delete(`/api/campaigns/${campaign.id}`)
      .set('Authorization', `Bearer ${nazhirToken}`);
    expect(delRes.status).toBe(200);
    expect(delRes.body.data.deleted).toBe(true);
  });

  it('Rejects non-image upload (PDF) with 400 Bad Request', async () => {
    const res = await request(app)
      .post('/api/campaigns')
      .set('Authorization', `Bearer ${nazhirToken}`)
      .field('title', 'Wakaf Madrasah')
      .field('description', 'Pengadaan meja belajar santri madrasah.')
      .field('target_amount', '5000000')
      .field('unit_name', '1 Meja')
      .field('unit_price', '250000')
      .field('deadline', '2026-12-31T23:59:59.000Z')
      .field('nazhir_contact', 'nazhir@wakafin.id')
      .attach('banner', Buffer.from('%PDF-1.4'), {
        filename: 'doc.pdf',
        contentType: 'application/pdf',
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_FILE_TYPE');
  });

  it('Blocks deleting campaign with SETTLEMENT donation (409) and masks anonymous donor in public detail (T6)', async () => {
    const created = await repos.campaignRepository.create({
      title: 'Wakaf Masjid Al-Ikhlas',
      slug: 'wakaf-masjid-al-ikhlas',
      description: 'Renovasi tempat wudhu masjid.',
      bannerUrl: 'https://example.test/banner.jpg',
      targetAmount: BigInt(1000000),
      collectedAmount: BigInt(0),
      unitName: '1 Sak Semen',
      unitPrice: BigInt(50000),
      status: 'PENGGALANGAN',
      deadline: new Date('2026-12-31T23:59:59.000Z'),
      nazhirContact: 'dkm@wakafin.id',
      createdById: actors.nazhir.id,
    });

    const checkout = await request(app)
      .post('/api/donations/checkout')
      .set('Authorization', `Bearer ${wakifToken}`)
      .send({
        campaign_id: created.id,
        package_qty: 2,
        ikrar_accepted: true,
        is_anonymous: true,
      });

    await request(app)
      .post(`/api/donations/${checkout.body.data.order_id}/check-status`)
      .set('Authorization', `Bearer ${wakifToken}`);

    // Delete must fail with 409 Conflict
    const delRes = await request(app)
      .delete(`/api/campaigns/${created.id}`)
      .set('Authorization', `Bearer ${nazhirToken}`);
    expect(delRes.status).toBe(409);
    expect(delRes.body.error.code).toBe('CAMPAIGN_HAS_SETTLED_DONATIONS');

    // Public detail masks anonymous Wakif as "Hamba Allah"
    const detailRes = await request(app).get(`/api/campaigns/${created.slug}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.data.campaign.recent_donors[0].display_name).toBe('Hamba Allah');
  });

  it('Geo Coordinates: NAZHIR can save & update optional location_name/latitude/longitude and rejects half-coordinates (400)', async () => {
    const createRes = await request(app)
      .post('/api/campaigns')
      .set('Authorization', `Bearer ${nazhirToken}`)
      .send({
        title: 'Wakaf Sumur Bor Tanah Datar',
        description: 'Pengadaan sumur bor air bersih untuk masyarakat nagari.',
        target_amount: 10000000,
        unit_name: '1 Meter Pipa',
        unit_price: 100000,
        deadline: '2026-12-31T23:59:59.000Z',
        nazhir_contact: 'nazhir@wakafin.id',
        location_name: 'Kabupaten Tanah Datar, Sumatera Barat',
        latitude: -0.4642,
        longitude: 100.588,
      });

    expect(createRes.status).toBe(201);
    const created = createRes.body.data.campaign;
    expect(created.location_name).toBe('Kabupaten Tanah Datar, Sumatera Barat');
    expect(created.latitude).toBeCloseTo(-0.4642);
    expect(created.longitude).toBeCloseTo(100.588);

    // Update coordinates
    const patchRes = await request(app)
      .patch(`/api/campaigns/${created.id}`)
      .set('Authorization', `Bearer ${nazhirToken}`)
      .send({
        location_name: 'Kota Banjarmasin, Kalimantan Selatan',
        latitude: -3.3194,
        longitude: 114.5908,
      });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.campaign.location_name).toBe('Kota Banjarmasin, Kalimantan Selatan');
    expect(patchRes.body.data.campaign.latitude).toBeCloseTo(-3.3194);

    // Reject latitude without longitude
    const invalidGeo = await request(app)
      .post('/api/campaigns')
      .set('Authorization', `Bearer ${nazhirToken}`)
      .send({
        title: 'Wakaf Koordinat Tidak Lengkap',
        description: 'Uji validasi koordinat parsial.',
        target_amount: 1000000,
        unit_name: '1 Paket',
        unit_price: 100000,
        deadline: '2026-12-31T23:59:59.000Z',
        nazhir_contact: 'nazhir@wakafin.id',
        latitude: -6.2,
      });
    expect(invalidGeo.status).toBe(400);
  });

  it('Public Prayers (HP-2): GET /api/campaigns/prayers returns only settled prayers, masks anonymous donor, and leaks zero PII', async () => {
    const createRes = await request(app)
      .post('/api/campaigns')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        title: 'Wakaf Sumur Bor Doa',
        description: 'Pengadaan sumur bor untuk uji daftar doa publik.',
        target_amount: 5000000,
        unit_name: '1 Meter Pipa',
        unit_price: 100000,
        deadline: '2026-12-31T23:59:59.000Z',
        nazhir_contact: 'nazhir@wakafin.id',
      });
    const campaign = createRes.body.data.campaign;

    // 1. Settled anonymous prayer
    const anonCheckout = await request(app)
      .post('/api/donations/checkout')
      .set('Authorization', `Bearer ${wakifToken}`)
      .send({
        campaign_id: campaign.id,
        amount: 50000,
        ikrar_accepted: true,
        is_anonymous: true,
        prayer_note: 'Semoga air bersihnya membawa berkah bagi seluruh warga',
      });
    await request(app)
      .post(`/api/donations/${anonCheckout.body.data.order_id}/check-status`)
      .set('Authorization', `Bearer ${wakifToken}`);

    // 2. Pending prayer (must NOT appear publicly)
    await request(app)
      .post('/api/donations/checkout')
      .set('Authorization', `Bearer ${wakifToken}`)
      .send({
        campaign_id: campaign.id,
        amount: 20000,
        ikrar_accepted: true,
        is_anonymous: false,
        prayer_note: 'Doa pending yang tidak boleh muncul di publik',
      });

    const prayersRes = await request(app).get('/api/campaigns/prayers?limit=6');
    expect(prayersRes.status).toBe(200);
    const list = prayersRes.body.data.prayers;
    expect(list).toHaveLength(1);
    expect(list[0].wakif_name).toBe('Hamba Allah');
    expect(list[0].prayer_note).toBe('Semoga air bersihnya membawa berkah bagi seluruh warga');
    expect(list[0].campaign_slug).toBe(campaign.slug);
    expect(list[0].email).toBeUndefined();
    expect(list[0].user_id).toBeUndefined();
  });
});
