/** One place for the facts that search engines, link previews and the web manifest all repeat. */
export const SITE = {
  name: 'Equora',
  tagline: 'The Web3 Equity Exchange',
  title: 'Equora — Tokenised equity on Stellar',
  description: 'Subscribe to equity offerings and trade tokenised shares from your own Stellar wallet. A non-custodial Testnet demo: no real money, no real securities.',
  /** Public origin, used to build absolute links for previews and the sitemap. Set NEXT_PUBLIC_SITE_URL in production. */
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, ''),
  keywords: ['tokenised equity', 'equity tokens', 'Stellar', 'Soroban', 'Web3 equity exchange', 'startup investing', 'secondary market', 'non-custodial', 'Stellar Testnet'],
} as const;
