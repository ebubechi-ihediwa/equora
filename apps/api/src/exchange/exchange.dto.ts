import { IsIn, IsString, Matches, MaxLength, MinLength, IsUUID } from 'class-validator';

export class CreateOrderDto {
  @IsUUID() offeringId!: string;
  @IsIn(['BUY', 'SELL']) side!: 'BUY' | 'SELL';
  @Matches(/^[1-9]\d{0,9}$/) quantity!: string;
  @Matches(/^\d{1,9}(\.\d{1,7})?$/) limitPrice!: string;
  @Matches(/^[GC][A-Z2-7]{55}$/) walletAddress!: string;
  @IsString() @MinLength(8) @MaxLength(80) idempotencyKey!: string;
}

export class SignatureDto {
  /** Base64 Ed25519 signature from the wallet's signAuthEntry, or the whole signed authorisation entry (base64 XDR) for a passkey wallet. */
  @IsString() @MinLength(80) @MaxLength(20000) signature!: string;
}
