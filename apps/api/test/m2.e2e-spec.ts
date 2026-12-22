import 'dotenv/config';
import type { INestApplication } from '@nestjs/common';
import { Keypair, TransactionBuilder } from '@stellar/stellar-sdk';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { PrismaService } from '../src/database/prisma.service.js';
import { api, createApp, makeAdmin, register, signLikeWallet } from './harness.js';

/**
 * M2 end to end against REAL Stellar Testnet contracts (see contracts/deployments.testnet.json).
 * Skipped automatically when no platform signer is configured (e.g. CI without secrets).
 */
const chain = Boolean(process.env.PLATFORM_SIGNER_SECRET && process.env.PAYMENT_ASSET_ID);
const dep = JSON.parse(readFileSync(new URL('../../../contracts/deployments.testnet.json', import.meta.url), 'utf8'));
const PASS = 'Test SDF Network ; September 2015';
const auth = (t: string) => ({ Authorization: `Bearer ${t}` });

let app: INestApplication;
beforeAll(async () => { app = await createApp(); });
afterAll(async () => { await app.close(); });

describe('issuer → admin review workflow (no chain needed)', () => {
  it('issuer creates & submits a company; it is hidden until an admin approves; review is audited', async () => {
    const issuer = await register(app, 'ISSUER'); const admin = await register(app, 'INVESTOR'); await makeAdmin(app, admin.user.id);
    const name = `Quill Labs ${Date.now()}`;
    const c = await api(app).post('/api/v1/issuer/companies').set(auth(issuer.token)).send({ name, description: 'A fictional demo company for testing the review flow.', sector: 'Software', stage: 'Seed' });
    expect(c.status).toBe(201); expect(c.body.data.status).toBe('DRAFT');
    const slug = c.body.data.slug;
    expect((await api(app).get(`/api/v1/companies/${slug}`)).status).toBe(404);
    expect((await api(app).post(`/api/v1/issuer/companies/${c.body.data.id}/submit`).set(auth(issuer.token))).body.data.status).toBe('PENDING_REVIEW');
    // an investor/issuer cannot review; an unrelated issuer cannot see it
    expect((await api(app).post(`/api/v1/admin/companies/${c.body.data.id}/review`).set(auth(issuer.token)).send({ decision: 'APPROVE' })).status).toBe(403);
    const other = await register(app, 'ISSUER');
    expect((await api(app).post(`/api/v1/issuer/companies/${c.body.data.id}/submit`).set(auth(other.token))).status).toBe(404);
    const adminAuth = await api(app).post('/api/v1/auth/login').send({ email: admin.email, password: 'correct-horse-battery' });
    const at = adminAuth.body.data.accessToken;
    const rev = await api(app).post(`/api/v1/admin/companies/${c.body.data.id}/review`).set(auth(at)).send({ decision: 'APPROVE', note: 'ok' });
    expect(rev.body.data.status).toBe('APPROVED');
    expect((await api(app).get(`/api/v1/companies/${slug}`)).status).toBe(200);
    const audits = await app.get(PrismaService).auditLog.count({ where: { entityId: c.body.data.id, action: { in: ['company.approved', 'company.submit', 'company.create'] } } });
    expect(audits).toBe(3);
    // cannot create an offering for an unapproved company / invalid limits are rejected
    const bad = await api(app).post('/api/v1/issuer/offerings').set(auth(issuer.token)).send({ companyId: c.body.data.id, name: 'Xy Common', ticker: 'QLX', totalShares: '100', pricePerShare: '1.5', equityBps: 100, minimumSubscription: '50', maximumSubscription: '10', startDate: '2026-01-01', endDate: '2027-01-01' });
    expect(bad.status).toBe(400); expect(bad.body.error.code).toBe('INVALID_LIMITS');
  });

  it('investors cannot reach issuer/admin routes', async () => {
    const inv = await register(app, 'INVESTOR');
    expect((await api(app).post('/api/v1/issuer/companies').set(auth(inv.token)).send({})).status).toBe(403);
    expect((await api(app).get('/api/v1/admin/companies').set(auth(inv.token))).status).toBe(403);
  });
});

describe.skipIf(!chain)('primary issuance on Stellar Testnet', () => {
  it('offering → eligibility → faucet → subscribe → wallet signs → ledger confirms → portfolio', async () => {
    const prisma = app.get(PrismaService);
    const issuer = await register(app, 'ISSUER'); const adminU = await register(app); await makeAdmin(app, adminU.user.id);
    const at = (await api(app).post('/api/v1/auth/login').send({ email: adminU.email, password: 'correct-horse-battery' })).body.data.accessToken;

    const co = (await api(app).post('/api/v1/issuer/companies').set(auth(issuer.token)).send({ name: `Test Co ${Date.now()}`, description: 'Fictional company used by the automated M2 test.', sector: 'Software', stage: 'Seed' })).body.data;
    await api(app).post(`/api/v1/issuer/companies/${co.id}/submit`).set(auth(issuer.token));
    await api(app).post(`/api/v1/admin/companies/${co.id}/review`).set(auth(at)).send({ decision: 'APPROVE' });
    const ticker = 'T' + Array.from({ length: 4 }, () => String.fromCharCode(65 + Math.floor(Math.random() * 26))).join('');
    const of = await api(app).post('/api/v1/issuer/offerings').set(auth(issuer.token)).send({
      companyId: co.id, name: 'Test Common', ticker, totalShares: '200000', pricePerShare: '15', equityBps: 100, minimumSubscription: '20', maximumSubscription: '10000',
      startDate: new Date(Date.now() - 86_400_000).toISOString(), endDate: new Date(Date.now() + 86_400_000 * 30).toISOString(),
    });
    expect(of.status).toBe(201);
    const oid = of.body.data.id;
    await api(app).post(`/api/v1/issuer/offerings/${oid}/submit`).set(auth(issuer.token));
    await api(app).post(`/api/v1/admin/offerings/${oid}/review`).set(auth(at)).send({ decision: 'APPROVE' });
    // activation must be refused when the contracts do not match the reviewed terms (Astra's price/total differ)
    const mismatch = await api(app).post(`/api/v1/admin/offerings/${oid}/activate`).set(auth(at)).send({ tokenContractId: dep.offerings.ASTRA.token, offeringContractId: dep.offerings.ASTRA.offering });
    expect(mismatch.status).toBe(400); expect(mismatch.body.error.code).toBe('CONTRACT_MISMATCH');
    const act = await api(app).post(`/api/v1/admin/offerings/${oid}/activate`).set(auth(at)).send({ tokenContractId: dep.offerings.VERT.token, offeringContractId: dep.offerings.VERT.offering });
    expect(act.status).toBe(201); expect(act.body.data.status).toBe('OPEN');
    expect((await api(app).get('/api/v1/offerings')).body.data.items.some((i: { id: string }) => i.id === oid)).toBe(true);

    // investor with a real, funded Testnet account
    const inv = await register(app); const kp = Keypair.random();
    const fb = await fetch(`https://friendbot.stellar.org/?addr=${kp.publicKey()}`); expect(fb.ok).toBe(true);
    const ch = (await api(app).post('/api/v1/wallets/associate').set(auth(inv.token)).send({ publicKey: kp.publicKey(), walletProvider: 'test' })).body.data.challenge;
    expect((await api(app).post('/api/v1/wallets/verify').set(auth(inv.token)).send({ challengeId: ch.id, signature: signLikeWallet(kp, ch.message) })).status).toBe(200);
    const req = await api(app).post('/api/v1/investors/eligibility').set(auth(inv.token)).send({ walletAddress: kp.publicKey() });
    expect(req.body.data.eligibilityStatus).toBe('PENDING');

    const key = `k-${Date.now()}`;
    const body = { walletAddress: kp.publicKey(), shares: '20', idempotencyKey: key };
    const early = await api(app).post(`/api/v1/offerings/${oid}/subscriptions`).set(auth(inv.token)).send(body);
    expect(early.status).toBe(403); expect(early.body.error.code).toBe('NOT_ELIGIBLE');

    const eligId = req.body.data.id;
    const rv = await api(app).post(`/api/v1/admin/eligibility/${eligId}/review`).set(auth(at)).send({ decision: 'APPROVE' });
    expect(rv.body.data.eligibilityStatus).toBe('APPROVED');

    const poor = await api(app).post(`/api/v1/offerings/${oid}/subscriptions`).set(auth(inv.token)).send(body);
    expect(poor.status).toBe(400); expect(poor.body.error.code).toBe('INSUFFICIENT_FUNDS');
    const below = await api(app).post(`/api/v1/offerings/${oid}/subscriptions`).set(auth(inv.token)).send({ ...body, shares: '5', idempotencyKey: `${key}-b` });
    expect(below.body.error.code).toBe('BELOW_MINIMUM');

    const fa = await api(app).post('/api/v1/demo/faucet').set(auth(inv.token));
    expect(fa.status).toBe(201); expect(fa.body.data.disclosure).toMatch(/DUSD/);
    expect((await api(app).post('/api/v1/demo/faucet').set(auth(inv.token))).body.error.code).toBe('FAUCET_COOLDOWN');

    const sub = await api(app).post(`/api/v1/offerings/${oid}/subscriptions`).set(auth(inv.token)).send(body);
    expect(sub.status).toBe(201);
    expect(sub.body.data.transaction.status).toBe('AWAITING_SIGNATURE');
    expect(sub.body.data.totalAmount).toBe('3000000000'); // 20 × 15 DUSD × 1e7, exact
    const again = await api(app).post(`/api/v1/offerings/${oid}/subscriptions`).set(auth(inv.token)).send(body);
    expect(again.body.data.subscriptionId).toBe(sub.body.data.subscriptionId); // idempotent

    // wrong signer cannot get a foreign transaction accepted; unsigned payload is rejected
    const txId = sub.body.data.transaction.id;
    const unsigned = await api(app).post(`/api/v1/transactions/${txId}/submit`).set(auth(inv.token)).send({ signedXdr: sub.body.data.transaction.xdr });
    expect(unsigned.status).toBe(400); expect(unsigned.body.error.code).toBe('UNSIGNED');
    const other = await register(app);
    expect((await api(app).post(`/api/v1/transactions/${txId}/submit`).set(auth(other.token)).send({ signedXdr: sub.body.data.transaction.xdr })).status).toBe(404);

    const tx = TransactionBuilder.fromXDR(sub.body.data.transaction.xdr, PASS); tx.sign(kp);
    const sent = await api(app).post(`/api/v1/transactions/${txId}/submit`).set(auth(inv.token)).send({ signedXdr: tx.toXDR() });
    expect(sent.status).toBe(201); expect(sent.body.data.status).toBe('SUBMITTED');

    let status = 'SUBMITTED';
    for (let i = 0; i < 40 && status === 'SUBMITTED'; i++) {
      await new Promise((r) => setTimeout(r, 2000));
      status = (await api(app).get(`/api/v1/transactions/${txId}`).set(auth(inv.token))).body.data.status;
    }
    expect(status).toBe('CONFIRMED');
    const final = (await api(app).get(`/api/v1/transactions/${txId}`).set(auth(inv.token))).body.data;
    expect(final.ledger).toBeGreaterThan(0); expect(final.explorerUrl).toContain(final.transactionHash);
    expect((await prisma.subscription.findFirst({ where: { transactionId: txId } }))!.status).toBe('CONFIRMED');

    const pf = (await api(app).get('/api/v1/portfolio').set(auth(inv.token))).body.data;
    expect(pf.source).toBe('chain');
    const h = pf.holdings.find((x: { tokenContractId: string }) => x.tokenContractId === dep.offerings.VERT.token);
    expect(h.balance).toBe('20');
    expect(h.referenceValue).toBe('3000000000');
  }, 240_000);
});
