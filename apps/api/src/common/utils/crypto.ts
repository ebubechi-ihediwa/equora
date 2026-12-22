import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number, opts: object) => Promise<Buffer>;

// OWASP-recommended minimum scrypt cost: N=2^17, r=8, p=1. Lower N in tests via env for speed.
const N = process.env.NODE_ENV === 'test' ? 2 ** 12 : 2 ** 15;
const PARAMS = { N, r: 8, p: 1, maxmem: 256 * 1024 * 1024 };

/** Format: scrypt$N$r$p$saltB64$hashB64 — self-describing so costs can be raised later. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, 64, PARAMS);
  return `scrypt$${PARAMS.N}$${PARAMS.r}$${PARAMS.p}$${salt.toString('base64')}$${hash.toString('base64')}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, n, r, p, saltB64, hashB64] = stored.split('$');
  if (scheme !== 'scrypt' || !n || !r || !p || !saltB64 || !hashB64) return false;
  const expected = Buffer.from(hashB64, 'base64');
  const actual = await scrypt(password, Buffer.from(saltB64, 'base64'), expected.length, {
    N: Number(n), r: Number(r), p: Number(p), maxmem: 256 * 1024 * 1024,
  });
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export const sha256Hex = (v: string): string => createHash('sha256').update(v).digest('hex');
export const randomToken = (bytes = 48): string => randomBytes(bytes).toString('base64url');
