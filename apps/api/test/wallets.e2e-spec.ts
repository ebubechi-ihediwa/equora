import type { INestApplication } from '@nestjs/common';
import { Keypair } from '@stellar/stellar-sdk';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PrismaService } from '../src/database/prisma.service.js';
import { api, createApp, register, signLikeWallet } from './harness.js';

let app: INestApplication;
beforeAll(async () => { app = await createApp(); });
afterAll(async () => { await app.close(); });

const auth = (t: string) => ({ Authorization: `Bearer ${t}` });
async function challenge(token: string, kp: Keypair) {
  const res = await api(app).post('/api/v1/wallets/associate').set(auth(token)).send({ publicKey: kp.publicKey(), walletProvider: 'test' });
  return res;
}

describe('wallet ownership verification', () => {
  it('associating a wallet does NOT make it verified', async () => {
    const { token } = await register(app); const kp = Keypair.random();
    const res = await challenge(token, kp);
    expect(res.status).toBe(200);
    expect(res.body.data.wallet).toMatchObject({ publicKey: kp.publicKey(), isVerified: false, network: 'TESTNET' });
    expect(res.body.data.challenge.message).toContain(kp.publicKey());
  });
  it('verifies a correct SEP-53 signature, then the wallet is listed as verified', async () => {
    const { token } = await register(app); const kp = Keypair.random();
    const c = (await challenge(token, kp)).body.data.challenge;
    const v = await api(app).post('/api/v1/wallets/verify').set(auth(token)).send({ challengeId: c.id, signature: signLikeWallet(kp, c.message) });
    expect(v.status).toBe(200); expect(v.body.data.isVerified).toBe(true);
    const list = await api(app).get('/api/v1/wallets').set(auth(token));
    expect(list.body.data).toHaveLength(1); expect(list.body.data[0].isVerified).toBe(true);
  });
  it('rejects a signature from the wrong key and leaves the wallet unverified', async () => {
    const { token } = await register(app); const claimed = Keypair.random(); const attacker = Keypair.random();
    const c = (await challenge(token, claimed)).body.data.challenge;
    const v = await api(app).post('/api/v1/wallets/verify').set(auth(token)).send({ challengeId: c.id, signature: signLikeWallet(attacker, c.message) });
    expect(v.status).toBe(400); expect(v.body.error.code).toBe('INVALID_SIGNATURE');
    expect((await api(app).get('/api/v1/wallets').set(auth(token))).body.data[0].isVerified).toBe(false);
  });
  it('a challenge is single-use (replay rejected)', async () => {
    const { token } = await register(app); const kp = Keypair.random();
    const c = (await challenge(token, kp)).body.data.challenge; const sig = signLikeWallet(kp, c.message);
    expect((await api(app).post('/api/v1/wallets/verify').set(auth(token)).send({ challengeId: c.id, signature: sig })).status).toBe(200);
    const again = await api(app).post('/api/v1/wallets/verify').set(auth(token)).send({ challengeId: c.id, signature: sig });
    expect(again.status).toBe(400); expect(again.body.error.code).toBe('CHALLENGE_USED');
  });
  it('concurrent verifications of one challenge: exactly one wins', async () => {
    const { token } = await register(app); const kp = Keypair.random();
    const c = (await challenge(token, kp)).body.data.challenge; const sig = signLikeWallet(kp, c.message);
    const rs = await Promise.all(Array.from({ length: 4 }, () => api(app).post('/api/v1/wallets/verify').set(auth(token)).send({ challengeId: c.id, signature: sig })));
    expect(rs.filter((r) => r.status === 200)).toHaveLength(1);
  });
  it('rejects an expired challenge', async () => {
    const { token } = await register(app); const kp = Keypair.random();
    const c = (await challenge(token, kp)).body.data.challenge;
    await app.get(PrismaService).walletChallenge.update({ where: { id: c.id }, data: { expiresAt: new Date(Date.now() - 1000) } });
    const v = await api(app).post('/api/v1/wallets/verify').set(auth(token)).send({ challengeId: c.id, signature: signLikeWallet(kp, c.message) });
    expect(v.status).toBe(400); expect(v.body.error.code).toBe('CHALLENGE_EXPIRED');
  });
  it("another user cannot use someone else's challenge", async () => {
    const a = await register(app); const b = await register(app); const kp = Keypair.random();
    const c = (await challenge(a.token, kp)).body.data.challenge;
    const v = await api(app).post('/api/v1/wallets/verify').set(auth(b.token)).send({ challengeId: c.id, signature: signLikeWallet(kp, c.message) });
    expect(v.status).toBe(404);
  });
  it('a verified wallet cannot be claimed by a second account', async () => {
    const a = await register(app); const b = await register(app); const kp = Keypair.random();
    const c = (await challenge(a.token, kp)).body.data.challenge;
    await api(app).post('/api/v1/wallets/verify').set(auth(a.token)).send({ challengeId: c.id, signature: signLikeWallet(kp, c.message) });
    const res = await challenge(b.token, kp);
    expect(res.status).toBe(409); expect(res.body.error.code).toBe('WALLET_ALREADY_LINKED');
  });
  it('validates input, requires auth, and supports removal scoped to the owner', async () => {
    const a = await register(app); const b = await register(app); const kp = Keypair.random();
    expect((await api(app).post('/api/v1/wallets/associate').send({ publicKey: kp.publicKey() })).status).toBe(401);
    expect((await api(app).post('/api/v1/wallets/associate').set(auth(a.token)).send({ publicKey: 'GBAD' })).status).toBe(400);
    const id = (await challenge(a.token, kp)).body.data.wallet.id;
    expect((await api(app).delete(`/api/v1/wallets/${id}`).set(auth(b.token))).status).toBe(404);
    expect((await api(app).delete(`/api/v1/wallets/${id}`).set(auth(a.token))).status).toBe(204);
  });
});
