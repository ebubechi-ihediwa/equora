import { describe, expect, it } from 'vitest';
import { assetWords } from '@equora/shared';
import { companyPayload, emptyCompany, emptyOffering, offeringMath, pctToBps, validateCompanyStep, validateOfferingStep } from './forms';

describe('company wizard validation', () => {
  it('requires the basics on step 1 only', () => {
    expect(Object.keys(validateCompanyStep(0, emptyCompany())).sort()).toEqual(['name', 'sector']);
    expect(validateCompanyStep(1, emptyCompany())).toHaveProperty('description');
  });
  it('flags half-filled rows but allows empty ones', () => {
    const f = emptyCompany(); expect(validateCompanyStep(2, f)).toEqual({});
    f.metrics[0] = { a: 'ARR', b: '', c: '' };
    expect(validateCompanyStep(2, f)).toHaveProperty('metrics.0');
  });
  it('rejects non-https logos and drops blank rows from the payload', () => {
    const f = { ...emptyCompany(), name: 'Acme', sector: 'SaaS', description: 'x'.repeat(30), logoUrl: 'http://a.io/l.png' };
    expect(validateCompanyStep(1, f)).toHaveProperty('logoUrl');
    const p = companyPayload({ ...f, logoUrl: '' });
    expect(p.profile.founders).toEqual([]); expect(p).not.toHaveProperty('logoUrl');
  });
});

describe('offering wizard', () => {
  it('converts percent to basis points', () => {
    expect(pctToBps('2.5')).toBe(250); expect(pctToBps('100')).toBe(10000); expect(pctToBps('0')).toBeNull(); expect(pctToBps('abc')).toBeNull();
  });
  it('computes raise target and implied valuation exactly', () => {
    const m = offeringMath({ ...emptyOffering('c'), totalShares: '100000', pricePerShare: '25', equityPct: '10' })!;
    expect(m.target).toBe(25_000_000_000_000n); // 2,500,000 DUSD in 7dp
    expect(m.impliedValuation).toBe(250_000_000_000_000n);
  });
  it('validates limits and dates', () => {
    const f = { ...emptyOffering('c'), name: 'Seed', ticker: 'SEED', totalShares: '1000', pricePerShare: '1', equityPct: '5', minimumSubscription: '50', maximumSubscription: '10' };
    expect(validateOfferingStep(0, f)).toEqual({}); expect(validateOfferingStep(1, f)).toHaveProperty('minimumSubscription');
    expect(validateOfferingStep(2, { ...f, endDate: f.startDate })).toHaveProperty('endDate');
    expect(validateOfferingStep(0, { ...f, ticker: 'ab' })).toHaveProperty('ticker');
  });
});

describe('project listings', () => {
  const G = 'GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN7';
  const project = { ...emptyCompany(), assetClass: 'PROJECT' as const, name: 'Toolkit', sector: 'Open source', description: 'x'.repeat(30) };
  it('needs a repository and an honest token statement, not a stage', () => {
    expect(validateCompanyStep(0, { ...project, stage: '' })).toEqual({});
    const e = validateCompanyStep(1, project); expect(e).toHaveProperty('repoUrl'); expect(e).toHaveProperty('tokenPromise');
  });
  it('needs a payout account and a maintainer', () => {
    const e = validateCompanyStep(2, project); expect(e).toHaveProperty('payoutAddress'); expect(e).toHaveProperty('founders.0');
    expect(validateCompanyStep(2, { ...project, payoutAddress: G, founders: [{ a: 'Ada', b: '', c: '' }] })).toEqual({});
  });
  it('sends project fields and never a valuation', () => {
    const p = companyPayload({ ...project, repoUrl: 'https://github.com/a/b', tokenPromise: 'Not equity.', payoutAddress: G, valuation: '5' });
    expect(p.payoutAddress).toBe(G); expect(p.profile).toMatchObject({ repoUrl: 'https://github.com/a/b' }); expect(p).not.toHaveProperty('valuation');
  });
  it('skips the equity percentage for supporter tokens only', () => {
    const o = { ...emptyOffering('c'), name: 'Round', ticker: 'TKIT', totalShares: '1000', pricePerShare: '1' };
    expect(validateOfferingStep(1, o)).toHaveProperty('equityPct');
    expect(validateOfferingStep(1, o, true)).not.toHaveProperty('equityPct');
  });
  it('words a project as supporter tokens, not equity', () => {
    const w = assetWords('PROJECT'); expect(w.tokenKind).toBe('Supporter token'); expect(w.showEquityPct).toBe(false);
    expect(assetWords('EQUITY').showEquityPct).toBe(true);
  });
});
