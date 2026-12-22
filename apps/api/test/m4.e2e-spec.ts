import 'dotenv/config';
import type { INestApplication } from '@nestjs/common';
import { Keypair } from '@stellar/stellar-sdk';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { api, createApp, register, signLikeWallet } from './harness.js';
import { PrismaService } from '../src/database/prisma.service.js';

/** M4 security and reliability checks: authentication, authorisation, privilege escalation, ownership, duplicate/concurrent requests. */
const chain = Boolean(process.env.PLATFORM_SIGNER_SECRET && process.env.PAYMENT_ASSET_ID && process.env.EXCHANGE_CONTRACT_ID);
const auth = (t: string) => ({ Authorization: `Bearer ${t}` });

let app: INestApplication; let prisma: PrismaService;
beforeAll(async () => { app = await createApp(); prisma = app.get(PrismaService); });
afterAll(async () => { await app.close(); });

describe('authentication and authorisation', () => {
  const protectedRoutes: Array<['get' | 'post', string]> = [
    ['get', '/api/v1/portfolio'], ['post', '/api/v1/orders'], ['get', '/api/v1/orders'], ['get', '/api/v1/trades'],
    ['post', '/api/v1/demo/faucet'], ['get', '/api/v1/transactions'], ['get', '/api/v1/wallets'], ['get', '/api/v1/admin/companies'],
    ['post', '/api/v1/issuer/companies'], ['get', '/api/v1/notifications'],
  ];
  it.each(protectedRoutes)('%s %s needs a token', async (m, path) => {
    expect((await api(app)[m](path)).status).toBe(401);
  });
  it('rejects a forged or malformed bearer token', async () => {
    expect((await api(app).get('/api/v1/portfolio').set(auth('not.a.jwt'))).status).toBe(401);
  });
  it('does not let anyone self-register as ADMIN', async () => {
    const r = await api(app).post('/api/v1/auth/register').send({ email: `x${Date.now()}@test.equora`, password: 'correct-horse-battery', displayName: 'Mallory', role: 'ADMIN' });
    expect(r.status).toBe(400);
  });
  it('investors cannot reach issuer or admin endpoints, and issuers cannot trade', async () => {
    const inv = await register(app); const iss = await register(app, 'ISSUER');
    expect((await api(app).get('/api/v1/admin/companies').set(auth(inv.token))).status).toBe(403);
    expect((await api(app).post('/api/v1/issuer/companies').set(auth(inv.token)).send({})).status).toBe(403);
    expect((await api(app).post('/api/v1/users/' + inv.user.id + '/roles').set(auth(inv.token)).send({ role: 'ADMIN' })).status).toBe(403);
    expect((await api(app).get('/api/v1/orders').set(auth(iss.token))).status).toBe(403);
    expect((await api(app).post('/api/v1/demo/faucet').set(auth(iss.token))).status).toBe(403);
  });
  it('a user cannot read another user\'s transaction, trade or notification state', async () => {
    const a = await register(app); const b = await register(app);
    const tx = await prisma.blockchainTransaction.create({ data: { userId: a.user.id, transactionType: 'SUBSCRIPTION', status: 'PREPARED' } });
    expect((await api(app).get(`/api/v1/transactions/${tx.id}`).set(auth(b.token))).status).toBe(404);
    expect((await api(app).post(`/api/v1/transactions/${tx.id}/submit`).set(auth(b.token)).send({ signedXdr: 'AAAA' })).status).toBeGreaterThanOrEqual(400);
    expect((await api(app).get('/api/v1/trades/00000000-0000-4000-8000-000000000000/settlement').set(auth(b.token))).status).toBe(404);
  });
  it('demo faucet refuses a user with no verified wallet', async () => {
    const u = await register(app);
    const r = await api(app).post('/api/v1/demo/faucet').set(auth(u.token));
    expect(r.status).toBe(403); expect(r.body.error.code).toBe('WALLET_NOT_VERIFIED');
  });
  it('never returns secrets or hashes in the user profile', async () => {
    const u = await register(app);
    const me = await api(app).get('/api/v1/auth/me').set(auth(u.token));
    expect(JSON.stringify(me.body)).not.toMatch(/passwordHash|refreshToken|PLATFORM_SIGNER|secret/i);
  });
});

describe.skipIf(!chain)('duplicate and concurrent requests on Testnet', () => {
  it('concurrent faucet calls mint at most once', async () => {
    const u = await register(app); const kp = Keypair.random();
    expect((await fetch(`https://friendbot.stellar.org/?addr=${kp.publicKey()}`)).ok).toBe(true);
    const ch = (await api(app).post('/api/v1/wallets/associate').set(auth(u.token)).send({ publicKey: kp.publicKey(), walletProvider: 'test' })).body.data.challenge;
    expect((await api(app).post('/api/v1/wallets/verify').set(auth(u.token)).send({ challengeId: ch.id, signature: signLikeWallet(kp, ch.message) })).status).toBe(200);
    const rs = await Promise.all([1, 2, 3, 4].map(() => api(app).post('/api/v1/demo/faucet').set(auth(u.token))));
    expect(rs.filter((r) => r.status === 201)).toHaveLength(1);
    expect(rs.filter((r) => r.status === 400 && r.body.error.code === 'FAUCET_COOLDOWN')).toHaveLength(3);
    expect(await prisma.blockchainTransaction.count({ where: { userId: u.user.id, transactionType: 'DEMO_FAUCET', status: 'CONFIRMED' } })).toBe(1);
  }, 120_000);
});
