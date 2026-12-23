import { describe, expect, it } from 'vitest';
import { categoryOf, rwaEntries } from './rwa.js';

const ISSUER = 'G' + 'A'.repeat(55);

describe('categoryOf', () => {
  it.each([['bond', 'Bond'], ['REALESTATE', 'Real estate'], ['commodity', 'Commodity'], ['fiat', 'Fiat'], ['weird', 'Other'], [undefined, 'Other'], [5, 'Other']])('%j -> %s', (v, out) => expect(categoryOf(v)).toBe(out));
});

describe('rwaEntries', () => {
  it('reads valid currencies and maps the declared type', () => {
    const e = rwaEntries({ CURRENCIES: [{ code: 'CETES', issuer: ISSUER, name: 'Cetes', desc: 'Mexican bills', anchor_asset_type: 'bond', image: 'https://x.test/a.png' }] });
    expect(e).toEqual([{ code: 'CETES', issuer: ISSUER, name: 'Cetes', description: 'Mexican bills', image: 'https://x.test/a.png', category: 'Bond', conditions: null }]);
  });
  it('skips bad codes, bad issuers, dead and test entries', () => {
    expect(rwaEntries({ CURRENCIES: [
      { code: 'TOOLONGCODE123', issuer: ISSUER }, { code: 'OK', issuer: 'GSHORT' }, { code: 'OK', issuer: 'B' + 'A'.repeat(55) }, { code: '', issuer: ISSUER },
      { code: 'DEAD', issuer: ISSUER, status: 'dead' }, { code: 'TEST', issuer: ISSUER, status: 'test' }, { code: 7, issuer: ISSUER }, { issuer: ISSUER },
    ] })).toEqual([]);
  });
  it('drops non-https images and tolerates a missing or malformed list', () => {
    expect(rwaEntries({ CURRENCIES: [{ code: 'A', issuer: ISSUER, image: 'javascript:alert(1)' }] })[0]).toMatchObject({ image: null, category: 'Other' });
    expect(rwaEntries({})).toEqual([]);
    expect(rwaEntries({ CURRENCIES: 'nope' })).toEqual([]);
  });
});
