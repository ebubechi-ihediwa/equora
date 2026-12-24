import 'dotenv/config';
import type { INestApplication } from '@nestjs/common';
import { Keypair } from '@stellar/stellar-sdk';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { api, createApp, register, signLikeWallet } from './harness.js';
import { PrismaService } from '../src/database/prisma.service.js';
import { PriceReferenceService } from '../src/market/price-reference.service.js';

/**
 * Order price bands through the real HTTP stack. The band is checked after wallet, funding and eligibility, and before any
 * balance or reservation check, so an in-band order that then fails on funds or shares proves the band let it through.
 */
const chain = Boolean(process.env.PLATFORM_SIGNER_SECRET && process.env.PAYMENT_ASSET_ID && process.env.EXCHANGE_CONTRACT_ID);
const dep = JSON.parse(readFileSync(new URL('../../../contracts/deployments.testnet.json', import.meta.url), 'utf8'));
const U = 10_000_000n;
const auth = (t: string) => ({ Authorization: `Bearer ${t}` });

let app: INestApplication; let prisma: PrismaService;
beforeAll(async () => {
  app = await createApp(); prisma = app.get(PrismaService);
  // test/setup.ts turns bands off for the other suites, and config is read at module load, so switch them on here.
  vi.spyOn(app.get(PriceReferenceService), 'bandsEnabled', 'get').mockReturnValue(true);
});
afterAll(async () => { vi.restoreAllMocks(); await app.close(); });

type Offering = Awaited<ReturnType<typeof market>>;
async function market(price = 8n) {
  const owner = await register(app);
  const co = await prisma.company.create({ data: { name: `Band Co ${Date.now()}`, slug: `band-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, description: 'Fictional company for the price band test.', sector: 'Agriculture', stage: 'Seed', status: 'APPROVED', createdById: owner.user.id } });
  const ticker = 'B' + Array.from({ length: 4 }, () => String.fromCharCode(65 + Math.floor(Math.random() * 26))).join('');
  return prisma.equityOffering.create({
    data: { companyId: co.id, name: 'Band Common', ticker, totalShares: 150000n, availableShares: 150000n, pricePerShare: price * U, offeringTarget: 150000n * price * U, equityBps: 2000, minimumSubscription: 25n, maximumSubscription: 5000n, startDate: new Date(Date.now() - 864e5), endDate: new Date(Date.now() + 864e7), status: 'OPEN', tokenContractId: dep.offerings.VERT.token, offeringContractId: dep.offerings.VERT.offering },
  });
}

/** A verified, funded, eligible wallet that holds no DUSD and no shares. */
async function trader() {
  const u = await register(app); const kp = Keypair.random(); const w = kp.publicKey();
  expect((await fetch(`https://friendbot.stellar.org/?addr=${w}`)).ok).toBe(true);
  const ch = (await api(app).post('/api/v1/wallets/associate').set(auth(u.token)).send({ publicKey: w, walletProvider: 'band-test' })).body.data.challenge;
  expect((await api(app).post('/api/v1/wallets/verify').set(auth(u.token)).send({ challengeId: ch.id, signature: signLikeWallet(kp, ch.message) })).status).toBe(200);
  await prisma.investorEligibility.create({ data: { userId: u.user.id, walletAddress: w, eligibilityStatus: 'APPROVED' } });
  let n = 0;
  const place = (off: Offering, side: 'BUY' | 'SELL', limitPrice: string) =>
    api(app).post('/api/v1/orders').set(auth(u.token)).send({ offeringId: off.id, walletAddress: w, side, quantity: '5', limitPrice, idempotencyKey: `band-${Date.now()}-${n++}` });
  return { u, w, place };
}

/** Records a trade directly, so the test does not need two funded wallets and a real settlement. */
async function recordTrade(off: Offering, userId: string, price: bigint, status: 'SETTLED' | 'MATCHED', ageMs = 0) {
  const mk = (side: 'BUY' | 'SELL') => prisma.order.create({ data: { investorId: userId, walletAddress: 'GFAKE', offeringId: off.id, side, quantity: 5n, remainingQuantity: 0n, limitPrice: price * U, status: 'FILLED', idempotencyKey: `seed-${side}-${Math.random().toString(36).slice(2)}` } });
  const [buy, sell] = [await mk('BUY'), await mk('SELL')];
  return prisma.trade.create({ data: { offeringId: off.id, buyOrderId: buy.id, sellOrderId: sell.id, buyerWallet: 'GFAKE', sellerWallet: 'GFAKE', quantity: 5n, executionPrice: price * U, totalAmount: 5n * price * U, status, createdAt: new Date(Date.now() - ageMs) } });
}

const reference = async (off: Offering) => (await api(app).get(`/api/v1/markets/${off.id}/reference`)).body.data;
const DAY = 86_400_000;

describe.skipIf(!chain)('order price bands', () => {
  it('rejects limit prices outside the band and lets in-band prices through', async () => {
    const off = await market();

    // No trades yet, so the reference is the offering price with the opening band (50%): 4.00 to 12.00.
    expect(await reference(off)).toMatchObject({ source: 'OFFERING', reference: String(8n * U), low: String(4n * U), high: String(12n * U), enforced: true });

    const { place } = await trader();
    for (const [side, price] of [['SELL', '100'], ['SELL', '12.01'], ['BUY', '1'], ['BUY', '3.99']] as const) {
      const r = await place(off, side, price);
      expect(r.status, `${side} @ ${price}`).toBe(400);
      expect(r.body.error.code, `${side} @ ${price}`).toBe('PRICE_OUT_OF_BAND');
      expect(r.body.error.message).toContain('4.00 to 12.00');
    }

    // The wallet holds neither DUSD nor shares, so these fail later on funds/shares, which means the band accepted them.
    for (const [side, price, code] of [['BUY', '4', 'INSUFFICIENT_FUNDS'], ['BUY', '8', 'INSUFFICIENT_FUNDS'], ['SELL', '12', 'INSUFFICIENT_SHARES'], ['SELL', '8', 'INSUFFICIENT_SHARES']] as const) {
      const r = await place(off, side, price);
      expect(r.body.error?.code, `${side} @ ${price}`).not.toBe('PRICE_OUT_OF_BAND');
      expect(r.body.error?.code, `${side} @ ${price}`).toBe(code);
    }
  });

  it('anchors the band on the last settled trade, with a tighter 30% range', async () => {
    const off = await market(); // offered at 8, last trade at 10: band 7.00 to 13.00
    const { u, place } = await trader();
    await recordTrade(off, u.user.id, 10n, 'SETTLED');

    expect(await reference(off)).toMatchObject({ source: 'LAST_TRADE', bandBps: 3000, reference: String(10n * U), low: String(7n * U), high: String(13n * U), enforced: true });

    // 6.99 is inside the opening band (4 to 12) but outside the trade band, so it proves the band tightened.
    for (const [side, price] of [['BUY', '6.99'], ['SELL', '13.01']] as const) {
      const r = await place(off, side, price);
      expect(r.body.error?.code, `${side} @ ${price}`).toBe('PRICE_OUT_OF_BAND');
      expect(r.body.error.message).toContain('7.00 to 13.00');
      expect(r.body.error.message).toContain('last trade');
    }
    // 13 is above the opening band (12) but inside the trade band, so it proves the band moved with the market.
    for (const [side, price, code] of [['SELL', '13', 'INSUFFICIENT_SHARES'], ['BUY', '7', 'INSUFFICIENT_FUNDS']] as const) {
      const r = await place(off, side, price);
      expect(r.body.error?.code, `${side} @ ${price}`).toBe(code);
    }
  });

  it('uses the most recent settled trade and ignores unsettled or stale ones', async () => {
    const off = await market(); const { u } = await trader();
    await recordTrade(off, u.user.id, 10n, 'SETTLED', 2 * 3_600_000);
    await recordTrade(off, u.user.id, 20n, 'MATCHED'); // not settled yet
    await recordTrade(off, u.user.id, 30n, 'SETTLED', 8 * DAY); // older than 7 days
    expect(await reference(off)).toMatchObject({ source: 'LAST_TRADE', reference: String(10n * U) });
    await recordTrade(off, u.user.id, 9n, 'SETTLED', 60_000);
    expect(await reference(off)).toMatchObject({ source: 'LAST_TRADE', reference: String(9n * U), low: String(63n * U / 10n), high: String(117n * U / 10n) });

    const stale = await market(); await recordTrade(stale, u.user.id, 30n, 'SETTLED', 8 * DAY);
    expect(await reference(stale)).toMatchObject({ source: 'OFFERING', reference: String(8n * U) });
  });

  it('exposes no band for an unknown market', async () => {
    const r = await api(app).get('/api/v1/markets/00000000-0000-4000-8000-000000000000/reference');
    expect(r.status).toBe(404);
  });
});
