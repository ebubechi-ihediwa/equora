export type RefSource = 'ORACLE' | 'LAST_TRADE' | 'OFFERING';

export interface PriceBand { reference: bigint; source: RefSource; bandBps: number; low: bigint; high: bigint }

/** Symmetric band around a reference price, in basis points, using exact bigint math. */
export function priceBand(reference: bigint, source: RefSource, bandBps: number): PriceBand {
  const b = BigInt(Math.max(0, Math.min(9_999, Math.round(bandBps))));
  return { reference, source, bandBps: Number(b), low: (reference * (10_000n - b)) / 10_000n, high: (reference * (10_000n + b)) / 10_000n };
}

export const withinBand = (limit: bigint, band: PriceBand) => limit >= band.low && limit <= band.high;

/** Feed price (integer with `decimals` places, in the quote currency) to DUSD base units (7 dp) per share. */
export function feedToSharePrice(price: bigint, feedDecimals: number, divisor7dp: bigint, paymentDecimals = 7): bigint {
  if (divisor7dp <= 0n) throw new Error('divisor must be positive');
  const dusd = (price * 10n ** BigInt(paymentDecimals)) / 10n ** BigInt(feedDecimals);
  return (dusd * 10n ** 7n) / divisor7dp;
}

/** SEP-40 timestamps are seconds; tolerate milliseconds. */
export const ageSeconds = (timestamp: number | bigint, nowMs = Date.now()) => {
  const t = Number(timestamp); const ms = t > 1e12 ? t : t * 1000;
  return Math.max(0, Math.round((nowMs - ms) / 1000));
};
