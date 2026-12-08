import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { createApp } from '../src/app.js';
import { createAuthService } from '../src/services/authService.js';
import { serializeBigInt } from '../src/utils/response.js';

function createInMemoryUserRepository() {
  const store = new Map();

  return {
    _store: store,
    async findByEmail(email) {
      for (const user of store.values()) {
        if (user.email === email) return user;
      }
      return null;
    },
    async findById(id) {
      return store.get(id) ?? null;
    },
    async create(data) {
      const user = {
        id: crypto.randomUUID(),
        createdAt: new Date(),
        ...data,
      };
      store.set(user.id, user);
      return user;
    },
    async updateDomicile(id, { province, city }) {
      const existing = store.get(id);
      if (!existing) return null;
      const updated = { ...existing, province, city };
      store.set(id, updated);
      return updated;
    },
  };
}

describe('Sprint 1 — Core Health, BigInt Serializer, Auth & RBAC (R1 / T9)', () => {
  let userRepo;
  let app;

  beforeEach(async () => {
    userRepo = createInMemoryUserRepository();
    const nazhirHash = await bcrypt.hash('Nazhir123!', 10);
    await userRepo.create({
      name: 'Nazhir Amanah',
      email: 'nazhir@wakafin.id',
      passwordHash: nazhirHash,
      role: 'NAZHIR',
      province: 'DKI Jakarta',
      city: 'Jakarta Selatan',
    });

    const authService = createAuthService(userRepo);
    app = createApp({ authService });
  });

  it('GET /api/health returns 200 OK', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
  });

  it('serializeBigInt converts nested BigInt safely for JSON responses', () => {
    const payload = {
      target_amount: BigInt(45000000),
      nested: [{ amount: BigInt(150000) }],
    };
    const serialized = serializeBigInt(payload);
    expect(() => JSON.stringify(serialized)).not.toThrow();
    expect(serialized.target_amount).toBe(45000000);
    expect(serialized.nested[0].amount).toBe(150000);
  });

  it('POST /api/auth/register creates WAKIF with hashed password and ignores injected role', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Budi Santoso',
      email: 'Budi@Example.com',
      password: 'Password123!',
      province: 'Jawa Barat',
      city: 'Kota Bandung',
      role: 'NAZHIR', // harus diabaikan oleh sistem
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.email).toBe('budi@example.com');
    expect(res.body.data.user.role).toBe('WAKIF');
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(res.body.data.user.password_hash).toBeUndefined();

    const stored = await userRepo.findByEmail('budi@example.com');
    expect(stored.passwordHash).not.toBe('Password123!');
    expect(await bcrypt.compare('Password123!', stored.passwordHash)).toBe(true);
  });

  it('POST /api/auth/register rejects duplicate email with 409 Conflict', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Wakif Pertama',
      email: 'sama@wakafin.id',
      password: 'Password123!',
      province: 'Banten',
      city: 'Tangerang',
    });

    const dup = await request(app).post('/api/auth/register').send({
      name: 'Wakif Kedua',
      email: 'sama@wakafin.id',
      password: 'Password123!',
      province: 'Banten',
      city: 'Tangerang',
    });

    expect(dup.status).toBe(409);
    expect(dup.body.success).toBe(false);
    expect(dup.body.error.code).toBe('EMAIL_ALREADY_REGISTERED');
  });

  it('POST /api/auth/login returns JWT on valid credentials and 401 on wrong password', async () => {
    const bad = await request(app).post('/api/auth/login').send({
      email: 'nazhir@wakafin.id',
      password: 'SalahPassword',
    });
    expect(bad.status).toBe(401);

    const ok = await request(app).post('/api/auth/login').send({
      email: 'nazhir@wakafin.id',
      password: 'Nazhir123!',
    });
    expect(ok.status).toBe(200);
    expect(ok.body.data.token).toBeTruthy();
    expect(ok.body.data.user.role).toBe('NAZHIR');
  });

  it('GET /api/auth/me requires Bearer token and PATCH /api/users/domicile updates province & city', async () => {
    const unauth = await request(app).get('/api/auth/me');
    expect(unauth.status).toBe(401);

    const reg = await request(app).post('/api/auth/register').send({
      name: 'Siti Aminah',
      email: 'siti@wakafin.id',
      password: 'Password123!',
      province: 'Jawa Tengah',
      city: 'Semarang',
    });
    const token = reg.body.data.token;

    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(me.status).toBe(200);
    expect(me.body.data.user.email).toBe('siti@wakafin.id');

    const patch = await request(app)
      .patch('/api/users/domicile')
      .set('Authorization', `Bearer ${token}`)
      .send({ province: 'DI Yogyakarta', city: 'Sleman' });
    expect(patch.status).toBe(200);
    expect(patch.body.data.user.province).toBe('DI Yogyakarta');
    expect(patch.body.data.user.city).toBe('Sleman');
  });

  it('RBAC (T9): WAKIF receives 403 Forbidden on NAZHIR endpoint, while NAZHIR receives 200 OK', async () => {
    const wakifReg = await request(app).post('/api/auth/register').send({
      name: 'Wakif Biasa',
      email: 'wakif@wakafin.id',
      password: 'Password123!',
      province: 'Jawa Timur',
      city: 'Surabaya',
    });

    const forbidden = await request(app)
      .get('/api/nazhir/ping')
      .set('Authorization', `Bearer ${wakifReg.body.data.token}`);
    expect(forbidden.status).toBe(403);
    expect(forbidden.body.error.code).toBe('FORBIDDEN_ROLE');

    const nazhirLogin = await request(app).post('/api/auth/login').send({
      email: 'nazhir@wakafin.id',
      password: 'Nazhir123!',
    });

    const allowed = await request(app)
      .get('/api/nazhir/ping')
      .set('Authorization', `Bearer ${nazhirLogin.body.data.token}`);
    expect(allowed.status).toBe(200);
    expect(allowed.body.data.role).toBe('NAZHIR');
  });
});
