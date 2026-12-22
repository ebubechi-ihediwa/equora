import { IsIn, IsString, Matches, MaxLength, MinLength, IsUUID } from 'class-validator';

export class CreateOrderDto {
  @IsUUID() offeringId!: string;
  @IsIn(['BUY', 'SELL']) side!: 'BUY' | 'SELL';
  @Matches(/^[1-9]\d{0,9}$/) quantity!: string;
  @Matches(/^\d{1,9}(\.\d{1,7})?$/) limitPrice!: string;
  @Matches(/^G[A-Z2-7]{55}$/) walletAddress!: string;
  @IsString() @MinLength(8) @MaxLength(80) idempotencyKey!: string;
}

export class SignatureDto {
  /** Base64 Ed25519 signature returned by the wallet's signAuthEntry. */
  @IsString() @MinLength(80) @MaxLength(200) signature!: string;
}
