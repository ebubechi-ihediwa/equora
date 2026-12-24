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

describe.skipIf(!chain)('order price bands', () => {
  it('rejects limit prices outside the band and lets in-band prices through', async () => {
    const owner = await register(app);
    const co = await prisma.company.create({ data: { name: `Band Co ${Date.now()}`, slug: `band-${Date.now()}`, description: 'Fictional company for the price band test.', sector: 'Agriculture', stage: 'Seed', status: 'APPROVED', createdById: owner.user.id } });
    const ticker = 'B' + Array.from({ length: 4 }, () => String.fromCharCode(65 + Math.floor(Math.random() * 26))).join('');
    const off = await prisma.equityOffering.create({
      data: { companyId: co.id, name: 'Band Common', ticker, totalShares: 150000n, availableShares: 150000n, pricePerShare: 8n * U, offeringTarget: 150000n * 8n * U, equityBps: 2000, minimumSubscription: 25n, maximumSubscription: 5000n, startDate: new Date(Date.now() - 864e5), endDate: new Date(Date.now() + 864e7), status: 'OPEN', tokenContractId: dep.offerings.VERT.token, offeringContractId: dep.offerings.VERT.offering },
    });

    // No trades yet, so the reference is the offering price with the opening band (50%): 4.00 to 12.00.
    const ref = await api(app).get(`/api/v1/markets/${off.id}/reference`);
    expect(ref.status).toBe(200);
    expect(ref.body.data).toMatchObject({ source: 'OFFERING', reference: String(8n * U), low: String(4n * U), high: String(12n * U), enforced: true });

    const u = await register(app); const kp = Keypair.random(); const w = kp.publicKey();
    expect((await fetch(`https://friendbot.stellar.org/?addr=${w}`)).ok).toBe(true);
    const ch = (await api(app).post('/api/v1/wallets/associate').set(auth(u.token)).send({ publicKey: w, walletProvider: 'band-test' })).body.data.challenge;
    expect((await api(app).post('/api/v1/wallets/verify').set(auth(u.token)).send({ challengeId: ch.id, signature: signLikeWallet(kp, ch.message) })).status).toBe(200);
    await prisma.investorEligibility.create({ data: { userId: u.user.id, walletAddress: w, eligibilityStatus: 'APPROVED' } });

    let n = 0;
    const place = (side: 'BUY' | 'SELL', limitPrice: string) =>
      api(app).post('/api/v1/orders').set(auth(u.token)).send({ offeringId: off.id, walletAddress: w, side, quantity: '5', limitPrice, idempotencyKey: `band-${Date.now()}-${n++}` });

    for (const [side, price] of [['SELL', '100'], ['SELL', '12.01'], ['BUY', '1'], ['BUY', '3.99']] as const) {
      const r = await place(side, price);
      expect(r.status, `${side} @ ${price}`).toBe(400);
      expect(r.body.error.code, `${side} @ ${price}`).toBe('PRICE_OUT_OF_BAND');
      expect(r.body.error.message).toContain('4.00 to 12.00');
    }

    // The wallet holds neither DUSD nor shares, so these fail later on funds/shares, which means the band accepted them.
    for (const [side, price, code] of [['BUY', '4', 'INSUFFICIENT_FUNDS'], ['BUY', '8', 'INSUFFICIENT_FUNDS'], ['SELL', '12', 'INSUFFICIENT_SHARES'], ['SELL', '8', 'INSUFFICIENT_SHARES']] as const) {
      const r = await place(side, price);
      expect(r.body.error?.code, `${side} @ ${price}`).not.toBe('PRICE_OUT_OF_BAND');
      expect(r.body.error?.code, `${side} @ ${price}`).toBe(code);
    }
  });

  it('exposes no band for an unknown market', async () => {
    const r = await api(app).get('/api/v1/markets/00000000-0000-4000-8000-000000000000/reference');
    expect(r.status).toBe(404);
  });
});
