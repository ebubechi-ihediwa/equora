import { totalCost } from '@equora/shared';
import { describe, expect, it } from 'vitest';
import { dusd, dusdExact, isTerminal, pct, shares } from './format';

describe('market formatting (exact, bigint based)', () => {
  it('formats DUSD base units without floating point error', () => {
    expect(dusd('250000000')).toBe('25.00 DUSD');
    expect(dusd('1')).toBe('0.00 DUSD');
    expect(dusdExact('3000000001')).toBe('300.0000001');
  });
  it('computes subscription cost exactly', () => {
    expect(totalCost(20n, 150_000_000n)).toBe(3_000_000_000n);
    expect(dusd(totalCost(3n, 3_333_333n), 7)).toBe('1.0000 DUSD'.replace('1.0000', '0.9999999'));
  });
  it('formats shares, bps and terminal states', () => {
    expect(shares('1234567')).toBe('1,234,567');
    expect(pct(1050)).toBe('10.50%');
    expect(pct(5)).toBe('0.05%');
    expect(['CONFIRMED', 'FAILED', 'EXPIRED'].every(isTerminal)).toBe(true);
    expect(isTerminal('SUBMITTED')).toBe(false);
  });
});
