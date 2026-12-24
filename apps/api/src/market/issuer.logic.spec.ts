import { describe, expect, it } from 'vitest';
import { companyChecklist, parseTerms, sanitizeProfile } from './issuer.logic.js';

describe('sanitizeProfile', () => {
  it('returns null for empty input', () => expect(sanitizeProfile(undefined)).toBeNull());
  it('keeps known fields, drops unknown ones and blank rows, caps numbers', () => {
    const p = sanitizeProfile({
      tagline: ' Hi ', evil: 'x', employees: '12',
      founders: [{ name: 'Ada', role: 'CEO', bio: 'b', extra: 1 }, { name: '', role: 'x', bio: '' }],
      useOfProceeds: [{ label: 'R&D', pct: 150 }, { label: 'none', pct: 0 }],
      metrics: [{ label: 'ARR', value: '$1m' }, { label: '', value: 'x' }],
    })!;
    expect(p).not.toHaveProperty('evil');
    expect(p.tagline).toBe('Hi');
    expect(p.employees).toBe(12);
    expect(p.founders).toEqual([{ name: 'Ada', role: 'CEO', bio: 'b' }]);
    expect(p.useOfProceeds).toEqual([{ label: 'R&D', pct: 100 }]);
    expect(p.metrics).toEqual([{ label: 'ARR', value: '$1m' }]);
  });
});

describe('parseTerms', () => {
  const ok = { totalShares: '1000', pricePerShare: '2.5', startDate: '2026-01-01', endDate: '2026-03-01' };
  it('defaults limits and computes the target', () => {
    const t = parseTerms(ok);
    expect(t.min).toBe(1n); expect(t.max).toBe(1000n); expect(t.target).toBe(25_000_000_000n);
  });
  it('rejects min > max, max > total and a bad window', () => {
    expect(() => parseTerms({ ...ok, minimumSubscription: '50', maximumSubscription: '10' })).toThrow();
    expect(() => parseTerms({ ...ok, maximumSubscription: '2000' })).toThrow();
    expect(() => parseTerms({ ...ok, endDate: '2025-01-01' })).toThrow();
  });
});

describe('companyChecklist', () => {
  it('reflects what is filled in', () => {
    const l = companyChecklist({ description: 'x'.repeat(90), logoUrl: null, website: 'https://a.io', profile: { founders: [{}] } });
    expect(Object.fromEntries(l.map((i) => [i.key, i.done]))).toEqual({ description: true, website: true, logo: false, team: true, metrics: false, milestones: false });
  });
});
