import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID, Length, Matches, MaxLength } from 'class-validator';
import { STELLAR_PUBLIC_KEY_RE } from '@equora/shared';

export class AssociateWalletDto {
  @ApiProperty({ example: 'GABC…' }) @IsString() @Matches(STELLAR_PUBLIC_KEY_RE, { message: 'publicKey must be a Stellar public key (G…).' }) publicKey!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(40) walletProvider?: string;
}

export class AssociatePasskeyWalletDto {
  @ApiProperty({ example: 'CABC…' }) @IsString() @Matches(/^C[A-Z2-7]{55}$/, { message: 'contractId must be a Stellar contract address (C…).' }) publicKey!: string;
}

export class VerifyPasskeyWalletDto {
  @ApiProperty() @IsUUID() challengeId!: string;
  @ApiProperty({ description: 'The authorisation entry (base64 XDR) signed with the passkey.' }) @IsString() @Length(100, 20000) signedEntry!: string;
}

export class VerifyWalletDto {
  @ApiProperty() @IsUUID() challengeId!: string;
  @ApiProperty({ description: 'Base64 (or hex) Ed25519 signature returned by the wallet signMessage call.' }) @IsString() @Length(64, 200) signature!: string;
}
