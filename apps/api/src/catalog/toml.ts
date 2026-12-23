import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { parse } from 'smol-toml';

/** What an issuer publishes about itself and one of its assets in stellar.toml (SEP-1). Everything here is self-declared by the issuer. */
export interface IssuerToml {
  source: 'stellar.toml'; fetchedAt: string; domain: string; url: string;
  org: { name: string | null; description: string | null; url: string | null; logo: string | null; github: string | null; twitter: string | null } | null;
  currency: { name: string | null; description: string | null; image: string | null; anchorAssetType: string | null; anchorAsset: string | null; isAssetAnchored: boolean | null; conditions: string | null } | null;
  /** True when the file lists this exact code and issuer. False means the file loaded but does not mention the asset, so treat its org data with care. */
  listsAsset: boolean;
}

const MAX_BYTES = 100_000, HOSTNAME = /^(?=.{1,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;

export function privateIp(ip: string): boolean {
  if (ip.includes(':')) {
    const v = ip.toLowerCase();
    if (v.startsWith('::ffff:')) return privateIp(v.slice(7));
    return v === '::1' || v === '::' || v.startsWith('fc') || v.startsWith('fd') || v.startsWith('fe8') || v.startsWith('fe9') || v.startsWith('fea') || v.startsWith('feb');
  }
  const [a, b] = ip.split('.').map(Number) as [number, number];
  return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
}

/** The home domain is chosen by whoever issued the asset, so it is untrusted input: no IPs, no ports, nothing that resolves to a private address. */
export async function assertPublicHost(domain: string): Promise<void> {
  if (isIP(domain) || !HOSTNAME.test(domain)) throw new Error('Invalid home domain');
  const addrs = await lookup(domain, { all: true });
  if (!addrs.length || addrs.some((a) => privateIp(a.address))) throw new Error('Home domain resolves to a private address');
}

export const str = (v: unknown, max = 600): string | null => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);
/** Only https links are passed on: the web app renders these as hrefs and image sources. */
export const link = (v: unknown): string | null => { const s = str(v, 500); if (!s) return null; try { return new URL(s).protocol === 'https:' ? s : null; } catch { return null; } };

/** The parsed stellar.toml of a domain, fetched with all the guards above. Null when the file is missing, redirected or too large. */
export async function fetchTomlDoc(domain: string): Promise<{ host: string; url: string; doc: Record<string, unknown> } | null> {
  const host = domain.toLowerCase();
  await assertPublicHost(host);
  const url = `https://${host}/.well-known/stellar.toml`;
  // Redirects are refused: a redirect is another hop the issuer controls, and it would skip the address check above.
  const res = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(6_000), headers: { accept: 'text/plain, application/toml' } });
  if (!res.ok) return null;
  const reader = res.body?.getReader();
  if (!reader) return null;
  const chunks: Uint8Array[] = []; let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > MAX_BYTES) { await reader.cancel(); return null; }
    chunks.push(value);
  }
  return { host, url, doc: parse(new TextDecoder().decode(Buffer.concat(chunks))) as Record<string, unknown> };
}

export async function fetchIssuerToml(domain: string, code: string, issuer: string): Promise<IssuerToml | null> {
  const fetched = await fetchTomlDoc(domain);
  if (!fetched) return null;
  const { host, url, doc } = fetched;
  const d = (doc.DOCUMENTATION ?? null) as Record<string, unknown> | null;
  const list = Array.isArray(doc.CURRENCIES) ? (doc.CURRENCIES as Record<string, unknown>[]) : [];
  const c = list.find((x) => x.code === code && x.issuer === issuer) ?? null;
  return {
    source: 'stellar.toml', fetchedAt: new Date().toISOString(), domain: host, url, listsAsset: c !== null,
    org: d ? { name: str(d.ORG_DBA) ?? str(d.ORG_NAME), description: str(d.ORG_DESCRIPTION), url: link(d.ORG_URL), logo: link(d.ORG_LOGO), github: str(d.ORG_GITHUB, 100), twitter: str(d.ORG_TWITTER, 100) } : null,
    currency: c ? {
      name: str(c.name, 100), description: str(c.desc), image: link(c.image), anchorAssetType: str(c.anchor_asset_type, 40), anchorAsset: str(c.anchor_asset, 100),
      isAssetAnchored: typeof c.is_asset_anchored === 'boolean' ? c.is_asset_anchored : null, conditions: str(c.conditions),
    } : null,
  };
}
