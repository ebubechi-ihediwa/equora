import 'dotenv/config';
import type { INestApplication } from '@nestjs/common';
import { Keypair, TransactionBuilder, hash } from '@stellar/stellar-sdk';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { api, createApp, register, signLikeWallet } from './harness.js';
import { PrismaService } from '../src/database/prisma.service.js';

/** M3 end to end on REAL Stellar Testnet: orders, price-time matching, reservations, dual-signed atomic settlement. */
const chain = Boolean(process.env.PLATFORM_SIGNER_SECRET && process.env.PAYMENT_ASSET_ID && process.env.EXCHANGE_CONTRACT_ID);
const dep = JSON.parse(readFileSync(new URL('../../../contracts/deployments.testnet.json', import.meta.url), 'utf8'));
const PASS = 'Test SDF Network ; September 2015';
const U = 10_000_000n;
const auth = (t: string) => ({ Authorization: `Bearer ${t}` });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

let app: INestApplication; let prisma: PrismaService;
beforeAll(async () => { app = await createApp(); prisma = app.get(PrismaService); });
afterAll(async () => { await app.close(); });

async function investor(label: string) {
  const u = await register(app); const kp = Keypair.random();
  expect((await fetch(`https://friendbot.stellar.org/?addr=${kp.publicKey()}`)).ok).toBe(true);
  const ch = (await api(app).post('/api/v1/wallets/associate').set(auth(u.token)).send({ publicKey: kp.publicKey(), walletProvider: label })).body.data.challenge;
  expect((await api(app).post('/api/v1/wallets/verify').set(auth(u.token)).send({ challengeId: ch.id, signature: signLikeWallet(kp, ch.message) })).status).toBe(200);
  await prisma.investorEligibility.create({ data: { userId: u.user.id, walletAddress: kp.publicKey(), eligibilityStatus: 'APPROVED' } });
  return { ...u, kp, w: kp.publicKey() };
}
const order = (t: string, offeringId: string, w: string, side: 'BUY' | 'SELL', quantity: string, limitPrice: string, key?: string) =>
  api(app).post('/api/v1/orders').set(auth(t)).send({ offeringId, walletAddress: w, side, quantity, limitPrice, idempotencyKey: key ?? `o-${Math.random().toString(36).slice(2)}-${Date.now()}` });
const sign = (kp: Keypair, preimageXdr: string) => Buffer.from(kp.sign(Buffer.from(hash(Buffer.from(preimageXdr, 'base64'))))).toString('base64');

describe('order book rules that need no chain', () => {
  it('rejects malformed orders and orders on unknown markets', async () => {
    const u = await register(app);
    const r = await api(app).post('/api/v1/orders').set(auth(u.token)).send({ offeringId: '00000000-0000-4000-8000-000000000000', side: 'BUY', quantity: '0', limitPrice: '0', walletAddress: 'x', idempotencyKey: 'short' });
    expect(r.status).toBe(400); expect(r.body.error.code).toBe('VALIDATION_FAILED');
  });
  it('market data is empty and honest when nothing has traded', async () => {
    const m = await api(app).get('/api/v1/markets'); expect(m.status).toBe(200);
    for (const x of m.body.data) { expect(x.lastTradePrice === null || typeof x.lastTradePrice === 'string').toBe(true); if (x.trades24h === 0) expect(x.indicativePriceSource).toBe('OFFERING_PRICE'); }
  });
});

describe.skipIf(!chain)('secondary market on Stellar Testnet', () => {
  it('orders → price-time matching → reservations → dual-signed settlement → ledger confirms', async () => {
    const co = await prisma.company.create({ data: { name: `Mkt Co ${Date.now()}`, slug: `mkt-${Date.now()}`, description: 'Fictional company for the M3 automated test.', sector: 'Software', stage: 'Seed', status: 'APPROVED', createdById: (await register(app)).user.id } });
    const ticker = 'M' + Array.from({ length: 4 }, () => String.fromCharCode(65 + Math.floor(Math.random() * 26))).join('');
    const off = await prisma.equityOffering.create({
      data: { companyId: co.id, name: 'Mkt Common', ticker, totalShares: 200000n, availableShares: 200000n, pricePerShare: 15n * U, offeringTarget: 200000n * 15n * U, equityBps: 100, minimumSubscription: 20n, maximumSubscription: 10000n, startDate: new Date(Date.now() - 864e5), endDate: new Date(Date.now() + 864e7), status: 'OPEN', tokenContractId: dep.offerings.VERT.token, offeringContractId: dep.offerings.VERT.offering },
    });
    const A = await investor('seller'); const B = await investor('buyer');

    // A obtains 20 real shares through the primary offering (M2 path).
    expect((await api(app).post('/api/v1/demo/faucet').set(auth(A.token))).status).toBe(201);
    const prep = (await api(app).post(`/api/v1/offerings/${off.id}/subscriptions`).set(auth(A.token)).send({ walletAddress: A.w, shares: '20', idempotencyKey: `sub-${Date.now()}` })).body.data;
    const stx = TransactionBuilder.fromXDR(prep.transaction.xdr, PASS); stx.sign(A.kp);
    expect((await api(app).post(`/api/v1/transactions/${prep.transaction.id}/submit`).set(auth(A.token)).send({ signedXdr: stx.toXDR() })).status).toBe(201);
    for (let i = 0; i < 40; i++) { await sleep(2000); if ((await api(app).get(`/api/v1/transactions/${prep.transaction.id}`).set(auth(A.token))).body.data.status === 'CONFIRMED') break; }
    expect((await api(app).get(`/api/v1/transactions/${prep.transaction.id}`).set(auth(A.token))).body.data.status).toBe('CONFIRMED');
    expect((await api(app).post('/api/v1/demo/faucet').set(auth(B.token))).status).toBe(201);

    // ── validation & reservations ──
    const poor = await order(B.token, off.id, B.w, 'BUY', '9999999', '100'); expect(poor.body.error.code).toBe('INSUFFICIENT_FUNDS');
    const nosh = await order(A.token, off.id, A.w, 'SELL', '21', '20'); expect(nosh.body.error.code).toBe('INSUFFICIENT_SHARES');
    const s22 = await order(A.token, off.id, A.w, 'SELL', '5', '22'); expect(s22.status).toBe(201);
    const s20a = await order(A.token, off.id, A.w, 'SELL', '5', '20'); await sleep(20);
    const s20b = await order(A.token, off.id, A.w, 'SELL', '5', '20');
    expect(s22.body.data.order.status).toBe('OPEN');
    const over = await order(A.token, off.id, A.w, 'SELL', '6', '20'); // 15 reserved of 20 → only 5 free
    expect(over.body.error.code).toBe('INSUFFICIENT_SHARES');
    const dupKey = 'dup-key-12345'; const d1 = await order(A.token, off.id, A.w, 'SELL', '1', '30', dupKey); const d2 = await order(A.token, off.id, A.w, 'SELL', '1', '30', dupKey);
    expect(d2.body.data.order.id).toBe(d1.body.data.order.id);
    // self-trade protection: A's own crossing buy must not match A's sells
    const self = await order(A.token, off.id, A.w, 'BUY', '1', '100'); expect(self.body.data.trades).toHaveLength(0);
    await api(app).post(`/api/v1/orders/${self.body.data.order.id}/cancel`).set(auth(A.token));

    // ── price-time priority + partial fill ──
    const buy = await order(B.token, off.id, B.w, 'BUY', '8', '22'); expect(buy.status).toBe(201);
    const ts = buy.body.data.trades as { quantity: string; executionPrice: string; sellOrderId: string; status: string }[];
    expect(ts.map((t) => [t.quantity, t.executionPrice])).toEqual([['5', String(20n * U)], ['3', String(20n * U)]]);
    expect(ts[0]!.sellOrderId).toBe(s20a.body.data.order.id);            // earlier order first at equal price
    expect(ts[1]!.sellOrderId).toBe(s20b.body.data.order.id);            // then the later one, partially
    expect(ts.every((t) => t.status === 'MATCHED')).toBe(true);           // a match is NOT a trade
    const mine = (await api(app).get('/api/v1/orders').set(auth(A.token))).body.data as { id: string; status: string; remainingQuantity: string }[];
    expect(mine.find((o) => o.id === s20a.body.data.order.id)!.status).toBe('SETTLEMENT_PENDING');
    expect(mine.find((o) => o.id === s20b.body.data.order.id)).toMatchObject({ status: 'PARTIALLY_FILLED', remainingQuantity: '2' });
    expect(mine.find((o) => o.id === s22.body.data.order.id)!.status).toBe('OPEN');

    // matched ≠ settled: public tape and indicative price must not show it
    const tape = (await api(app).get(`/api/v1/markets/${off.id}/trades`)).body.data;
    expect(tape.settled).toHaveLength(0); expect(tape.awaitingSettlement).toBe(2);
    const mk = (await api(app).get('/api/v1/markets')).body.data.find((m: { offeringId: string }) => m.offeringId === off.id);
    expect(mk.lastTradePrice).toBeNull(); expect(mk.indicativePriceSource).toBe('OFFERING_PRICE');
    // committed quantity cannot be cancelled; the open remainder can
    expect((await api(app).post(`/api/v1/orders/${s20a.body.data.order.id}/cancel`).set(auth(A.token))).body.error.code).toBe('NOT_CANCELLABLE');
    const book = (await api(app).get(`/api/v1/markets/${off.id}/book`)).body.data;
    expect(book.asks[0]).toMatchObject({ price: String(20n * U), quantity: '2' });

    // ── concurrency: 4 parallel buys of 5 vs 7 shares of supply (2@20 + 5@22 + 1@30 more) ──
    const supply = 2n + 5n + 1n;
    const rs = await Promise.all(Array.from({ length: 4 }, () => order(B.token, off.id, B.w, 'BUY', '5', '30')));
    expect(rs.every((r) => r.status === 201 || r.status === 400)).toBe(true);
    const all = await prisma.trade.findMany({ where: { offeringId: off.id, status: { not: 'FAILED' } } });
    const bySell = new Map<string, bigint>();
    for (const t of all) bySell.set(t.sellOrderId, (bySell.get(t.sellOrderId) ?? 0n) + t.quantity);
    for (const o of await prisma.order.findMany({ where: { offeringId: off.id, side: 'SELL' } })) expect((bySell.get(o.id) ?? 0n) <= o.quantity).toBe(true); // never over-filled
    const total = all.reduce((a, t) => a + t.quantity, 0n);
    expect(total).toBe(8n + supply); // 8 earlier + all remaining supply, exactly once

    // ── dual-signed settlement of the first trade ──
    const first = await prisma.trade.findFirstOrThrow({ where: { sellOrderId: s20a.body.data.order.id } });
    const rB = await api(app).post(`/api/v1/trades/${first.id}/settlement`).set(auth(B.token)); const pB = rB.body.data;
    expect(pB.status).toBe('SETTLEMENT_PENDING'); expect(pB.signingRequest.preimageXdr).toBeTruthy();
    const pA = (await api(app).get(`/api/v1/trades/${first.id}/settlement`).set(auth(A.token))).body.data;
    expect(pA.role).toBe('SELLER'); expect(pA.signingRequest.address).toBe(A.w);
    // a signature from the wrong key is refused; nobody else can see the trade
    expect((await api(app).post(`/api/v1/trades/${first.id}/signature`).set(auth(B.token)).send({ signature: sign(A.kp, pB.signingRequest.preimageXdr) })).body.error.code).toBe('INVALID_SIGNATURE');
    const stranger = await register(app);
    expect((await api(app).get(`/api/v1/trades/${first.id}/settlement`).set(auth(stranger.token))).status).toBe(404);
    const one = (await api(app).post(`/api/v1/trades/${first.id}/signature`).set(auth(B.token)).send({ signature: sign(B.kp, pB.signingRequest.preimageXdr) })).body.data;
    expect(one.signed).toEqual({ buyer: true, seller: false });
    expect(one.status).toBe('SETTLEMENT_PENDING'); // one signature is not enough
    const fin = (await api(app).post(`/api/v1/trades/${first.id}/signature`).set(auth(A.token)).send({ signature: sign(A.kp, pA.signingRequest.preimageXdr) })).body.data;
    expect(fin.signed).toEqual({ buyer: true, seller: true });
    let st = ''; for (let i = 0; i < 40; i++) { await sleep(2000); st = (await api(app).get(`/api/v1/trades`).set(auth(B.token))).body.data.find((t: { id: string }) => t.id === first.id).status; if (st === 'SETTLED' || st === 'FAILED') break; }
    expect(st).toBe('SETTLED');
    expect((await api(app).post(`/api/v1/trades/${first.id}/settlement`).set(auth(B.token))).status).toBe(409); // cannot settle twice
    // chain is the truth for ownership
    const pf = (await api(app).get('/api/v1/portfolio').set(auth(B.token))).body.data.holdings.find((h: { tokenContractId: string }) => h.tokenContractId === dep.offerings.VERT.token);
    expect(pf.balance).toBe('5');
    expect((await api(app).get('/api/v1/portfolio').set(auth(A.token))).body.data.holdings.find((h: { tokenContractId: string }) => h.tokenContractId === dep.offerings.VERT.token).balance).toBe('15');
    const tape2 = (await api(app).get(`/api/v1/markets/${off.id}/trades`)).body.data;
    expect(tape2.settled).toHaveLength(1); expect(tape2.settled[0].transactionHash).toMatch(/^[0-9a-f]{64}$/);
    const mk2 = (await api(app).get('/api/v1/markets')).body.data.find((m: { offeringId: string }) => m.offeringId === off.id);
    expect(mk2.lastTradePrice).toBe(String(20n * U)); expect(mk2.indicativePriceSource).toBe('LAST_SETTLED_TRADE');

    // ── failed settlement hands quantity back to live orders ──
    const second = await prisma.trade.findFirstOrThrow({ where: { sellOrderId: s20b.body.data.order.id, status: 'MATCHED' } });
    const before = await prisma.order.findUniqueOrThrow({ where: { id: second.sellOrderId } });
    const { rollbackTrade } = await import('../src/exchange/trade-lifecycle.js');
    await prisma.$transaction((db) => rollbackTrade(db, second.id, 'test failure'));
    const after = await prisma.order.findUniqueOrThrow({ where: { id: second.sellOrderId } });
    expect(after.remainingQuantity).toBe(before.remainingQuantity + second.quantity);
    expect((await prisma.trade.findUniqueOrThrow({ where: { id: second.id } })).status).toBe('FAILED');
  }, 420_000);
});
