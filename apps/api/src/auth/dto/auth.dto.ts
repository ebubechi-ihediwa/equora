import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsIn, IsString, Length, MaxLength, MinLength } from 'class-validator';
import { SELF_REGISTRABLE_ROLES } from '@equora/shared';

const lower = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim().toLowerCase() : value);

export class RegisterDto {
  @ApiProperty() @Transform(lower) @IsEmail() @MaxLength(254) email!: string;
  @ApiProperty({ minLength: 10 }) @IsString() @MinLength(10, { message: 'Password must be at least 10 characters.' }) @MaxLength(128) password!: string;
  @ApiProperty() @IsString() @Length(2, 80) displayName!: string;
  /** ADMIN is rejected by validation: it can only be granted by a privileged procedure. */
  @ApiProperty({ enum: SELF_REGISTRABLE_ROLES }) @IsIn(SELF_REGISTRABLE_ROLES as readonly string[]) role!: 'INVESTOR' | 'ISSUER';
}

export class LoginDto {
  @ApiProperty() @Transform(lower) @IsEmail() email!: string;
  @ApiProperty() @IsString() @MaxLength(128) password!: string;
}
