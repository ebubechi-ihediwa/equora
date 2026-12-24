import { BadRequestException, Body, Controller, Get, NotFoundException, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '@equora/shared';
import { CurrentUser, Roles } from '../common/decorators/index.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { AuditService } from '../audit/audit.service.js';
import { PrismaService } from '../database/prisma.service.js';
import { StellarService } from '../stellar/stellar.service.js';
import { EligibilityService } from './eligibility.service.js';
import { ActivateOfferingDto, EligibilityReviewDto, ReviewDto, StatusQuery } from './market.dto.js';

@ApiTags('admin') @ApiBearerAuth()
@Roles('ADMIN')
@Controller('admin')
export class AdminController {
  constructor(
    private readonly prisma: PrismaService, private readonly audit: AuditService,
    private readonly stellar: StellarService, private readonly elig: EligibilityService, private readonly notifications: NotificationsService,
  ) {}

  @Get('companies')
  companies(@Query() q: StatusQuery) {
    return this.prisma.company.findMany({ where: q.status ? { status: q.status as 'PENDING_REVIEW' } : {}, orderBy: { createdAt: 'desc' }, take: 100 });
  }

  @Post('companies/:id/review')
  async reviewCompany(@CurrentUser() admin: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ReviewDto) {
    const c = await this.prisma.company.findUnique({ where: { id } });
    if (!c) throw new NotFoundException({ code: 'COMPANY_NOT_FOUND', message: 'Company not found.' });
    if (c.status !== 'PENDING_REVIEW') throw new BadRequestException({ code: 'INVALID_STATE', message: `Only companies pending review can be reviewed (is ${c.status}).` });
    const status = dto.decision === 'APPROVE' ? 'APPROVED' : 'REJECTED';
    const r = await this.prisma.company.update({ where: { id }, data: { status, reviewNote: dto.note ?? null } });
    await this.audit.record({ actorId: admin.id, action: `company.${status.toLowerCase()}`, entityType: 'company', entityId: id, metadata: { note: dto.note ?? null } });
    const members = await this.prisma.companyMember.findMany({ where: { companyId: id }, select: { userId: true } });
    await this.notifications.notifyMany(members.map((m) => m.userId), { type: `COMPANY_${status}`, title: status === 'APPROVED' ? 'Company approved' : 'Company needs changes', message: status === 'APPROVED' ? `${r.name} was approved. You can now submit an offering.` : `${r.name} was not approved${dto.note ? `: ${dto.note}` : '.'}`, link: '/issuer/overview' });
    return r;
  }

  @Get('offerings')
  offerings(@Query() q: StatusQuery) {
    return this.prisma.equityOffering.findMany({ where: q.status ? { status: q.status as 'PENDING_REVIEW' } : {}, include: { company: true }, orderBy: { createdAt: 'desc' }, take: 100 });
  }

  @Post('offerings/:id/review')
  async reviewOffering(@CurrentUser() admin: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ReviewDto) {
    const o = await this.prisma.equityOffering.findUnique({ where: { id } });
    if (!o) throw new NotFoundException({ code: 'OFFERING_NOT_FOUND', message: 'Offering not found.' });
    if (o.status !== 'PENDING_REVIEW') throw new BadRequestException({ code: 'INVALID_STATE', message: `Only offerings pending review can be reviewed (is ${o.status}).` });
    const status = dto.decision === 'APPROVE' ? 'APPROVED' : 'REJECTED';
    const r = await this.prisma.equityOffering.update({ where: { id }, data: { status, reviewNote: dto.note ?? null } });
    await this.audit.record({ actorId: admin.id, action: `offering.${status.toLowerCase()}`, entityType: 'offering', entityId: id, metadata: { note: dto.note ?? null } });
    const company = await this.prisma.company.findUnique({ where: { id: o.companyId }, select: { name: true, members: { select: { userId: true } } } });
    await this.notifications.notifyMany((company?.members ?? []).map((m) => m.userId), { type: `OFFERING_${status}`, title: status === 'APPROVED' ? 'Offering approved' : 'Offering needs changes', message: status === 'APPROVED' ? `${o.ticker} was approved. Deploy the contracts and register them to open it.` : `${o.ticker} was not approved${dto.note ? `: ${dto.note}` : '.'}`, link: '/issuer/overview' });
    return r;
  }

  /**
   * Opens an approved offering for subscription ONLY after the deployed contracts are verified against the
   * reviewed terms: token, payment asset, price and share count must match on-chain. Chain is authoritative.
   */
  @Post('offerings/:id/activate')
  async activate(@CurrentUser() admin: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ActivateOfferingDto) {
    const o = await this.prisma.equityOffering.findUnique({ where: { id } });
    if (!o) throw new NotFoundException({ code: 'OFFERING_NOT_FOUND', message: 'Offering not found.' });
    if (o.status !== 'APPROVED') throw new BadRequestException({ code: 'INVALID_STATE', message: 'Only an approved offering can be activated.' });
    const cfg = await this.stellar.read<Record<string, unknown>>(dto.offeringContractId, 'config');
    const mismatches: string[] = [];
    if (cfg.equity_token !== dto.tokenContractId) mismatches.push('equity token');
    if (cfg.payment_token !== this.stellar.paymentAssetId) mismatches.push('payment asset');
    if (BigInt(cfg.price_per_share as bigint) !== o.pricePerShare) mismatches.push('price per share');
    if (BigInt(cfg.total_shares as bigint) !== o.totalShares) mismatches.push('total shares');
    if (mismatches.length) throw new BadRequestException({ code: 'CONTRACT_MISMATCH', message: `On-chain offering does not match the reviewed terms: ${mismatches.join(', ')}.` });
    const open = Boolean(await this.stellar.read<boolean>(dto.offeringContractId, 'is_open'));
    if (!open) throw new BadRequestException({ code: 'CONTRACT_NOT_OPEN', message: 'The offering contract has not been opened on-chain.' });
    const remaining = BigInt(await this.stellar.read<bigint>(dto.offeringContractId, 'remaining'));
    const r = await this.prisma.equityOffering.update({
      where: { id }, data: { status: 'OPEN', tokenContractId: dto.tokenContractId, offeringContractId: dto.offeringContractId, availableShares: remaining },
    });
    await this.audit.record({ actorId: admin.id, action: 'offering.activate', entityType: 'offering', entityId: id, metadata: { ...dto } });
    return r;
  }

  @Get('eligibility')
  eligibility(@Query() q: StatusQuery) {
    return this.prisma.investorEligibility.findMany({
      where: q.status ? { eligibilityStatus: q.status as 'PENDING' } : {}, include: { user: { select: { email: true, displayName: true } } },
      orderBy: { createdAt: 'desc' }, take: 100,
    });
  }

  @Post('eligibility/:id/review')
  async reviewEligibility(@CurrentUser() admin: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: EligibilityReviewDto) {
    const e = await this.prisma.investorEligibility.findUnique({ where: { id } });
    if (!e) throw new NotFoundException({ code: 'ELIGIBILITY_NOT_FOUND', message: 'Eligibility record not found.' });
    const status = dto.decision === 'APPROVE' ? 'APPROVED' : dto.decision === 'REJECT' ? 'REJECTED' : 'SUSPENDED';
    const r = await this.prisma.investorEligibility.update({
      where: { id }, data: { eligibilityStatus: status, reason: dto.reason ?? null, approvedById: admin.id, onChainSyncedAt: null },
    });
    await this.audit.record({ actorId: admin.id, action: `eligibility.${status.toLowerCase()}`, entityType: 'eligibility', entityId: id, metadata: { wallet: e.walletAddress } });
    const synced = await this.elig.syncAll(e, status === 'APPROVED');
    await this.notifications.notify(e.userId, { type: `ELIGIBILITY_${status}`, title: status === 'APPROVED' ? 'You are approved to invest' : status === 'REJECTED' ? 'Eligibility request declined' : 'Eligibility suspended', message: status === 'APPROVED' ? 'Your wallet is approved. You can now subscribe to offerings and trade.' : `Your eligibility was ${status.toLowerCase()}${dto.reason ? `: ${dto.reason}` : '.'}`, link: '/overview' });
    return { ...r, onChainSynced: synced };
  }
}
