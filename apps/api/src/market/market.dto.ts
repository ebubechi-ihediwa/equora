import { Type } from 'class-transformer';
import { IsDateString, IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';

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
}

export class UpdateCompanyDto {
  @IsOptional() @IsString() @MinLength(20) @MaxLength(2000) description?: string;
  @IsOptional() @IsString() @MinLength(2) @MaxLength(60) sector?: string;
  @IsOptional() @IsString() @MinLength(2) @MaxLength(40) stage?: string;
  @IsOptional() @IsString() @MaxLength(200) website?: string;
}

export class CreateOfferingDto {
  @IsUUID() companyId!: string;
  @IsString() @MinLength(2) @MaxLength(80) name!: string;
  @Matches(/^[A-Z]{2,6}$/, { message: 'ticker must be 2-6 uppercase letters' }) ticker!: string;
  @Matches(INTEGER) totalShares!: string;
  @Matches(DECIMAL) pricePerShare!: string;
  @Type(() => Number) @IsInt() @Min(1) @Max(10000) equityBps!: number;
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
