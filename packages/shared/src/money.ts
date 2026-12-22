/**
 * Exact financial arithmetic for Equora.
 *
 * Authoritative amounts are `bigint` values in the smallest unit of an asset.
 * JavaScript `number` is NEVER used for authoritative calculations.
 *
 *  - Equity shares: integer, 0 decimals (no fractional shares in the MVP).
 *  - Demo payment asset (DUSD): 7 decimals, matching Stellar's native precision,
 *    so 1 DUSD = 10_000_000 base units. Soroban i128 can hold any value we use.
 *  - Prices are expressed as payment-asset base units per ONE whole share.
 */

export const SHARE_DECIMALS = 0;
export const PAYMENT_DECIMALS = 7;

/** Largest value we accept: fits a signed 64-bit integer (the Postgres BIGINT column type). */
export const MAX_BASE_UNITS = 9_223_372_036_854_775_807n;

export class MoneyError extends Error {
  constructor(
    public readonly code:
      | 'INVALID_AMOUNT'
      | 'TOO_MANY_DECIMALS'
      | 'NEGATIVE_AMOUNT'
      | 'OVERFLOW'
      | 'DIVISION_BY_ZERO',
    message: string,
  ) {
    super(message);
    this.name = 'MoneyError';
  }
}

const DECIMAL_RE = /^(\d+)(?:\.(\d+))?$/;

/** Parse a user-facing decimal string ("12.5") into base units. Strict: no floats, no exponent, no sign. */
export function parseUnits(input: string, decimals: number): bigint {
  const s = input.trim();
  if (s.startsWith('-')) throw new MoneyError('NEGATIVE_AMOUNT', 'Amount must not be negative.');
  const m = DECIMAL_RE.exec(s);
  if (!m) throw new MoneyError('INVALID_AMOUNT', `"${input}" is not a valid decimal amount.`);
  const whole = m[1] as string;
  const frac = m[2] ?? '';
  if (frac.length > decimals) {
    throw new MoneyError(
      'TOO_MANY_DECIMALS',
      `Amount has more than ${decimals} decimal places.`,
    );
  }
  const value = BigInt(whole + frac.padEnd(decimals, '0'));
  if (value > MAX_BASE_UNITS) throw new MoneyError('OVERFLOW', 'Amount is too large.');
  return value;
}

/** Format base units as an exact decimal string with trailing zeros trimmed to `minFraction`. */
export function formatUnits(value: bigint, decimals: number, minFraction = 0): string {
  const negative = value < 0n;
  const abs = negative ? -value : value;
  const base = 10n ** BigInt(decimals);
  const whole = abs / base;
  let frac = decimals === 0 ? '' : (abs % base).toString().padStart(decimals, '0');
  frac = frac.replace(/0+$/, '');
  if (frac.length < minFraction) frac = frac.padEnd(minFraction, '0');
  return `${negative ? '-' : ''}${whole}${frac ? `.${frac}` : ''}`;
}

/** Total payment for `quantity` whole shares at `priceUnits` base units per share. Throws on overflow. */
export function totalCost(quantity: bigint, priceUnits: bigint): bigint {
  if (quantity < 0n || priceUnits < 0n) throw new MoneyError('NEGATIVE_AMOUNT', 'Negative input.');
  const total = quantity * priceUnits;
  if (total > MAX_BASE_UNITS) throw new MoneyError('OVERFLOW', 'Total exceeds supported range.');
  return total;
}

/** Integer division rounding half up (used for display-only derived values such as averages). */
export function divRound(numerator: bigint, denominator: bigint): bigint {
  if (denominator === 0n) throw new MoneyError('DIVISION_BY_ZERO', 'Division by zero.');
  return (numerator * 2n + denominator) / (denominator * 2n);
}

/** Basis points (1% = 100 bps) of an amount, rounded down — used for fee/percentage maths. */
export function bpsOf(amount: bigint, bps: bigint): bigint {
  return (amount * bps) / 10_000n;
}

/** Display formatting only: "1,234.50". Never feed the result back into calculations. */
export function formatDisplay(value: bigint, decimals: number, fractionDigits = 2): string {
  const exact = formatUnits(value, decimals, fractionDigits);
  const [whole = '0', frac = ''] = exact.split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  if (fractionDigits === 0) return grouped;
  const shown = frac.slice(0, fractionDigits).padEnd(fractionDigits, '0');
  return `${grouped}.${shown}`;
}
