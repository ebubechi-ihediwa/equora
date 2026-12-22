import { Keypair } from '@stellar/stellar-sdk';

const b64 = (u: Uint8Array) => Buffer.from(u).toString('base64');
const hex = (u: Uint8Array) => Buffer.from(u).toString('hex');
import { describe, expect, it } from 'vitest';
import { decodeSignature, sep53Hash, verifyWalletSignature } from './sep53.js';

const kp = Keypair.random();
const msg = 'Equora wallet verification\nNonce: abc';
const sig = kp.sign(sep53Hash(msg));

describe('SEP-53 wallet signature verification', () => {
  it('accepts a valid base64 signature', () => expect(verifyWalletSignature(kp.publicKey(), msg, b64(sig))).toBe(true));
  it('accepts a valid hex signature', () => expect(verifyWalletSignature(kp.publicKey(), msg, hex(sig))).toBe(true));
  it('rejects a signature over a different message', () => expect(verifyWalletSignature(kp.publicKey(), msg + 'x', b64(sig))).toBe(false));
  it('rejects a signature from a different key', () => expect(verifyWalletSignature(Keypair.random().publicKey(), msg, b64(sig))).toBe(false));
  it('rejects a raw (un-prefixed) signature, which is not SEP-53', () => {
    const raw = b64(kp.sign(Buffer.from(msg)));
    expect(verifyWalletSignature(kp.publicKey(), msg, raw)).toBe(false);
  });
  it('rejects garbage and invalid keys without throwing', () => {
    expect(verifyWalletSignature(kp.publicKey(), msg, 'not-a-signature')).toBe(false);
    expect(verifyWalletSignature('GNOTAKEY', msg, b64(sig))).toBe(false);
    expect(decodeSignature('')).toBeNull();
  });
});
