/**
 * Stellar Hacks: Full Orbit scoring rubric (DoraHacks, 14-29 Dec 2026).
 *
 * SOURCE: weights come from secondary listings (devgrantsdaily.com), because the official DoraHacks page could not be
 * fetched (HTTP 405). Re-check them on https://dorahacks.io/hackathon/stellar-hacks-full-orbit and edit WEIGHTS if they differ.
 * Each criterion's checks must add up to its weight; run.mjs verifies that.
 */
export const WEIGHTS = { product: 30, innovation: 25, market: 25, quality: 20 };
export const NAMES = { product: 'Working product', innovation: 'Innovation', market: 'Market fit', quality: 'Code quality' };
export const WINDOW = { start: '2026-12-14', end: '2026-12-29' };
export const PRIZES = [3000, 2000, 1500, 1000, 500, 400, 400, 400, 400, 400]; // $10,000 pool, ten places (listing: 3,000 down to 400)
