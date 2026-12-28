import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import type { AuthUser } from '@equora/shared';
import { CurrentUser } from '../common/decorators/index.js';
import { AssociatePasskeyWalletDto, AssociateWalletDto, VerifyPasskeyWalletDto, VerifyWalletDto } from './dto/wallet.dto.js';
import { WalletsService } from './wallets.service.js';

@ApiTags('wallets') @ApiBearerAuth()
@Controller('wallets')
export class WalletsController {
  constructor(private readonly wallets: WalletsService) {}

  @Throttle({ default: { limit: 10, ttl: 60_000 } }) @HttpCode(200) @Post('associate')
  associate(@CurrentUser() user: AuthUser, @Body() dto: AssociateWalletDto) {
    return this.wallets.associate(user.id, dto);
  }

  @Throttle({ default: { limit: 10, ttl: 60_000 } }) @HttpCode(200) @Post('verify')
  verify(@CurrentUser() user: AuthUser, @Body() dto: VerifyWalletDto, @Req() req: Request) {
    return this.wallets.verify(user.id, dto, req.ip);
  }

  @Throttle({ default: { limit: 10, ttl: 60_000 } }) @HttpCode(200) @Post('passkey/associate')
  associatePasskey(@CurrentUser() user: AuthUser, @Body() dto: AssociatePasskeyWalletDto) { return this.wallets.associatePasskey(user.id, dto); }

  @Throttle({ default: { limit: 10, ttl: 60_000 } }) @HttpCode(200) @Post('passkey/verify')
  verifyPasskey(@CurrentUser() user: AuthUser, @Body() dto: VerifyPasskeyWalletDto, @Req() req: Request) { return this.wallets.verifyPasskey(user.id, dto, req.ip); }

  @Get() list(@CurrentUser() user: AuthUser) { return this.wallets.list(user.id); }

  @Get(':id/balances')
  balances(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) { return this.wallets.balances(user.id, id); }

  @Get(':id/account')
  account(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) { return this.wallets.account(user.id, id); }

  @Throttle({ default: { limit: 5, ttl: 60_000 } }) @HttpCode(200) @Post(':id/fund')
  fund(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) { return this.wallets.fund(user.id, id); }

  @HttpCode(204) @Delete(':id')
  async remove(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string): Promise<void> { await this.wallets.remove(user.id, id); }
}
