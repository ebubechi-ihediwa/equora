import { EXCHANGE_CONTRACT_ID, expertContract } from '@/features/landing/chain';

export interface NavItem { label: string; hint: string; href: string; external?: boolean }
export interface NavMenu { label: string; items: NavItem[] }

/** Every link points at something that exists today; nothing is marked "coming soon". */
export const NAV_MENUS: NavMenu[] = [
  { label: 'Product', items: [
    { label: 'Primary offerings', hint: 'Subscribe to company equity', href: '/companies' },
    { label: 'Secondary markets', hint: 'Live order books', href: '/markets' },
    { label: 'Settlement', hint: 'Atomic, signed by both parties', href: '/#how' },
    { label: 'Portfolio', hint: 'Balances read from the ledger', href: '/portfolio' },
  ] },
  { label: 'Solutions', items: [
    { label: 'Investors', hint: 'Subscribe, then trade', href: '/register' },
    { label: 'Issuers', hint: 'List your company', href: '/register?role=ISSUER' },
    { label: 'Reviewers', hint: 'Approve companies and investors', href: '/#trust' },
  ] },
  { label: 'Developers', items: [
    { label: 'Smart contracts', hint: 'Token, offering and exchange', href: '/#contracts' },
    { label: 'Verify on the ledger', hint: 'Check a settled trade', href: '/#verify' },
    { label: 'Exchange on Stellar Expert', hint: 'Public Testnet contract', href: expertContract(EXCHANGE_CONTRACT_ID), external: true },
  ] },
  { label: 'Resources', items: [
    { label: 'How it works', hint: 'Five steps from subscribe to settle', href: '/#how' },
    { label: 'Security', hint: 'Custody and contract rules', href: '/#trust' },
    { label: 'Demo asset model', hint: 'What DUSD and the tokens are', href: '/#trust' },
  ] },
];
