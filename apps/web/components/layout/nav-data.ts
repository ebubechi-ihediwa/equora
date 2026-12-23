import { EXCHANGE_CONTRACT_ID, expertContract, expertTx, SAMPLE_SETTLEMENT_HASH } from '@/features/landing/chain';

export interface NavItem { label: string; hint: string; href: string; external?: boolean }
export interface NavGroup { label: string; items: NavItem[] }
export type NavAside =
  | { kind: 'card'; eyebrow: string; title: string; body: string; cta: string; href: string; external?: boolean }
  | { kind: 'code'; eyebrow: string; value: string; copyLabel: string; title: string; body: string; href: string; external?: boolean };
export interface NavMenu { label: string; groups: NavGroup[]; aside: NavAside; footer: { label: string; href: string } }

/** Every link points at something that exists today; nothing is marked "coming soon". */
export const NAV_MENUS: NavMenu[] = [
  { label: 'Product',
    groups: [
      { label: 'Primary market', items: [
        { label: 'Company profiles', hint: 'Browse fictional companies', href: '/companies' },
        { label: 'Equity offerings', hint: 'Fixed-price subscriptions', href: '/#product' },
        { label: 'Eligibility checks', hint: 'Reviewed, enforced on-chain', href: '/#trust' },
      ] },
      { label: 'Secondary market', items: [
        { label: 'Order book', hint: 'Live bids and asks', href: '/markets' },
        { label: 'Limit orders', hint: 'Price-time priority matching', href: '/#product' },
        { label: 'Trade tape', hint: 'Settled trades only', href: '/markets' },
      ] },
      { label: 'Settlement', items: [
        { label: 'Atomic settlement', hint: 'One call swaps both sides', href: '/#how' },
        { label: 'Two-party signing', hint: 'Each wallet signs its own part', href: '/#trust' },
        { label: 'Verify on the ledger', hint: 'Check a settled trade', href: '/#verify' },
      ] },
      { label: 'Your account', items: [
        { label: 'Portfolio', hint: 'Balances read from the ledger', href: '/portfolio' },
        { label: 'Activity', hint: 'Orders, trades and transactions', href: '/activity' },
        { label: 'Demo funds', hint: 'Get free DUSD to try it', href: '/overview' },
      ] },
    ],
    aside: { kind: 'card', eyebrow: 'The demo asset model', title: 'Real mechanics, demonstration assets', body: 'Equity tokens are for fictional companies. DUSD is a free demo dollar, not USDC.', cta: 'Read more', href: '/#trust' },
    footer: { label: 'See the full lifecycle', href: '/#how' } },
  { label: 'Solutions',
    groups: [
      { label: 'By role', items: [
        { label: 'Investors', hint: 'Subscribe, then trade', href: '/register' },
        { label: 'Issuers', hint: 'List your company', href: '/register?role=ISSUER' },
        { label: 'Reviewers', hint: 'Approve companies and investors', href: '/#trust' },
      ] },
      { label: 'By need', items: [
        { label: 'Raise capital', hint: 'Submit an equity offering', href: '/register?role=ISSUER' },
        { label: 'Own equity', hint: 'Hold shares in your own wallet', href: '/companies' },
        { label: 'Trade shares', hint: 'Limit orders, settled on-chain', href: '/markets' },
      ] },
    ],
    aside: { kind: 'card', eyebrow: 'Get started', title: 'Try the whole lifecycle on Testnet', body: 'Open an account, connect a wallet, subscribe, trade and verify it on the ledger.', cta: 'Create an account', href: '/register' },
    footer: { label: 'Explore companies', href: '/companies' } },
  { label: 'Developers',
    groups: [
      { label: 'Get started', items: [
        { label: 'Smart contracts', hint: 'Token, offering and exchange', href: '/#contracts' },
        { label: 'Verify on the ledger', hint: 'Check a settled trade', href: '/#verify' },
        { label: 'How settlement works', hint: 'Five steps, end to end', href: '/#how' },
      ] },
      { label: 'Contracts', items: [
        { label: 'Equity token', hint: 'SEP-41 with an allowlist', href: '/#contracts' },
        { label: 'Offering', hint: 'Fixed-price primary sale', href: '/#contracts' },
        { label: 'Exchange', hint: 'Atomic two-party settlement', href: '/#contracts' },
      ] },
      { label: 'Tools', items: [
        { label: 'Stellar Expert', hint: 'Explore Testnet contracts', href: expertContract(EXCHANGE_CONTRACT_ID), external: true },
        { label: 'Friendbot', hint: 'Fund a Testnet account', href: 'https://friendbot.stellar.org', external: true },
        { label: 'Stellar Laboratory', hint: 'Build and inspect transactions', href: 'https://lab.stellar.org', external: true },
      ] },
    ],
    aside: { kind: 'code', eyebrow: 'Exchange contract · Testnet', value: EXCHANGE_CONTRACT_ID, copyLabel: 'Copy exchange contract ID', title: 'Public and admin-free', body: 'Settles each trade ID once.', href: expertContract(EXCHANGE_CONTRACT_ID), external: true },
    footer: { label: 'Read the contracts', href: '/#contracts' } },
  { label: 'Resources',
    groups: [
      { label: 'Learn', items: [
        { label: 'How it works', hint: 'Subscribe to settle in five steps', href: '/#how' },
        { label: 'Security', hint: 'Custody and contract rules', href: '/#trust' },
        { label: 'Demo asset model', hint: 'What DUSD and the tokens are', href: '/#trust' },
      ] },
      { label: 'Explore', items: [
        { label: 'Companies', hint: 'Fictional demo issuers', href: '/companies' },
        { label: 'Markets', hint: 'Order books per offering', href: '/markets' },
        { label: 'Verify a trade', hint: 'See it on Stellar Expert', href: '/#verify' },
      ] },
      { label: 'Account', items: [
        { label: 'Sign in', hint: 'Return to your account', href: '/login' },
        { label: 'Get started', hint: 'Create an account', href: '/register' },
        { label: 'List your company', hint: 'Become an issuer', href: '/register?role=ISSUER' },
      ] },
    ],
    aside: { kind: 'card', eyebrow: 'On the ledger', title: 'A real settled test trade', body: 'Buyer and seller signed; the contract swapped DUSD for shares in one transaction.', cta: 'See it on Stellar Expert', href: expertTx(SAMPLE_SETTLEMENT_HASH), external: true },
    footer: { label: 'Back to the overview', href: '/' } },
];
