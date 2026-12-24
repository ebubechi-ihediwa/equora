import { describe, expect, it } from 'vitest';
import { ledgerOfCursor, walletsTouched } from './event-indexer.service.js';

const A = `G${'A'.repeat(55)}`, B = `G${'B'.repeat(55)}`, C = `C${'A'.repeat(55)}`;
describe('walletsTouched', () => {
  it('collects mint recipients and both sides of transfers, once each', () => {
    expect(walletsTouched([{ topic: ['mint', A] }, { topic: ['transfer', A, B] }, { topic: ['transfer', B, A] }]).sort()).toEqual([A, B]);
  });
  it('ignores contract addresses and unrelated events', () => {
    expect(walletsTouched([{ topic: ['transfer', C, A] }, { topic: ['approve', B, A] }, { topic: [] }])).toEqual([A]);
  });
});

describe('ledgerOfCursor', () => {
  it('reads the ledger from the TOID in the upper 32 bits', () => {
    expect(ledgerOfCursor('0027535370342105087-0000000001')).toBe(6411077);
    expect(ledgerOfCursor('not-a-cursor')).toBe(0);
  });
});
