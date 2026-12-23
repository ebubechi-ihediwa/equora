const strip = (h: string) => h.toLowerCase().replace(/^www\./, '');

/** True when a CoinGecko homepage and an issuer's home domain belong to the same site: equal, or one is a subdomain of the other. */
export function sameSite(homepage: string | null | undefined, domain: string): boolean {
  let host: string;
  try { host = strip(new URL(homepage ?? '').hostname); } catch { return false; }
  const d = strip(domain);
  if (!host.includes('.') || !d.includes('.')) return false;
  return host === d || host.endsWith(`.${d}`) || d.endsWith(`.${host}`);
}
