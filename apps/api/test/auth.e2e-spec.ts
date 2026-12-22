import type { INestApplication } from '@nestjs/common';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PrismaService } from '../src/database/prisma.service.js';
import { api, createApp, makeAdmin, register, setCookies, uniqueEmail } from './harness.js';

let app: INestApplication;
const CLIENT = { 'X-Equora-Client': 'web' };
const cookieHeader = (c: string[]) => c.map((x) => x.split(';')[0]).join('; ');

beforeAll(async () => { app = await createApp(); });
afterAll(async () => { await app.close(); });

describe('health', () => {
  it('liveness and readiness (real DB ping)', async () => {
    expect((await api(app).get('/api/v1/health')).body).toMatchObject({ success: true, data: { status: 'ok' } });
    expect((await api(app).get('/api/v1/health/ready')).body.data).toMatchObject({ status: 'ok', database: 'up' });
  });
});

describe('registration & login', () => {
  it('registers, stores a hash (never the password) and sets an httpOnly refresh cookie', async () => {
    const { res, email } = await register(app);
    expect(res.status).toBe(201);
    expect(res.body.data.user).toMatchObject({ email, roles: ['INVESTOR'] });
    expect(res.body.data.accessToken).toBeTruthy();
    const cookie = (setCookies(res))[0] ?? '';
    expect(cookie).toMatch(/eq_rt=/); expect(cookie).toMatch(/HttpOnly/i); expect(cookie).toMatch(/Path=\/api\/v1\/auth/);
    const row = await app.get(PrismaService).user.findUniqueOrThrow({ where: { email } });
    expect(row.passwordHash).not.toContain('correct-horse'); expect(row.passwordHash.startsWith('scrypt$')).toBe(true);
  });
  it('rejects duplicate email, weak password, bad email and unknown fields', async () => {
    const { email } = await register(app);
    const dup = await api(app).post('/api/v1/auth/register').send({ email, password: 'correct-horse-battery', displayName: 'X Y', role: 'INVESTOR' });
    expect(dup.status).toBe(409); expect(dup.body.error.code).toBe('EMAIL_IN_USE');
    const weak = await api(app).post('/api/v1/auth/register').send({ email: uniqueEmail(), password: 'short', displayName: 'X Y', role: 'INVESTOR' });
    expect(weak.status).toBe(400); expect(weak.body.error.code).toBe('VALIDATION_FAILED');
    expect((await api(app).post('/api/v1/auth/register').send({ email: 'nope', password: 'correct-horse-battery', displayName: 'X Y', role: 'INVESTOR' })).status).toBe(400);
    expect((await api(app).post('/api/v1/auth/register').send({ email: uniqueEmail(), password: 'correct-horse-battery', displayName: 'X Y', role: 'INVESTOR', isAdmin: true })).status).toBe(400);
  });
  it('NEVER allows self-registration as ADMIN', async () => {
    const res = await api(app).post('/api/v1/auth/register').send({ email: uniqueEmail('evil'), password: 'correct-horse-battery', displayName: 'Evil', role: 'ADMIN' });
    expect(res.status).toBe(400);
  });
  it('login succeeds with right password, fails identically for wrong password / unknown email', async () => {
    const { email } = await register(app);
    expect((await api(app).post('/api/v1/auth/login').send({ email, password: 'correct-horse-battery' })).status).toBe(200);
    const wrong = await api(app).post('/api/v1/auth/login').send({ email, password: 'wrong-password-123' });
    const unknown = await api(app).post('/api/v1/auth/login').send({ email: uniqueEmail('ghost'), password: 'wrong-password-123' });
    expect(wrong.status).toBe(401); expect(unknown.status).toBe(401);
    expect({ code: wrong.body.error.code, message: wrong.body.error.message }).toEqual({ code: unknown.body.error.code, message: unknown.body.error.message });
  });
});

describe('authentication & authorization', () => {
  it('rejects missing, malformed and forged tokens on protected routes', async () => {
    expect((await api(app).get('/api/v1/auth/me')).status).toBe(401);
    expect((await api(app).get('/api/v1/auth/me').set('Authorization', 'Bearer garbage')).status).toBe(401);
    const forged = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url') + '.' + Buffer.from(JSON.stringify({ sub: 'x' })).toString('base64url') + '.';
    expect((await api(app).get('/api/v1/auth/me').set('Authorization', `Bearer ${forged}`)).status).toBe(401);
  });
  it('returns the current user for a valid token', async () => {
    const { token, email } = await register(app);
    const me = await api(app).get('/api/v1/auth/me').set('Authorization', `Bearer ${token}`);
    expect(me.status).toBe(200); expect(me.body.data.email).toBe(email);
  });
  it('enforces roles server-side: investor/issuer get 403, admin gets 200', async () => {
    const inv = await register(app, 'INVESTOR'); const iss = await register(app, 'ISSUER'); const adm = await register(app);
    await makeAdmin(app, adm.user.id);
    expect((await api(app).get('/api/v1/users').set('Authorization', `Bearer ${inv.token}`)).status).toBe(403);
    expect((await api(app).get('/api/v1/users').set('Authorization', `Bearer ${iss.token}`)).status).toBe(403);
    const ok = await api(app).get('/api/v1/users').set('Authorization', `Bearer ${adm.token}`);
    expect(ok.status).toBe(200); expect(ok.body.data.items.length).toBeGreaterThan(0);
    expect((await api(app).get('/api/v1/investors/eligibility').set('Authorization', `Bearer ${iss.token}`)).status).toBe(403);
    expect((await api(app).get('/api/v1/investors/eligibility').set('Authorization', `Bearer ${inv.token}`)).status).toBe(200);
  });
  it('admin role grants are audited and only admins can grant', async () => {
    const adm = await register(app); const target = await register(app);
    await makeAdmin(app, adm.user.id);
    expect((await api(app).post(`/api/v1/users/${target.user.id}/roles`).set('Authorization', `Bearer ${target.token}`).send({ role: 'ADMIN' })).status).toBe(403);
    const res = await api(app).post(`/api/v1/users/${target.user.id}/roles`).set('Authorization', `Bearer ${adm.token}`).send({ role: 'ISSUER' });
    expect(res.status).toBe(201);
    const log = await app.get(PrismaService).auditLog.findFirst({ where: { action: 'user.role_granted', entityId: target.user.id } });
    expect(log?.actorId).toBe(adm.user.id);
  });
  it('a suspended user is locked out immediately, even with a valid token', async () => {
    const { token, user } = await register(app);
    await app.get(PrismaService).user.update({ where: { id: user.id }, data: { status: 'SUSPENDED' } });
    expect((await api(app).get('/api/v1/auth/me').set('Authorization', `Bearer ${token}`)).status).toBe(401);
  });
});

describe('refresh tokens', () => {
  it('requires the CSRF client header', async () => {
    const { cookies } = await register(app);
    expect((await api(app).post('/api/v1/auth/refresh').set('Cookie', cookieHeader(cookies))).status).toBe(403);
  });
  it('rotates, and reuse of a rotated token revokes the whole family', async () => {
    const { cookies } = await register(app);
    const r1 = await api(app).post('/api/v1/auth/refresh').set(CLIENT).set('Cookie', cookieHeader(cookies));
    expect(r1.status).toBe(200); expect(r1.body.data.accessToken).toBeTruthy();
    const newCookies = setCookies(r1);
    // replay the OLD token -> theft signal
    const replay = await api(app).post('/api/v1/auth/refresh').set(CLIENT).set('Cookie', cookieHeader(cookies));
    expect(replay.status).toBe(401); expect(replay.body.error.code).toBe('REFRESH_REUSE');
    // the legitimately-rotated token is now dead too
    expect((await api(app).post('/api/v1/auth/refresh').set(CLIENT).set('Cookie', cookieHeader(newCookies))).status).toBe(401);
  });
  it('logout revokes the session', async () => {
    const { cookies } = await register(app);
    expect((await api(app).post('/api/v1/auth/logout').set(CLIENT).set('Cookie', cookieHeader(cookies))).status).toBe(204);
    expect((await api(app).post('/api/v1/auth/refresh').set(CLIENT).set('Cookie', cookieHeader(cookies))).status).toBe(401);
  });
  it('concurrent refreshes with one token: exactly one succeeds', async () => {
    const { cookies } = await register(app);
    const rs = await Promise.all(Array.from({ length: 5 }, () => api(app).post('/api/v1/auth/refresh').set(CLIENT).set('Cookie', cookieHeader(cookies))));
    expect(rs.filter((r) => r.status === 200)).toHaveLength(1);
  });
});

describe('error envelope', () => {
  it('uses the documented shape and a correlation id, without leaking internals', async () => {
    const res = await api(app).get('/api/v1/companies/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({ success: false, error: { code: 'COMPANY_NOT_FOUND', message: expect.any(String) } });
    expect(res.get('x-correlation-id')).toBeTruthy();
    expect((await api(app).get('/api/v1/nope')).body.success).toBe(false);
  });
});
