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
