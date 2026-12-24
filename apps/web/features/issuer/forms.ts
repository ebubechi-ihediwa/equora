import { PAYMENT_DECIMALS, parseUnits, totalCost } from '@equora/shared';

/* ───────── Company ───────── */
export interface Row3 { a: string; b: string; c: string }
export interface CompanyForm {
  name: string; sector: string; stage: string; assetClass: 'EQUITY' | 'COMMODITY'; foundedYear: string; website: string; ecosystem: string;
  description: string; tagline: string; headquarters: string; logoUrl: string; valuation: string;
  founders: Row3[]; // a=name b=role c=bio
  metrics: Row3[]; // a=label b=value c=hint
  milestones: Row3[]; // a=date b=title c=detail
}
export const emptyCompany = (): CompanyForm => ({
  name: '', sector: '', stage: 'Seed', assetClass: 'EQUITY', foundedYear: '', website: '', ecosystem: '', description: '', tagline: '', headquarters: '', logoUrl: '', valuation: '',
  founders: [{ a: '', b: '', c: '' }], metrics: [{ a: '', b: '', c: '' }], milestones: [{ a: '', b: '', c: '' }],
});
export const STAGES = ['Pre-seed', 'Seed', 'Series A', 'Series B', 'Series C+', 'Growth', 'Profitable'];
export const SECTORS = ['Fintech', 'Robotics', 'Health', 'Climate', 'AI / ML', 'SaaS', 'Consumer', 'Energy', 'Logistics', 'Gold & metals', 'Real estate'];

export type Errors = Record<string, string>;
const DECIMAL = /^\d{1,12}(\.\d{1,7})?$/;
const INTEGER = /^[1-9]\d{0,12}$/;
const isUrl = (s: string, https = false) => { try { const u = new URL(s); return https ? u.protocol === 'https:' : /^https?:$/.test(u.protocol); } catch { return false; } };

export function validateCompanyStep(step: number, f: CompanyForm): Errors {
  const e: Errors = {};
  if (step === 0) {
    if (f.name.trim().length < 2) e.name = 'Enter your company name (at least 2 characters).';
    if (f.sector.trim().length < 2) e.sector = 'Choose or type a sector.';
    if (f.stage.trim().length < 2) e.stage = 'Choose a funding stage.';
    if (f.foundedYear && !(Number(f.foundedYear) >= 1900 && Number(f.foundedYear) <= 2100)) e.foundedYear = 'Enter a year between 1900 and 2100.';
    if (f.website && !isUrl(f.website)) e.website = 'Use a full link, e.g. https://example.com';
  }
  if (step === 1) {
    if (f.description.trim().length < 20) e.description = 'Describe what the company does in at least 20 characters.';
    if (f.logoUrl && !isUrl(f.logoUrl, true)) e.logoUrl = 'The logo link must start with https://';
    if (f.tagline.length > 140) e.tagline = 'Keep the tagline under 140 characters.';
  }
  if (step === 2) {
    if (f.valuation && !DECIMAL.test(f.valuation.trim())) e.valuation = 'Enter a number, e.g. 2500000';
    f.founders.forEach((r, i) => { if ((r.b || r.c) && !r.a.trim()) e[`founders.${i}`] = 'Add the person’s name.'; });
    f.metrics.forEach((r, i) => { if ((r.a || r.b) && !(r.a.trim() && r.b.trim())) e[`metrics.${i}`] = 'A metric needs both a label and a value.'; });
    f.milestones.forEach((r, i) => { if ((r.a || r.c) && !r.b.trim()) e[`milestones.${i}`] = 'Give the milestone a title.'; });
  }
  return e;
}

const filled = (rows: Row3[], key: 'a' | 'b') => rows.filter((r) => r[key].trim());
export function companyPayload(f: CompanyForm) {
  const t = (s: string) => s.trim();
  const profile = {
    tagline: t(f.tagline) || undefined, headquarters: t(f.headquarters) || undefined,
    founders: filled(f.founders, 'a').map((r) => ({ name: t(r.a), role: t(r.b), bio: t(r.c) })),
    metrics: f.metrics.filter((r) => r.a.trim() && r.b.trim()).map((r) => ({ label: t(r.a), value: t(r.b), hint: t(r.c) || undefined })),
    milestones: filled(f.milestones, 'b').map((r) => ({ date: t(r.a), title: t(r.b), detail: t(r.c) })),
  };
  return {
    name: t(f.name), sector: t(f.sector), stage: t(f.stage), assetClass: f.assetClass, description: t(f.description),
    ...(t(f.website) ? { website: t(f.website) } : {}), ...(t(f.ecosystem) ? { ecosystem: t(f.ecosystem) } : {}),
    ...(t(f.foundedYear) ? { foundedYear: Number(f.foundedYear) } : {}), ...(t(f.logoUrl) ? { logoUrl: t(f.logoUrl) } : {}),
    ...(t(f.valuation) ? { valuation: t(f.valuation) } : {}), profile,
  };
}

export function companyReadiness(f: CompanyForm) {
  return [
    { key: 'description', label: 'A clear description (80+ characters)', done: f.description.trim().length >= 80 },
    { key: 'website', label: 'Website', done: !!f.website.trim() },
    { key: 'logo', label: 'Logo', done: !!f.logoUrl.trim() },
    { key: 'team', label: 'At least one team member', done: f.founders.some((r) => r.a.trim()) },
    { key: 'metrics', label: 'Key metrics', done: f.metrics.some((r) => r.a.trim() && r.b.trim()) },
    { key: 'milestones', label: 'A milestone', done: f.milestones.some((r) => r.b.trim()) },
  ];
}

/* ───────── Offering ───────── */
export interface OfferingForm {
  companyId: string; name: string; ticker: string; totalShares: string; pricePerShare: string; equityPct: string;
  minimumSubscription: string; maximumSubscription: string; startDate: string; endDate: string; eligibilityNotes: string;
}
const iso = (d: Date) => d.toISOString().slice(0, 10);
export const addDays = (from: string, days: number) => iso(new Date(new Date(from).getTime() + days * 86_400_000));
export const emptyOffering = (companyId = ''): OfferingForm => {
  const today = iso(new Date());
  return { companyId, name: '', ticker: '', totalShares: '', pricePerShare: '', equityPct: '', minimumSubscription: '', maximumSubscription: '', startDate: today, endDate: addDays(today, 90), eligibilityNotes: '' };
};

/** Percent text ("2.5") to basis points; null when invalid. */
export function pctToBps(s: string): number | null {
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(s.trim())) return null;
  const bps = Math.round(Number(s) * 100);
  return bps >= 1 && bps <= 10000 ? bps : null;
}

export function offeringMath(f: OfferingForm) {
  if (!INTEGER.test(f.totalShares.trim()) || !DECIMAL.test(f.pricePerShare.trim())) return null;
  try {
    const shares = BigInt(f.totalShares.trim()); const price = parseUnits(f.pricePerShare.trim(), PAYMENT_DECIMALS);
    if (price <= 0n) return null;
    const target = totalCost(shares, price); const bps = pctToBps(f.equityPct);
    return { shares, price, target, bps, impliedValuation: bps ? (target * 10_000n) / BigInt(bps) : null };
  } catch { return null; }
}

export function validateOfferingStep(step: number, f: OfferingForm): Errors {
  const e: Errors = {};
  if (step === 0) {
    if (!f.companyId) e.companyId = 'Choose the company this offering belongs to.';
    if (f.name.trim().length < 2) e.name = 'Give the offering a name, e.g. “Seed round”.';
    if (!/^[A-Z]{2,6}$/.test(f.ticker)) e.ticker = 'Use 2–6 capital letters, e.g. ASTRA.';
  }
  if (step === 1) {
    if (!INTEGER.test(f.totalShares.trim())) e.totalShares = 'Enter a whole number of shares.';
    if (!DECIMAL.test(f.pricePerShare.trim()) || Number(f.pricePerShare) <= 0) e.pricePerShare = 'Enter a price above 0 (up to 7 decimals).';
    if (pctToBps(f.equityPct) === null) e.equityPct = 'Enter a percentage between 0.01 and 100.';
    const total = INTEGER.test(f.totalShares.trim()) ? BigInt(f.totalShares.trim()) : null;
    const min = f.minimumSubscription.trim(), max = f.maximumSubscription.trim();
    if (min && !INTEGER.test(min)) e.minimumSubscription = 'Whole number of shares.';
    if (max && !INTEGER.test(max)) e.maximumSubscription = 'Whole number of shares.';
    if (total && max && INTEGER.test(max) && BigInt(max) > total) e.maximumSubscription = 'Cannot exceed the total shares.';
    if (min && max && INTEGER.test(min) && INTEGER.test(max) && BigInt(min) > BigInt(max)) e.minimumSubscription = 'Cannot be more than the maximum.';
  }
  if (step === 2) {
    if (!f.startDate) e.startDate = 'Pick an opening date.';
    if (!f.endDate) e.endDate = 'Pick a closing date.';
    if (f.startDate && f.endDate && !(new Date(f.endDate) > new Date(f.startDate))) e.endDate = 'Closing must be after opening.';
  }
  return e;
}

export function offeringPayload(f: OfferingForm) {
  const t = (s: string) => s.trim();
  return {
    companyId: f.companyId, name: t(f.name), ticker: t(f.ticker), totalShares: t(f.totalShares), pricePerShare: t(f.pricePerShare), equityBps: pctToBps(f.equityPct) ?? 0,
    ...(t(f.minimumSubscription) ? { minimumSubscription: t(f.minimumSubscription) } : {}), ...(t(f.maximumSubscription) ? { maximumSubscription: t(f.maximumSubscription) } : {}),
    startDate: f.startDate, endDate: f.endDate, ...(t(f.eligibilityNotes) ? { eligibilityNotes: t(f.eligibilityNotes) } : {}),
  };
}
