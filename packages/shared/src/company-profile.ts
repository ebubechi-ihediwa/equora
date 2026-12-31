/**
 * Extended company profile stored as JSON on Company.profile. Figures are display values (whole USD, thousands where noted);
 * no arithmetic on money is done with them. The seeded demo companies are fictional.
 */
export interface CompanyProfile {
  tagline?: string;
  headquarters?: string;
  employees?: number;
  founders: { name: string; role: string; bio: string }[];
  /** Funding rounds, oldest first. `amountUsd` is whole USD. */
  rounds: { date: string; round: string; amountUsd: number; lead: string }[];
  useOfProceeds: { label: string; pct: number }[];
  metrics: { label: string; value: string; hint?: string }[];
  /** Quarterly revenue in USD thousands, oldest first. */
  revenue: { period: string; usdK: number }[];
  milestones: { date: string; title: string; detail: string }[];
  /** Projects only. Public source repository (https). */
  repoUrl?: string;
  /** Projects only. Licence of the work, e.g. MIT or Apache-2.0. */
  license?: string;
  /** Projects only. What a supporter token is and is not, in the issuer's words. Shown beside the offering. */
  tokenPromise?: string;
}
