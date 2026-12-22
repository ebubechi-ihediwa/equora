import { createHash } from 'node:crypto';
import { Keypair, StrKey } from '@stellar/stellar-sdk';

/** SEP-53 / SEP-43 message signing: sign sha256("Stellar Signed Message:\n" + message) with the account key. */
export const SEP53_PREFIX = 'Stellar Signed Message:\n';

export const sep53Hash = (message: string): Buffer =>
  createHash('sha256').update(Buffer.concat([Buffer.from(SEP53_PREFIX, 'utf8'), Buffer.from(message, 'utf8')])).digest();

/** Wallets return the 64-byte signature base64- or hex-encoded. Returns null for anything else. */
export function decodeSignature(sig: string): Buffer | null {
  const s = sig.trim();
  const candidates: Buffer[] = [];
  if (/^[0-9a-fA-F]{128}$/.test(s)) candidates.push(Buffer.from(s, 'hex'));
  if (/^[A-Za-z0-9+/_-]+={0,2}$/.test(s)) candidates.push(Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64'));
  return candidates.find((b) => b.length === 64) ?? null;
}

export function isValidStellarPublicKey(key: string): boolean {
  return StrKey.isValidEd25519PublicKey(key);
}

export function verifyWalletSignature(publicKey: string, message: string, signature: string): boolean {
  if (!isValidStellarPublicKey(publicKey)) return false;
  const sig = decodeSignature(signature);
  if (!sig) return false;
  try {
    return Keypair.fromPublicKey(publicKey).verify(sep53Hash(message), sig);
  } catch {
    return false;
  }
}
