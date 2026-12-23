import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const lookup = vi.hoisted(() => vi.fn());
vi.mock('node:dns/promises', () => ({ lookup }));

import { assertPublicHost, fetchIssuerToml, privateIp } from './toml.js';

const resolvesTo = (...ips: string[]) => lookup.mockResolvedValue(ips.map((address) => ({ address, family: address.includes(':') ? 6 : 4 })));

describe('privateIp', () => {
  it.each([
    '0.0.0.0', '10.0.0.1', '10.255.255.255', '127.0.0.1', '127.8.8.8', '169.254.169.254', '172.16.0.1', '172.31.255.255',
    '192.168.1.1', '100.64.0.1', '100.127.255.255', '224.0.0.1', '255.255.255.255',
    '::1', '::', 'fc00::1', 'fd12:3456::1', 'fe80::1', 'febf::1', '::ffff:127.0.0.1', '::ffff:10.0.0.1', '::FFFF:192.168.0.1',
  ])('rejects %s', (ip) => expect(privateIp(ip)).toBe(true));

  it.each([
    '1.1.1.1', '8.8.8.8', '93.184.216.34', '172.15.255.255', '172.32.0.1', '100.63.255.255', '100.128.0.1', '169.253.0.1', '223.255.255.255',
    '2606:4700:4700::1111', '2001:4860:4860::8888', '::ffff:8.8.8.8',
  ])('allows %s', (ip) => expect(privateIp(ip)).toBe(false));
});

describe('assertPublicHost', () => {
  beforeEach(() => lookup.mockReset());

  it.each(['127.0.0.1', '10.0.0.1', '8.8.8.8', '::1', 'localhost', 'internal', 'example.com:8080', 'user@example.com', 'exa mple.com', 'example.com/path', '', 'a'.repeat(300) + '.com'])(
    'rejects the invalid host %j without resolving it', async (host) => {
      await expect(assertPublicHost(host)).rejects.toThrow('Invalid home domain');
      expect(lookup).not.toHaveBeenCalled();
    });

  it('accepts a domain that resolves only to public addresses', async () => {
    resolvesTo('93.184.216.34', '2606:2800:220:1:248:1893:25c8:1946');
    await expect(assertPublicHost('example.com')).resolves.toBeUndefined();
  });

  it.each([['127.0.0.1'], ['10.1.2.3'], ['169.254.169.254'], ['::1'], ['::ffff:192.168.1.1']])('rejects a domain that resolves to %s', async (ip) => {
    resolvesTo(ip);
    await expect(assertPublicHost('evil.example.com')).rejects.toThrow('private address');
  });

  it('rejects a domain when any one of its addresses is private', async () => {
    resolvesTo('93.184.216.34', '10.0.0.5');
    await expect(assertPublicHost('mixed.example.com')).rejects.toThrow('private address');
  });

  it('rejects a domain with no addresses', async () => {
    lookup.mockResolvedValue([]);
    await expect(assertPublicHost('empty.example.com')).rejects.toThrow('private address');
  });
});

const CODE = 'EURC', ISSUER = 'G' + 'A'.repeat(55);
const TOML = `
[DOCUMENTATION]
ORG_NAME = "Acme Ltd"
ORG_DBA = "Acme"
ORG_URL = "https://acme.test"
ORG_LOGO = "http://acme.test/logo.png"
ORG_GITHUB = "acme"

[[CURRENCIES]]
code = "EURC"
issuer = "${ISSUER}"
name = "Acme Euro"
image = "javascript:alert(1)"
is_asset_anchored = true

[[CURRENCIES]]
code = "EURC"
issuer = "G${'B'.repeat(55)}"
name = "Impostor"
`;

describe('fetchIssuerToml', () => {
  const fetchMock = vi.fn();
  beforeEach(() => { lookup.mockReset(); resolvesTo('93.184.216.34'); fetchMock.mockReset(); vi.stubGlobal('fetch', fetchMock); });
  afterEach(() => vi.unstubAllGlobals());

  it('never fetches when the domain resolves to a private address', async () => {
    resolvesTo('127.0.0.1');
    await expect(fetchIssuerToml('evil.example.com', CODE, ISSUER)).rejects.toThrow('private address');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refuses redirects, so a hop cannot skip the address check', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 302, headers: { location: 'http://169.254.169.254/' } }));
    await expect(fetchIssuerToml('acme.test', CODE, ISSUER)).resolves.toBeNull();
    expect(fetchMock.mock.calls[0]![1]).toMatchObject({ redirect: 'manual' });
  });

  it('drops a file over the size limit', async () => {
    fetchMock.mockResolvedValue(new Response('# '.padEnd(150_000, 'x')));
    await expect(fetchIssuerToml('acme.test', CODE, ISSUER)).resolves.toBeNull();
  });

  it('matches the currency by code and issuer, and keeps only https links', async () => {
    fetchMock.mockResolvedValue(new Response(TOML));
    const t = await fetchIssuerToml('ACME.test', CODE, ISSUER);
    expect(fetchMock.mock.calls[0]![0]).toBe('https://acme.test/.well-known/stellar.toml');
    expect(t).toMatchObject({ domain: 'acme.test', listsAsset: true, org: { name: 'Acme', url: 'https://acme.test', logo: null, github: 'acme' }, currency: { name: 'Acme Euro', image: null, isAssetAnchored: true } });
  });

  it('reports listsAsset false when the file does not mention this issuer', async () => {
    fetchMock.mockResolvedValue(new Response(TOML));
    const t = await fetchIssuerToml('acme.test', CODE, 'G' + 'C'.repeat(55));
    expect(t).toMatchObject({ listsAsset: false, currency: null, org: { name: 'Acme' } });
  });
});
