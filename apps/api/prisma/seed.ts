/**
 * Seeds DEMO accounts only: 1 admin, 1 issuer, 2 investors. Passwords come from SEED_DEMO_PASSWORD.
 * Company/offering demo data (Astra Robotics, Nova Infrastructure, Vertex AI — all fictional) is seeded in M2.
 */
import { DEMO_PROFILES } from './demo-profiles.js';
import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { hashPassword } from '../src/common/utils/crypto.js';

const password = process.env.SEED_DEMO_PASSWORD;
if (!password || password.length < 10) throw new Error('Set SEED_DEMO_PASSWORD (>= 10 chars) to seed demo accounts.');
if (process.env.NODE_ENV === 'production') throw new Error('Refusing to seed demo accounts in production.');

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

const accounts = [
  { email: 'admin@equora.demo', displayName: 'Equora Admin (demo)', roles: ['ADMIN'] },
  { email: 'issuer@astra-robotics.demo', displayName: 'Astra Robotics Issuer (demo)', roles: ['ISSUER'] },
  { email: 'investor.a@equora.demo', displayName: 'Investor A (demo)', roles: ['INVESTOR'] },
  { email: 'investor.b@equora.demo', displayName: 'Investor B (demo)', roles: ['INVESTOR'] },
] as const;

const passwordHash = await hashPassword(password);
for (const a of accounts) {
  const user = await prisma.user.upsert({
    where: { email: a.email }, update: { passwordHash },
    create: { email: a.email, displayName: a.displayName, passwordHash },
  });
  for (const role of a.roles) {
    await prisma.userRole.upsert({ where: { userId_role: { userId: user.id, role } }, update: {}, create: { userId: user.id, role } });
  }
  console.log(`seeded ${a.email} [${a.roles.join(',')}]`);
}

// ── Fictional demo companies + live Testnet offerings (contract IDs from contracts/deployments.testnet.json) ──
const dep = JSON.parse(readFileSync(process.env.DEPLOYMENTS_FILE ?? new URL('../../../contracts/deployments.testnet.json', import.meta.url), 'utf8'));
const U = 10_000_000n; // DUSD base units per 1.00
const admin = await prisma.user.findUniqueOrThrow({ where: { email: 'admin@equora.demo' } });
const issuer = await prisma.user.findUniqueOrThrow({ where: { email: 'issuer@astra-robotics.demo' } });
const demo = [
  { assetClass: 'EQUITY' as const, slug: 'astra-robotics', name: 'Astra Robotics', sector: 'Robotics', stage: 'Series A', founded: 2021, valuation: 25_000_000n, ticker: 'ASTRA', price: 25n * U, total: 100_000n, min: 10n, max: 5_000n, bps: 1000,
    description: 'Fictional demo company building warehouse automation robots. Not a real business; shares are demo tokens with no value.' },
  { assetClass: 'EQUITY' as const, slug: 'nova-infrastructure', name: 'Nova Infrastructure', sector: 'Infrastructure', stage: 'Seed', founded: 2022, valuation: 20_000_000n, ticker: 'NOVA', price: 40n * U, total: 50_000n, min: 5n, max: 2_500n, bps: 1000,
    description: 'Fictional demo company developing modular energy and data infrastructure. Not a real business; shares are demo tokens with no value.' },
  { assetClass: 'EQUITY' as const, slug: 'vertex-ai', name: 'Vertex AI', sector: 'Artificial Intelligence', stage: 'Series B', founded: 2020, valuation: 150_000_000n, ticker: 'VERT', price: 15n * U, total: 200_000n, min: 20n, max: 10_000n, bps: 200,
    description: 'Fictional demo company building decision-support models for logistics. Not a real business; shares are demo tokens with no value.' },
  // A demo copy of a commodity-backed token, modelled on the gold gram token that mintx.co issues on Stellar mainnet. Not that token and not backed by anything.
  { slug: 'demo-gold-gram', name: 'Demo Gold Gram', sector: 'Commodities', stage: 'Demo asset', founded: null, valuation: 10_000_000n, ticker: 'DGOLD', assetClass: 'COMMODITY' as const, price: 100n * U, total: 100_000n, min: 1n, max: 10_000n, bps: 10_000,
    description: 'Demo token that stands in for one gram of gold, modelled on the commodity-backed gold token mintx.co issues on Stellar mainnet. It is not that token, is not backed by any gold, is not redeemable, and has no value.' },
  // A supporter-token project (open source / community): no equity, funds go to its own payout account.
  { assetClass: 'PROJECT' as const, slug: 'stellar-toolkit', name: 'Stellar Toolkit', sector: 'Open source', stage: 'Community project', founded: null, valuation: null, ticker: 'TKITX', price: 2n * U, total: 5_000n, min: 1n, max: 500n, bps: 0,
    description: 'A fictional open source library that makes it easier to build Stellar apps: typed helpers for accounts, transactions and Soroban calls. Used here only to demonstrate supporter tokens on Testnet.' },
];
const now = new Date(), end = new Date(now.getTime() + 365 * 86_400_000);
for (const d of demo) {
  const owner = d.ticker === 'ASTRA' ? issuer : admin;
  const company = await prisma.company.upsert({
    where: { slug: d.slug }, update: { assetClass: d.assetClass, payoutAddress: dep.offerings[d.ticker].payout ?? null, logoUrl: d.assetClass === 'PROJECT' ? null : `/logos/${d.slug}.svg`, profile: DEMO_PROFILES[d.slug] as object },
    create: { slug: d.slug, assetClass: d.assetClass, logoUrl: d.assetClass === 'PROJECT' ? null : `/logos/${d.slug}.svg`, profile: DEMO_PROFILES[d.slug] as object, name: d.name, description: d.description, sector: d.sector, stage: d.stage, ecosystem: 'Stellar', foundedYear: d.founded, valuation: d.valuation === null ? null : d.valuation * U, payoutAddress: dep.offerings[d.ticker].payout ?? null, status: 'APPROVED', isDemo: true, createdById: owner.id, submittedAt: now, reviewNote: 'Seeded demo company' },
  });
  await prisma.companyMember.upsert({ where: { companyId_userId: { companyId: company.id, userId: owner.id } }, update: {}, create: { companyId: company.id, userId: owner.id } });
  const c = dep.offerings[d.ticker];
  await prisma.equityOffering.upsert({
    where: { ticker: d.ticker }, update: { tokenContractId: c.token, offeringContractId: c.offering },
    create: {
      companyId: company.id, name: d.name + ' Common (demo)', ticker: d.ticker, totalShares: d.total, availableShares: d.total, pricePerShare: d.price,
      offeringTarget: d.total * d.price, equityBps: d.bps, minimumSubscription: d.min, maximumSubscription: d.max, startDate: now, endDate: end,
      status: 'OPEN', tokenContractId: c.token, offeringContractId: c.offering, reviewNote: 'Seeded demo offering',
    },
  });
  console.log('seeded company+offering', d.ticker);
}
await prisma.$disconnect();
