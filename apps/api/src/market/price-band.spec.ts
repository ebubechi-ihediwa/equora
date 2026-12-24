import { describe, expect, it } from 'vitest';
import { ageSeconds, feedToSharePrice, priceBand, withinBand } from './price-band.js';

describe('priceBand', () => {
  it('computes exact bounds', () => {
    const b = priceBand(1_000_000_000n, 'ORACLE', 1000);
    expect(b.low).toBe(900_000_000n); expect(b.high).toBe(1_100_000_000n);
    expect(withinBand(1_100_000_000n, b)).toBe(true); expect(withinBand(1_100_000_001n, b)).toBe(false); expect(withinBand(899_999_999n, b)).toBe(false);
  });
  it('clamps silly band values', () => {
    expect(priceBand(100n, 'OFFERING', -5).bandBps).toBe(0); expect(priceBand(100n, 'OFFERING', 99_999).bandBps).toBe(9_999);
  });
});

describe('feedToSharePrice', () => {
  it('converts a 14-decimal USD-per-ounce feed price into DUSD per gram', () => {
    const p = feedToSharePrice(4000n * 10n ** 14n, 14, 311_034_768n); // 4000 USD/oz, 31.1034768 g/oz
    expect(p > 1_286_000_000n && p < 1_287_000_000n).toBe(true); // about 128.6 DUSD per gram
  });
  it('is a no-op scale with divisor 1', () => expect(feedToSharePrice(25n * 10n ** 7n, 7, 10_000_000n)).toBe(250_000_000n));
});

describe('ageSeconds', () => {
  it('accepts seconds and milliseconds', () => {
    expect(ageSeconds(1_000, 1_060_000)).toBe(60); expect(ageSeconds(1_700_000_000_000, 1_700_000_060_000)).toBe(60);
  });
});
