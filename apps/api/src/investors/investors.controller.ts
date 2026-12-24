import { Body, Controller, ForbiddenException, Get, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '@equora/shared';
import { CurrentUser, Roles } from '../common/decorators/index.js';
import { RequestEligibilityDto } from '../market/market.dto.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { PrismaService } from '../database/prisma.service.js';

/** M1 foundation: an investor can read their own demo-eligibility records. Admin management arrives in M2. */
@ApiTags('investors') @ApiBearerAuth()
@Controller('investors')
export class InvestorsController {
  constructor(private readonly prisma: PrismaService, private readonly notifications: NotificationsService) {}

  @Roles('INVESTOR') @Get('eligibility')
  mine(@CurrentUser() user: AuthUser) {
    return this.prisma.investorEligibility.findMany({
      where: { userId: user.id },
      select: { id: true, walletAddress: true, eligibilityStatus: true, reason: true, onChainSyncedAt: true, updatedAt: true },
    });
  }

  /** Investor asks to be treated as an eligible demo investor for a wallet they have proven they control. An admin decides. */
  @Roles('INVESTOR') @Post('eligibility')
  async request(@CurrentUser() user: AuthUser, @Body() dto: RequestEligibilityDto) {
    const w = await this.prisma.wallet.findFirst({ where: { userId: user.id, publicKey: dto.walletAddress, isVerified: true } });
    if (!w) throw new ForbiddenException({ code: 'WALLET_NOT_VERIFIED', message: 'Verify this wallet before requesting eligibility.' });
    const existing = await this.prisma.investorEligibility.findUnique({ where: { walletAddress: dto.walletAddress } });
    if (existing) return existing;
    const created = await this.prisma.investorEligibility.create({ data: { userId: user.id, walletAddress: dto.walletAddress } });
    await this.notifications.notifyAdmins({ type: 'ELIGIBILITY_REQUESTED', title: 'Investor awaiting approval', message: `${user.displayName} requested eligibility for wallet ${dto.walletAddress.slice(0, 6)}…${dto.walletAddress.slice(-4)}.`, link: '/admin/overview' });
    return created;
  }
}
