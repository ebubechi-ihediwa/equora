/** Domain enums mirrored from the Prisma schema. Kept as string unions so web and api share one vocabulary. */
export const ROLES = ['INVESTOR', 'ISSUER', 'ADMIN'] as const;
export type Role = (typeof ROLES)[number];
/** Roles a user may choose at public registration. ADMIN is never self-assignable. */
export const SELF_REGISTRABLE_ROLES = ['INVESTOR', 'ISSUER'] as const satisfies readonly Role[];

export const COMPANY_STATUSES = ['DRAFT', 'PENDING_REVIEW', 'APPROVED', 'REJECTED', 'SUSPENDED'] as const;
export type CompanyStatus = (typeof COMPANY_STATUSES)[number];

export const OFFERING_STATUSES = [
  'DRAFT', 'PENDING_REVIEW', 'APPROVED', 'OPEN', 'FULLY_SUBSCRIBED', 'CLOSED', 'PAUSED', 'REJECTED',
] as const;
export type OfferingStatus = (typeof OFFERING_STATUSES)[number];

export const TX_STATUSES = ['PREPARED', 'AWAITING_SIGNATURE', 'SUBMITTED', 'CONFIRMED', 'FAILED', 'EXPIRED'] as const;
export type TxStatus = (typeof TX_STATUSES)[number];

export const ORDER_STATUSES = [
  'OPEN', 'PARTIALLY_FILLED', 'FILLED', 'CANCELLED', 'REJECTED', 'EXPIRED', 'SETTLEMENT_PENDING',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const TRADE_STATUSES = ['MATCHED', 'SETTLEMENT_PENDING', 'SETTLED', 'FAILED'] as const;
export type TradeStatus = (typeof TRADE_STATUSES)[number];

/** Uniform API envelope (Architecture §6.11). */
export interface ApiSuccess<T> { success: true; data: T }
export interface ApiErrorBody {
  success: false;
  error: { code: string; message: string; details?: unknown; correlationId?: string };
}
export type ApiResponse<T> = ApiSuccess<T> | ApiErrorBody;

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  roles: Role[];
}
export interface WalletDto {
  id: string;
  publicKey: string;
  network: string;
  walletProvider: string | null;
  isVerified: boolean;
  createdAt: string;
}

export const ASSET_CLASSES = ['EQUITY', 'COMMODITY', 'PROJECT'] as const;
export type AssetClass = (typeof ASSET_CLASSES)[number];

/** The words used for a listed token. Equity says company, shares and valuation; a commodity token says asset, tokens and total value. */
export interface AssetWords {
  entity: string; entities: string; unit: string; units: string; priceLabel: string; offered: string; offerings: string; tokenKind: string;
  valuation: string; showStage: boolean; showFounded: boolean; aboutFacts: string; demoNote: string;
  /** Whether the offering states a percentage of the entity on offer. Supporter tokens give no ownership, so they say none. */
  showEquityPct: boolean;
}
const WORDS: Record<AssetClass, AssetWords> = {
  EQUITY: {
    entity: 'Company', entities: 'Companies', unit: 'share', units: 'shares', priceLabel: 'Price / share', offered: 'Equity offered', offerings: 'Equity offerings', tokenKind: 'Equity token',
    valuation: 'Valuation', showStage: true, showFounded: true, aboutFacts: 'Company facts', demoNote: 'Companies are fictional and tokens have no monetary value.', showEquityPct: true,
  },
  COMMODITY: {
    entity: 'Asset', entities: 'Assets', unit: 'token', units: 'tokens', priceLabel: 'Price / token', offered: 'Supply offered', offerings: 'Token offerings', tokenKind: 'Commodity token',
    valuation: 'Total value', showStage: false, showFounded: false, aboutFacts: 'Asset facts', demoNote: 'This asset is a demo and the token has no monetary value.', showEquityPct: true,
  },
  PROJECT: {
    entity: 'Project', entities: 'Projects', unit: 'token', units: 'tokens', priceLabel: 'Price / token', offered: 'Supply offered', offerings: 'Supporter offerings', tokenKind: 'Supporter token',
    valuation: 'Funding goal', showStage: false, showFounded: false, aboutFacts: 'Project facts', showEquityPct: false,
    demoNote: 'Supporter tokens back a project. They are not equity, give no ownership or financial return, and have no monetary value on Testnet.',
  },
};
const classOf = (c: string | null | undefined): AssetClass => (c === 'COMMODITY' || c === 'PROJECT' ? c : 'EQUITY');
/** Anything that is not recognised reads as equity, the original and default meaning. */
export const assetWords = (c: string | null | undefined): AssetWords => WORDS[classOf(c)];

const MIXED: AssetWords = {
  entity: 'Asset', entities: 'Assets', unit: 'unit', units: 'units', priceLabel: 'Price / unit', offered: 'Supply offered', offerings: 'Offerings', tokenKind: 'Token',
  valuation: 'Value', showStage: false, showFounded: false, aboutFacts: 'Facts', demoNote: 'These are demo tokens with no monetary value.', showEquityPct: false,
};
/** One set of words for a list that may mix classes: a single class keeps its own words, a mix gets neutral ones, and an empty list reads as equity. */
export const assetWordsFor = (classes: (string | null | undefined)[]): AssetWords => {
  const kinds = new Set(classes.map(classOf));
  return kinds.size === 0 ? assetWords('EQUITY') : kinds.size === 1 ? assetWords([...kinds][0]) : MIXED;
};
