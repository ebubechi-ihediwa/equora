import { describe, expect, it } from 'vitest';
import {
  MoneyError, PAYMENT_DECIMALS, bpsOf, divRound, formatDisplay, formatUnits, parseUnits, totalCost,
} from './money.js';

describe('parseUnits', () => {
  it('parses exactly without float error', () => {
    expect(parseUnits('0.1', 7)).toBe(1_000_000n);
    expect(parseUnits('0.2', 7) + parseUnits('0.1', 7)).toBe(parseUnits('0.3', 7)); // 0.1+0.2 === 0.3 exactly
    expect(parseUnits('1234.5678901', 7)).toBe(12_345_678_901n);
    expect(parseUnits('42', 0)).toBe(42n);
  });
  it.each(['', 'abc', '1e5', '1.', '.5', '1,000', '0x10', ' '])('rejects %j', (v) => {
    expect(() => parseUnits(v, 7)).toThrow(MoneyError);
  });
  it('rejects negatives, excess precision and overflow', () => {
    expect(() => parseUnits('-1', 7)).toThrowError(expect.objectContaining({ code: 'NEGATIVE_AMOUNT' }));
    expect(() => parseUnits('1.12345678', 7)).toThrowError(expect.objectContaining({ code: 'TOO_MANY_DECIMALS' }));
    expect(() => parseUnits('1.5', 0)).toThrowError(expect.objectContaining({ code: 'TOO_MANY_DECIMALS' }));
    expect(() => parseUnits('99999999999999', 7)).toThrowError(expect.objectContaining({ code: 'OVERFLOW' }));
  });
});

describe('formatUnits / formatDisplay', () => {
  it('round-trips', () => {
    for (const s of ['0', '1', '0.0000001', '123456.789', '1000000']) {
      expect(formatUnits(parseUnits(s, 7), 7)).toBe(s);
    }
  });
  it('formats for display with grouping and fixed fraction', () => {
    expect(formatDisplay(parseUnits('1234567.5', PAYMENT_DECIMALS), PAYMENT_DECIMALS)).toBe('1,234,567.50');
    expect(formatDisplay(1234n, 0, 0)).toBe('1,234');
  });
});

describe('arithmetic', () => {
  it('totalCost is exact and overflow-safe', () => {
    expect(totalCost(3n, parseUnits('0.1', 7))).toBe(parseUnits('0.3', 7));
    expect(() => totalCost(10n ** 12n, 10n ** 12n)).toThrowError(expect.objectContaining({ code: 'OVERFLOW' }));
  });
  it('divRound rounds half up and guards zero', () => {
    expect(divRound(5n, 2n)).toBe(3n);
    expect(divRound(4n, 3n)).toBe(1n);
    expect(() => divRound(1n, 0n)).toThrow(MoneyError);
  });
  it('bpsOf', () => expect(bpsOf(10_000n, 250n)).toBe(250n));
});
