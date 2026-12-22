import { formatDisplay, formatUnits, PAYMENT_DECIMALS } from '@equora/shared';

/** Strings from the API are base units. Formatting is exact (bigint); no floating point anywhere. */
export const dusd = (v: string | bigint, digits = 2) => `${formatDisplay(BigInt(v), PAYMENT_DECIMALS, digits)} DUSD`;
export const shares = (v: string | bigint) => BigInt(v).toLocaleString('en-US');
export const dusdExact = (v: string | bigint) => formatUnits(BigInt(v), PAYMENT_DECIMALS);
export const pct = (bps: number) => `${Math.floor(bps / 100)}.${String(bps % 100).padStart(2, "0")}%`;
export const date = (s: string) => new Date(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
export const stellarExpert = (hash: string) => `https://stellar.expert/explorer/testnet/tx/${hash}`;
export const isTerminal = (s: string) => ['CONFIRMED', 'FAILED', 'EXPIRED'].includes(s);
