import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { findCompany, parseCompany, websiteVariants } from './wikidata.js';

const val = (value: unknown) => ({ mainsnak: { datavalue: { value } } });
const entity = {
  id: 'Q1', labels: { en: { value: 'Acme' } }, descriptions: { en: { value: 'fintech company' } },
  sitelinks: { enwiki: { url: 'https://en.wikipedia.org/wiki/Acme' } },
  claims: {
    P571: [val({ time: '+2013-00-00T00:00:00Z' })], P856: [val('https://www.acme.test/')], P159: [val({ id: 'Q10' })], P17: [val({ id: 'Q30' })],
    P452: [val({ id: 'Q20' }), { rank: 'deprecated', ...val({ id: 'Q21' }) }, val({ id: 'Q22' })],
    P1128: [{ ...val({ amount: '+500' }), qualifiers: { P585: [{ datavalue: { value: { time: '+2020-01-01T00:00:00Z' } } }] } }, { ...val({ amount: '+1234' }), qualifiers: { P585: [{ datavalue: { value: { time: '+2023-01-01T00:00:00Z' } } }] } }],
  },
};
const labels = new Map([['Q10', 'Boston'], ['Q30', 'United States'], ['Q20', 'Payments'], ['Q21', 'Deprecated'], ['Q22', 'Banking']]);

describe('websiteVariants', () => {
  it('covers scheme, www and trailing slash, once each', () => {
    const v = websiteVariants('Circle.com', 'www.circle.com');
    expect(v).toHaveLength(8);
    expect(v).toEqual(expect.arrayContaining(['https://circle.com', 'https://www.circle.com/', 'http://circle.com/', 'http://www.circle.com']));
  });
});

describe('parseCompany', () => {
  it('reads the facts, skips deprecated values and takes the newest headcount', () => {
    expect(parseCompany(entity, labels)).toMatchObject({
      id: 'Q1', name: 'Acme', description: 'fintech company', website: 'https://www.acme.test/', foundedYear: '2013', headquarters: 'Boston', country: 'United States',
      industries: ['Payments', 'Banking'], employees: '1,234', wikipedia: 'https://en.wikipedia.org/wiki/Acme', url: 'https://www.wikidata.org/wiki/Q1',
    });
  });
  it('returns null without an English label', () => expect(parseCompany({ id: 'Q2' }, labels)).toBeNull());
  it('drops non-https website and wikipedia links', () => {
    const c = parseCompany({ ...entity, claims: { P856: [val('http://acme.test')] }, sitelinks: { enwiki: { url: 'javascript:alert(1)' } } }, labels);
    expect(c).toMatchObject({ website: null, wikipedia: null, foundedYear: null, employees: null, industries: [] });
  });
});

describe('findCompany', () => {
  const fetchMock = vi.fn();
  beforeEach(() => { fetchMock.mockReset(); vi.stubGlobal('fetch', fetchMock); });
  afterEach(() => vi.unstubAllGlobals());
  const json = (b: unknown) => new Response(JSON.stringify(b));
  const hits = (...titles: string[]) => json({ query: { search: titles.map((title) => ({ title })) } });

  it('returns null when no item has that website', async () => {
    fetchMock.mockImplementation(async () => hits());
    await expect(findCompany(['acme.test'])).resolves.toBeNull();
  });

  it('returns null when several items share the website, rather than guessing', async () => {
    fetchMock.mockImplementation(async () => hits('Q1', 'Q2'));
    await expect(findCompany(['acme.test'])).resolves.toBeNull();
  });

  it('loads the single match and resolves its labels', async () => {
    fetchMock.mockImplementation(async (url: string) => {
      const u = new URL(url);
      if (u.searchParams.get('list') === 'search') return u.searchParams.get('srsearch') === 'haswbstatement:P856=https://www.acme.test/' ? hits('Q1') : hits();
      if (u.searchParams.get('ids') === 'Q1') return json({ entities: { Q1: entity } });
      return json({ entities: Object.fromEntries([...labels].map(([id, v]) => [id, { id, labels: { en: { value: v } } }])) });
    });
    await expect(findCompany(['acme.test'])).resolves.toMatchObject({ name: 'Acme', headquarters: 'Boston', industries: ['Payments', 'Banking'] });
  });

  it('ignores search titles that are not item ids', async () => {
    fetchMock.mockImplementation(async () => hits('Property:P856'));
    await expect(findCompany(['acme.test'])).resolves.toBeNull();
  });
});
