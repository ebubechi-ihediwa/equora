/** Company facts from Wikidata (CC0), matched to an issuer by the website it proved it controls. Third-party and unverified by Equora. */
export interface CompanyInfo {
  source: 'wikidata'; fetchedAt: string; id: string; url: string; name: string; description: string | null; website: string | null;
  foundedYear: string | null; headquarters: string | null; country: string | null; industries: string[]; employees: string | null; wikipedia: string | null;
}

const API = 'https://www.wikidata.org/w/api.php', UA = 'EquoraDemo/0.1 (Stellar Testnet hackathon project)';

interface Snak { datavalue?: { value: unknown } }
interface Claim { mainsnak?: Snak; rank?: string; qualifiers?: Record<string, Snak[]> }
interface Entity { id: string; labels?: { en?: { value: string } }; descriptions?: { en?: { value: string } }; claims?: Record<string, Claim[]>; sitelinks?: { enwiki?: { url?: string } } }

async function api<T>(params: Record<string, string>): Promise<T> {
  const res = await fetch(`${API}?${new URLSearchParams({ format: 'json', ...params })}`, { headers: { 'user-agent': UA, accept: 'application/json' }, signal: AbortSignal.timeout(8_000) });
  if (!res.ok) throw new Error(`Wikidata returned ${res.status}`);
  return (await res.json()) as T;
}

/** Wikidata matches the website statement as an exact string, so every spelling an editor might have used has to be tried. */
export function websiteVariants(...hosts: string[]): string[] {
  const out = new Set<string>();
  for (const raw of hosts) {
    const h = raw.toLowerCase().replace(/^www\./, '');
    for (const scheme of ['https', 'http']) for (const host of [h, `www.${h}`]) for (const slash of ['', '/']) out.add(`${scheme}://${host}${slash}`);
  }
  return [...out];
}

const ids = (cs: Claim[] | undefined, max: number): string[] =>
  (cs ?? []).filter((c) => c.rank !== 'deprecated').map((c) => (c.mainsnak?.datavalue?.value as { id?: string } | undefined)?.id).filter((x): x is string => !!x).slice(0, max);

/** Newest value wins: statements are not ordered, so sort on the point-in-time qualifier (P585) when present. */
function latestAmount(cs: Claim[] | undefined): string | null {
  const rows = (cs ?? []).filter((c) => c.rank !== 'deprecated').map((c) => ({
    amount: (c.mainsnak?.datavalue?.value as { amount?: string } | undefined)?.amount,
    when: String((c.qualifiers?.P585?.[0]?.datavalue?.value as { time?: string } | undefined)?.time ?? ''),
  })).filter((r) => r.amount);
  rows.sort((a, b) => b.when.localeCompare(a.when));
  const n = Number(rows[0]?.amount);
  return Number.isFinite(n) && n > 0 ? Math.round(n).toLocaleString('en-US') : null;
}

export function parseCompany(e: Entity, labels: Map<string, string>): CompanyInfo | null {
  const name = e.labels?.en?.value;
  if (!name) return null;
  const c = e.claims ?? {};
  const time = (c.P571?.[0]?.mainsnak?.datavalue?.value as { time?: string } | undefined)?.time;
  const site = (c.P856?.[0]?.mainsnak?.datavalue?.value as string | undefined) ?? null;
  const wp = e.sitelinks?.enwiki?.url;
  const label = (id: string | undefined) => (id ? labels.get(id) ?? null : null);
  return {
    source: 'wikidata', fetchedAt: new Date().toISOString(), id: e.id, url: `https://www.wikidata.org/wiki/${e.id}`, name: name.slice(0, 120),
    description: e.descriptions?.en?.value.slice(0, 300) ?? null,
    website: site && /^https:\/\//.test(site) ? site.slice(0, 300) : null,
    foundedYear: time?.match(/^\+?(\d{4})/)?.[1] ?? null,
    headquarters: label(ids(c.P159, 1)[0]), country: label(ids(c.P17, 1)[0]),
    industries: ids(c.P452, 3).map((i) => label(i)).filter((x): x is string => !!x),
    employees: latestAmount(c.P1128),
    wikipedia: wp && /^https:\/\//.test(wp) ? wp : null,
  };
}

/**
 * The one Wikidata item whose official website is one of these hosts. Zero or several candidates both give null: a guess is worse than nothing.
 * Spellings are tried one at a time and the first that hits wins: Wikidata rate-limits bursts, and a site is rarely listed under two spellings.
 */
export async function findCompany(hosts: string[]): Promise<CompanyInfo | null> {
  let candidates: string[] = [];
  for (const v of websiteVariants(...hosts)) {
    const r = await api<{ query: { search: { title: string }[] } }>({ action: 'query', list: 'search', srsearch: `haswbstatement:P856=${v}`, srlimit: '3' });
    candidates = [...new Set(r.query.search.map((x) => x.title).filter((t) => /^Q\d+$/.test(t)))];
    if (candidates.length) break;
  }
  if (candidates.length !== 1) return null;
  const got = await api<{ entities: Record<string, Entity> }>({ action: 'wbgetentities', ids: candidates[0]!, props: 'labels|descriptions|claims|sitelinks/urls', languages: 'en', sitefilter: 'enwiki' });
  const entity = got.entities[candidates[0]!];
  if (!entity) return null;
  const need = [...new Set(['P159', 'P17', 'P452'].flatMap((p) => ids(entity.claims?.[p], 3)))].slice(0, 20);
  const labels = new Map<string, string>();
  if (need.length) {
    const l = await api<{ entities: Record<string, Entity> }>({ action: 'wbgetentities', ids: need.join('|'), props: 'labels', languages: 'en' });
    for (const [id, ent] of Object.entries(l.entities)) if (ent.labels?.en?.value) labels.set(id, ent.labels.en.value.slice(0, 80));
  }
  return parseCompany(entity, labels);
}
