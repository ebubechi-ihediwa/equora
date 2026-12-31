import { BadRequestException } from '@nestjs/common';
import { StrKey } from '@stellar/stellar-sdk';
import { parseUnits, PAYMENT_DECIMALS, totalCost } from '@equora/shared';

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const arr = (v: unknown, max: number): Record<string, unknown>[] =>
  Array.isArray(v) ? v.filter((x): x is Record<string, unknown> => !!x && typeof x === 'object').slice(0, max) : [];
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : Number.isFinite(Number(v)) && v !== '' && v != null ? Number(v) : NaN);

/** Keeps only the known CompanyProfile fields, with sizes capped, so the JSON column can never hold arbitrary payloads. */
export function sanitizeProfile(input: Record<string, unknown> | undefined | null): Record<string, unknown> | null {
  if (!input) return null;
  const founders = arr(input.founders, 8).map((f) => ({ name: str(f.name, 80), role: str(f.role, 80), bio: str(f.bio, 400) })).filter((f) => f.name);
  const metrics = arr(input.metrics, 8).map((m) => ({ label: str(m.label, 60), value: str(m.value, 60), ...(str(m.hint, 120) ? { hint: str(m.hint, 120) } : {}) })).filter((m) => m.label && m.value);
  const milestones = arr(input.milestones, 12).map((m) => ({ date: str(m.date, 20), title: str(m.title, 100), detail: str(m.detail, 300) })).filter((m) => m.title);
  const rounds = arr(input.rounds, 10).map((r) => ({ date: str(r.date, 20), round: str(r.round, 40), amountUsd: Math.max(0, Math.round(num(r.amountUsd)) || 0), lead: str(r.lead, 80) })).filter((r) => r.round);
  const useOfProceeds = arr(input.useOfProceeds, 8).map((u) => ({ label: str(u.label, 60), pct: Math.min(100, Math.max(0, Math.round(num(u.pct)) || 0)) })).filter((u) => u.label && u.pct > 0);
  const out: Record<string, unknown> = { founders, rounds, useOfProceeds, metrics, revenue: [], milestones };
  const tagline = str(input.tagline, 140), hq = str(input.headquarters, 80);
  if (tagline) out.tagline = tagline;
  if (hq) out.headquarters = hq;
  const repo = str(input.repoUrl, 200), license = str(input.license, 40), promise = str(input.tokenPromise, 600);
  if (/^https:\/\/\S{3,190}$/.test(repo)) out.repoUrl = repo;
  if (license) out.license = license;
  if (promise) out.tokenPromise = promise;
  const employees = Math.round(num(input.employees));
  if (employees > 0 && employees < 1_000_000) out.employees = employees;
  return out;
}

export interface TermsInput {
  totalShares: string; pricePerShare: string; minimumSubscription?: string | null; maximumSubscription?: string | null; startDate: string; endDate: string;
}

/** Validates and converts offering terms to storage units. Throws the same coded errors the create endpoint always used. */
export function parseTerms(t: TermsInput) {
  const total = BigInt(t.totalShares);
  const price = parseUnits(t.pricePerShare, PAYMENT_DECIMALS);
  if (price <= 0n) throw new BadRequestException({ code: 'INVALID_PRICE', message: 'Price must be positive.' });
  const min = t.minimumSubscription ? BigInt(t.minimumSubscription) : 1n;
  const max = t.maximumSubscription ? BigInt(t.maximumSubscription) : total;
  if (max > total || min > max) throw new BadRequestException({ code: 'INVALID_LIMITS', message: 'Minimum must be ≤ maximum ≤ total shares.' });
  const start = new Date(t.startDate), end = new Date(t.endDate);
  if (!(end > start)) throw new BadRequestException({ code: 'INVALID_WINDOW', message: 'End date must be after start date.' });
  return { total, price, min, max, start, end, target: totalCost(total, price) };
}

/** Readiness checklist shown on the dashboard and used by the wizards' review step. */
export function companyChecklist(c: { description: string; logoUrl: string | null; website: string | null; profile: unknown }) {
  const p = (c.profile ?? {}) as { founders?: unknown[]; metrics?: unknown[]; milestones?: unknown[] };
  return [
    { key: 'description', label: 'Clear description', done: c.description.length >= 80 },
    { key: 'website', label: 'Website', done: !!c.website },
    { key: 'logo', label: 'Logo', done: !!c.logoUrl },
    { key: 'team', label: 'Team', done: (p.founders?.length ?? 0) > 0 },
    { key: 'metrics', label: 'Key metrics', done: (p.metrics?.length ?? 0) > 0 },
    { key: 'milestones', label: 'Milestones', done: (p.milestones?.length ?? 0) > 0 },
  ];
}

/** A Stellar account that can receive funds: the right shape and a valid checksum. */
export function assertStellarAddress(a: string) {
  if (!StrKey.isValidEd25519PublicKey(a)) throw new BadRequestException({ code: 'INVALID_PAYOUT_ADDRESS', message: 'The payout address is not a valid Stellar account.' });
}

/** What a project must show before it is sent for review. Equity listings are unchanged. Returns plain-language problems. */
export function projectProblems(c: { assetClass: string; payoutAddress: string | null; profile: unknown }): string[] {
  if (c.assetClass !== 'PROJECT') return [];
  const p = (c.profile ?? {}) as { repoUrl?: string; tokenPromise?: string; founders?: unknown[] };
  const out: string[] = [];
  if (!p.repoUrl) out.push('a public repository link');
  if (!p.founders?.length) out.push('at least one maintainer');
  if (!p.tokenPromise) out.push('a plain statement of what a supporter token is and is not');
  if (!c.payoutAddress) out.push('the Stellar account that receives the funds');
  return out;
}
