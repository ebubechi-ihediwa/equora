import { describe, expect, it } from 'vitest';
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
