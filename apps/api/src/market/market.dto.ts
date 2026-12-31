import { Type } from 'class-transformer';
import { IsDateString, IsIn, IsInt, IsObject, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';

const DECIMAL = /^\d{1,12}(\.\d{1,7})?$/;
const INTEGER = /^[1-9]\d{0,12}$/;

export class CreateCompanyDto {
  @IsString() @MinLength(2) @MaxLength(80) name!: string;
  @IsString() @MinLength(20) @MaxLength(2000) description!: string;
  @IsString() @MinLength(2) @MaxLength(60) sector!: string;
  @IsString() @MinLength(2) @MaxLength(40) stage!: string;
  @IsOptional() @IsString() @MaxLength(200) website?: string;
  @IsOptional() @IsString() @MaxLength(60) ecosystem?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1900) @Max(2100) foundedYear?: number;
  @IsOptional() @Matches(DECIMAL) valuation?: string;
  @IsOptional() @IsIn(['EQUITY', 'COMMODITY', 'PROJECT']) assetClass?: 'EQUITY' | 'COMMODITY' | 'PROJECT';
  /** Projects only. Stellar account (G...) that receives subscription money. */
  @IsOptional() @Matches(/^G[A-Z2-7]{55}$/, { message: 'payoutAddress must be a Stellar public key starting with G' }) payoutAddress?: string;
  @IsOptional() @Matches(/^https:\/\/\S{3,300}$/, { message: 'logoUrl must be an https URL' }) logoUrl?: string;
  /** CompanyProfile (team, rounds, metrics, milestones…). Sanitised server-side. */
  @IsOptional() @IsObject() profile?: Record<string, unknown>;
}

export class UpdateCompanyDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(80) name?: string;
  @IsOptional() @IsString() @MinLength(20) @MaxLength(2000) description?: string;
  @IsOptional() @IsString() @MinLength(2) @MaxLength(60) sector?: string;
  @IsOptional() @IsString() @MinLength(2) @MaxLength(40) stage?: string;
  @IsOptional() @IsString() @MaxLength(200) website?: string;
  @IsOptional() @IsString() @MaxLength(60) ecosystem?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1900) @Max(2100) foundedYear?: number;
  @IsOptional() @Matches(DECIMAL) valuation?: string;
  @IsOptional() @IsIn(['EQUITY', 'COMMODITY', 'PROJECT']) assetClass?: 'EQUITY' | 'COMMODITY' | 'PROJECT';
  /** Projects only. Stellar account (G...) that receives subscription money. */
  @IsOptional() @Matches(/^G[A-Z2-7]{55}$/, { message: 'payoutAddress must be a Stellar public key starting with G' }) payoutAddress?: string;
  @IsOptional() @Matches(/^https:\/\/\S{3,300}$/, { message: 'logoUrl must be an https URL' }) logoUrl?: string;
  @IsOptional() @IsObject() profile?: Record<string, unknown>;
}

export class UpdateOfferingDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(80) name?: string;
  @IsOptional() @Matches(/^[A-Z]{2,6}$/, { message: 'ticker must be 2-6 uppercase letters' }) ticker?: string;
  @IsOptional() @Matches(INTEGER) totalShares?: string;
  @IsOptional() @Matches(DECIMAL) pricePerShare?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(10000) equityBps?: number;
  @IsOptional() @Matches(INTEGER) minimumSubscription?: string;
  @IsOptional() @Matches(INTEGER) maximumSubscription?: string;
  @IsOptional() @IsDateString() startDate?: string;
  @IsOptional() @IsDateString() endDate?: string;
  @IsOptional() @IsString() @MaxLength(500) eligibilityNotes?: string;
}

export class IssuerUpdateDto {
  @IsString() @MinLength(3) @MaxLength(100) title!: string;
  @IsString() @MinLength(10) @MaxLength(600) message!: string;
}

export class CreateOfferingDto {
  @IsUUID() companyId!: string;
  @IsString() @MinLength(2) @MaxLength(80) name!: string;
  @Matches(/^[A-Z]{2,6}$/, { message: 'ticker must be 2-6 uppercase letters' }) ticker!: string;
  @Matches(INTEGER) totalShares!: string;
  @Matches(DECIMAL) pricePerShare!: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(10000) equityBps?: number;
  @IsOptional() @Matches(INTEGER) minimumSubscription?: string;
  @IsOptional() @Matches(INTEGER) maximumSubscription?: string;
  @IsDateString() startDate!: string;
  @IsDateString() endDate!: string;
  @IsOptional() @IsString() @MaxLength(500) eligibilityNotes?: string;
}

export class ReviewDto {
  @IsIn(['APPROVE', 'REJECT']) decision!: 'APPROVE' | 'REJECT';
  @IsOptional() @IsString() @MaxLength(500) note?: string;
}

export class EligibilityReviewDto {
  @IsIn(['APPROVE', 'REJECT', 'SUSPEND']) decision!: 'APPROVE' | 'REJECT' | 'SUSPEND';
  @IsOptional() @IsString() @MaxLength(300) reason?: string;
}

export class ActivateOfferingDto {
  @IsString() @Matches(/^C[A-Z2-7]{55}$/) tokenContractId!: string;
  @IsString() @Matches(/^C[A-Z2-7]{55}$/) offeringContractId!: string;
}

export class RequestEligibilityDto {
  @IsString() @Matches(/^G[A-Z2-7]{55}$/) walletAddress!: string;
}

export class SubscribeDto {
  @IsString() @Matches(/^G[A-Z2-7]{55}$/) walletAddress!: string;
  @Matches(INTEGER) shares!: string;
  @IsString() @MinLength(8) @MaxLength(80) idempotencyKey!: string;
}

export class SubmitSignedDto {
  @IsString() @MinLength(50) @MaxLength(20000) signedXdr!: string;
}

export class StatusQuery {
  @IsOptional() @IsString() @MaxLength(30) status?: string;
}

export class UserStatusDto {
  @IsIn(['ACTIVE', 'SUSPENDED']) status!: 'ACTIVE' | 'SUSPENDED';
  @IsOptional() @IsString() @MaxLength(300) reason?: string;
}

export class PauseOfferingDto {
  @IsIn([true, false]) paused!: boolean;
}

export class AdminListQuery {
  @IsOptional() @IsString() @MaxLength(80) q?: string;
  @IsOptional() @IsString() @MaxLength(30) role?: string;
  @IsOptional() @IsString() @MaxLength(60) action?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(200) take?: number;
}

export class OracleConfigDto {
  /** Feed symbol such as XAU, or empty to clear. */
  @IsString() @Matches(/^([A-Z0-9]{2,12})?$/) symbol!: string;
  /** Feed units per share as a decimal (e.g. 31.1034768 grams per ounce). */
  @IsOptional() @Matches(/^\d{1,6}(\.\d{1,7})?$/) divisor?: string;
}
