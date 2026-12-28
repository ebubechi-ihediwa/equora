import { Body, Controller, Get, HttpCode, NotFoundException, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { ArrayMaxSize, IsArray, IsString, MaxLength } from 'class-validator';
import { Public, Roles } from '../common/decorators/index.js';
import { AppConfig } from '../config/app-config.service.js';
import { StellarService } from '../stellar/stellar.service.js';

class RelayDto {
  @IsString() @MaxLength(20000) func!: string;
  @IsArray() @ArrayMaxSize(4) @IsString({ each: true }) auth!: string[];
}

/** Experimental passkey smart wallets. Everything here is off unless PASSKEYS_ENABLED=true. */
@ApiTags('passkey')
@Controller('passkey')
export class PasskeyController {
  constructor(private readonly config: AppConfig, private readonly stellar: StellarService) {}

  private get enabled() { return this.config.get('PASSKEYS_ENABLED') === 'true'; }

  /** What the browser needs to create or connect a passkey wallet. */
  @Public() @Get('config')
  cfg() {
    return this.enabled
      ? { enabled: true, accountWasmHash: this.config.get('PASSKEY_ACCOUNT_WASM_HASH'), webauthnVerifierAddress: this.config.get('PASSKEY_VERIFIER_ID') }
      : { enabled: false };
  }

  /** Fee-sponsored deployment of a new passkey wallet. Signed-in investors only, and only the approved account code is accepted. */
  @Roles('INVESTOR') @Throttle({ default: { limit: 5, ttl: 60_000 } }) @HttpCode(200) @Post('relay')
  async relay(@Body() dto: RelayDto) {
    if (!this.enabled) throw new NotFoundException({ code: 'PASSKEYS_DISABLED', message: 'Passkey wallets are not enabled on this server.' });
    const { hash, ledger } = await this.stellar.relayAccountDeployment(dto.func, dto.auth, this.config.get('PASSKEY_ACCOUNT_WASM_HASH'));
    return { success: true, hash, ledger };
  }
}
