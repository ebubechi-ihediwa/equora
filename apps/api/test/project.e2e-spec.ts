import 'dotenv/config';
import type { INestApplication } from '@nestjs/common';
import { Keypair, TransactionBuilder, hash } from '@stellar/stellar-sdk';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PrismaService } from '../src/database/prisma.service.js';
import { StellarService } from '../src/stellar/stellar.service.js';
import { api, createApp, makeAdmin, register, signLikeWallet } from './harness.js';

/**
 * Supporter-token projects on REAL Stellar Testnet: a non-company project lists, deploys its own contracts, is paid at its own
 * wallet (not the platform's), and its tokens trade on the secondary market with dual-signed atomic settlement.
 * Skipped without a platform signer (CI without secrets).
 */
const chain = Boolean(process.env.PLATFORM_SIGNER_SECRET && process.env.PAYMENT_ASSET_ID && process.env.EXCHANGE_CONTRACT_ID);
const PASS = 'Test SDF Network ; September 2015';
const U = 10_000_000n;
const auth = (t: string) => ({ Authorization: `Bearer ${t}` });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const sign = (kp: Keypair, preimageXdr: string) => Buffer.from(kp.sign(Buffer.from(hash(Buffer.from(preimageXdr, 'base64'))))).toString('base64');

let app: INestApplication; let prisma: PrismaService;
beforeAll(async () => { app = await createApp(); prisma = app.get(PrismaService); });
afterAll(async () => { await app.close(); });

const fund = async (addr: string) => expect((await fetch(`https://friendbot.stellar.org/?addr=${addr}`)).ok).toBe(true);

async function investor(label: string) {
  const u = await register(app); const kp = Keypair.random(); await fund(kp.publicKey());
  const ch = (await api(app).post('/api/v1/wallets/associate').set(auth(u.token)).send({ publicKey: kp.publicKey(), walletProvider: label })).body.data.challenge;
  expect((await api(app).post('/api/v1/wallets/verify').set(auth(u.token)).send({ challengeId: ch.id, signature: signLikeWallet(kp, ch.message) })).status).toBe(200);
  await prisma.investorEligibility.create({ data: { userId: u.user.id, walletAddress: kp.publicKey(), eligibilityStatus: 'APPROVED' } });
  return { ...u, kp, w: kp.publicKey() };
}
const order = (t: string, offeringId: string, w: string, side: 'BUY' | 'SELL', quantity: string, limitPrice: string) =>
  api(app).post('/api/v1/orders').set(auth(t)).send({ offeringId, walletAddress: w, side, quantity, limitPrice, idempotencyKey: `o-${Math.random().toString(36).slice(2)}-${Date.now()}` });

describe('project listing rules that need no chain', () => {
  it('refuses an incomplete project, a bad payout address, and an equity offering with no percentage', async () => {
    const issuer = await register(app, 'ISSUER'); const adminU = await register(app); await makeAdmin(app, adminU.user.id);
    const at = (await api(app).post('/api/v1/auth/login').send({ email: adminU.email, password: 'correct-horse-battery' })).body.data.accessToken;
    const base = { name: `Rule Check ${Date.now()}`, description: 'A fictional project used by the automated project test.', sector: 'Open source', stage: 'Community project' };

    const bad = await api(app).post('/api/v1/issuer/companies').set(auth(issuer.token)).send({ ...base, assetClass: 'PROJECT', payoutAddress: 'GNOTAREALADDRESS' });
    expect(bad.status).toBe(400);
    const wrongSum = await api(app).post('/api/v1/issuer/companies').set(auth(issuer.token)).send({ ...base, assetClass: 'PROJECT', payoutAddress: 'GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN6' });
    expect(wrongSum.status).toBe(400); expect(wrongSum.body.error.code).toBe('INVALID_PAYOUT_ADDRESS');

    const draft = (await api(app).post('/api/v1/issuer/companies').set(auth(issuer.token)).send({ ...base, assetClass: 'PROJECT' })).body.data;
    const early = await api(app).post(`/api/v1/issuer/companies/${draft.id}/submit`).set(auth(issuer.token));
    expect(early.status).toBe(400); expect(early.body.error.code).toBe('PROJECT_INCOMPLETE');

    const equity = (await api(app).post('/api/v1/issuer/companies').set(auth(issuer.token)).send({ ...base, name: `Equity Check ${Date.now()}`, stage: 'Seed' })).body.data;
    await api(app).post(`/api/v1/issuer/companies/${equity.id}/submit`).set(auth(issuer.token));
    await api(app).post(`/api/v1/admin/companies/${equity.id}/review`).set(auth(at)).send({ decision: 'APPROVE' });
    const noPct = await api(app).post('/api/v1/issuer/offerings').set(auth(issuer.token)).send({ companyId: equity.id, name: 'Seed', ticker: 'EQCK', totalShares: '100', pricePerShare: '1', startDate: '2026-01-01', endDate: '2027-01-01' });
    expect(noPct.status).toBe(400); expect(noPct.body.error.code).toBe('EQUITY_REQUIRED');
  });
});

describe.skipIf(!chain)('a supporter-token project on Stellar Testnet', () => {
  it('lists → deploys → pays the project wallet → subscribers trade the tokens with dual-signed settlement', async () => {
    const stellar = app.get(StellarService);
    const issuer = await register(app, 'ISSUER'); const adminU = await register(app); await makeAdmin(app, adminU.user.id);
    const at = (await api(app).post('/api/v1/auth/login').send({ email: adminU.email, password: 'correct-horse-battery' })).body.data.accessToken;

    // The project's own wallet, not the platform's.
    const payout = Keypair.random(); await fund(payout.publicKey());
    const co = (await api(app).post('/api/v1/issuer/companies').set(auth(issuer.token)).send({
      name: `Stellar Toolkit ${Date.now()}`, description: 'A fictional open source project used by the automated project test.', sector: 'Open source', stage: 'Community project',
      assetClass: 'PROJECT', payoutAddress: payout.publicKey(),
      profile: { repoUrl: 'https://github.com/example/toolkit', license: 'MIT', tokenPromise: 'A supporter token shows you backed this project. It is not equity and gives no ownership or income.', founders: [{ name: 'Ada', role: 'Maintainer', bio: 'Builds it.' }] },
    })).body.data;
    expect(co.assetClass).toBe('PROJECT'); expect(co.payoutAddress).toBe(payout.publicKey());
    expect((await api(app).post(`/api/v1/issuer/companies/${co.id}/submit`).set(auth(issuer.token))).body.data.status).toBe('PENDING_REVIEW');
    expect((await api(app).post(`/api/v1/admin/companies/${co.id}/review`).set(auth(at)).send({ decision: 'APPROVE' })).body.data.status).toBe('APPROVED');
    // approved projects are locked, so the payout account cannot be swapped afterwards
    expect((await api(app).patch(`/api/v1/issuer/companies/${co.id}`).set(auth(issuer.token)).send({ payoutAddress: Keypair.random().publicKey() })).status).toBe(403);

    // A supporter offering carries no equity percentage.
    const ticker = 'P' + Array.from({ length: 4 }, () => String.fromCharCode(65 + Math.floor(Math.random() * 26))).join('');
    const of = await api(app).post('/api/v1/issuer/offerings').set(auth(issuer.token)).send({
      companyId: co.id, name: 'Supporter round', ticker, totalShares: '1000', pricePerShare: '2', minimumSubscription: '1', maximumSubscription: '100',
      startDate: new Date(Date.now() - 86_400_000).toISOString(), endDate: new Date(Date.now() + 86_400_000 * 30).toISOString(),
    });
    expect(of.status).toBe(201); expect(of.body.data.equityBps).toBe(0);
    const oid = of.body.data.id;
    await api(app).post(`/api/v1/issuer/offerings/${oid}/submit`).set(auth(issuer.token));
    await api(app).post(`/api/v1/admin/offerings/${oid}/review`).set(auth(at)).send({ decision: 'APPROVE' });

    // Approval deploys the token + offering contracts automatically and opens the offering.
    let off = await prisma.equityOffering.findUniqueOrThrow({ where: { id: oid } });
    for (let i = 0; i < 90 && off.status !== 'OPEN'; i++) { await sleep(3000); off = await prisma.equityOffering.findUniqueOrThrow({ where: { id: oid } }); }
    expect(off.status).toBe('OPEN'); expect(off.tokenContractId).toBeTruthy(); expect(off.offeringContractId).toBeTruthy();

    // On-chain, the offering pays the project's wallet and not the platform's.
    const cfg = await stellar.read<Record<string, unknown>>(off.offeringContractId!, 'config');
    expect(cfg.treasury).toBe(payout.publicKey()); expect(cfg.treasury).not.toBe(stellar.platformAddress);
    const paidBefore = await stellar.balanceOf(stellar.paymentAssetId!, payout.publicKey());

    // The public page tells supporters what they are buying.
    const pub = (await api(app).get(`/api/v1/companies/${co.slug}`)).body.data;
    expect(pub.assetClass).toBe('PROJECT'); expect(pub.profile.tokenPromise).toMatch(/not equity/);

    // Supporter A backs the project: 20 tokens x 2 DUSD.
    const A = await investor('supporter'); const B = await investor('buyer');
    expect((await api(app).post('/api/v1/demo/faucet').set(auth(A.token))).status).toBe(201);
    const prep = (await api(app).post(`/api/v1/offerings/${oid}/subscriptions`).set(auth(A.token)).send({ walletAddress: A.w, shares: '20', idempotencyKey: `sub-${Date.now()}` })).body.data;
    expect(prep.totalAmount).toBe(String(40n * U));
    const stx = TransactionBuilder.fromXDR(prep.transaction.xdr, PASS); stx.sign(A.kp);
    expect((await api(app).post(`/api/v1/transactions/${prep.transaction.id}/submit`).set(auth(A.token)).send({ signedXdr: stx.toXDR() })).status).toBe(201);
    let st = 'SUBMITTED';
    for (let i = 0; i < 40 && st === 'SUBMITTED'; i++) { await sleep(2000); st = (await api(app).get(`/api/v1/transactions/${prep.transaction.id}`).set(auth(A.token))).body.data.status; }
    expect(st).toBe('CONFIRMED');

    // The money reached the project's own wallet, to the stroop.
    expect(await stellar.balanceOf(stellar.paymentAssetId!, payout.publicKey())).toBe(paidBefore + 40n * U);

    // Supporters can trade: A sells 5 tokens to B at 3 DUSD, both sign, one atomic settlement.
    expect((await api(app).post('/api/v1/demo/faucet').set(auth(B.token))).status).toBe(201);
    expect((await order(A.token, oid, A.w, 'SELL', '5', '3')).status).toBe(201);
    const buy = await order(B.token, oid, B.w, 'BUY', '5', '3'); expect(buy.status).toBe(201);
    const trade = buy.body.data.trades[0] as { id: string; quantity: string; executionPrice: string };
    expect(trade.quantity).toBe('5'); expect(trade.executionPrice).toBe(String(3n * U));
    const pB = (await api(app).post(`/api/v1/trades/${trade.id}/settlement`).set(auth(B.token))).body.data;
    const pA = (await api(app).get(`/api/v1/trades/${trade.id}/settlement`).set(auth(A.token))).body.data;
    await api(app).post(`/api/v1/trades/${trade.id}/signature`).set(auth(B.token)).send({ signature: sign(B.kp, pB.signingRequest.preimageXdr) });
    await api(app).post(`/api/v1/trades/${trade.id}/signature`).set(auth(A.token)).send({ signature: sign(A.kp, pA.signingRequest.preimageXdr) });
    let ts = '';
    for (let i = 0; i < 40; i++) { await sleep(2000); ts = (await api(app).get('/api/v1/trades').set(auth(B.token))).body.data.find((t: { id: string }) => t.id === trade.id).status; if (ts === 'SETTLED' || ts === 'FAILED') break; }
    expect(ts).toBe('SETTLED');
    expect(await stellar.balanceOf(off.tokenContractId!, B.w)).toBe(5n);
    expect(await stellar.balanceOf(off.tokenContractId!, A.w)).toBe(15n);
    // Secondary trades pay the seller, not the project: the project's balance is unchanged since the subscription.
    expect(await stellar.balanceOf(stellar.paymentAssetId!, payout.publicKey())).toBe(paidBefore + 40n * U);
  }, 600_000);
});
