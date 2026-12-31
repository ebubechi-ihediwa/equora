/**
 * Stellar Hacks: Full Orbit scoring rubric (DoraHacks, 14 Dec 2026 to 1 Jan 2027, deadline extended).
 *
 * SOURCE: the official hackathon text. Judges score out of 100 on four questions, "what actually runs counts for more than
 * what's claimed", only work done during the hackathon is scored, anything the judges cannot confirm counts as not done,
 * and ties go to the higher Working product score. Each criterion's checks in run.mjs must add up to its weight.
 */
export const WEIGHTS = { product: 30, innovation: 25, market: 25, quality: 20 };
export const NAMES = { product: 'Working product', innovation: 'Innovation', market: 'Market fit', quality: 'Code quality' };
export const QUESTIONS = {
  product: 'Does it build, run and do what your README says?',
  innovation: 'Is this new for Stellar, or a real twist on a known idea?',
  market: 'Who is it for, and would they actually use it?',
  quality: 'Would another developer trust it and build on it?',
};
export const WINDOW = { start: '2026-12-14', end: '2027-01-01' };
export const PRIZES = [3000, 2000, 1250, 1000, 750, 400, 400, 400, 400, 400]; // $10,000 in XLM to the top ten
