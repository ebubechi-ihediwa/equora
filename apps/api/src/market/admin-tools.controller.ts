import { BadRequestException, Body, Controller, ForbiddenException, Get, NotFoundException, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '@equora/shared';
import { CurrentUser, Roles } from '../common/decorators/index.js';
import { AuditService } from '../audit/audit.service.js';
import { AppConfig } from '../config/app-config.service.js';
import { PrismaService } from '../database/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { StellarService } from '../stellar/stellar.service.js';
import { AdminListQuery, OracleConfigDto, PauseOfferingDto, UserStatusDto } from './market.dto.js';
import { OfferingDeployerService } from './offering-deployer.service.js';
import { EventIndexerService } from './event-indexer.service.js';
import { PriceReferenceService } from './price-reference.service.js';

const DAY = 86_400_000;

/** Admin operations tools: dashboard, user management, audit trail, system status and offering pause. Every change is audited. */
@ApiTags('admin') @ApiBearerAuth()
@Roles('ADMIN')
@Controller('admin')
export class AdminToolsController {
  constructor(
    private readonly prisma: PrismaService, private readonly audit: AuditService, private readonly stellar: StellarService,
    private readonly notifications: NotificationsService, private readonly deployer: OfferingDeployerService, private readonly config: AppConfig,
    private readonly indexer: EventIndexerService, private readonly prices: PriceReferenceService,
  ) {}

  @Get('dashboard')
  async dashboard() {
    const since = new Date(Date.now() - DAY); const week = new Date(Date.now() - 7 * DAY);
    const [companies, offerings, eligibility, openOfferings, awaitingDeploy, users, roles, suspended, confirmed, trades, failedTrades, deployFailures, activity] = await Promise.all([
      this.prisma.company.findMany({ where: { status: 'PENDING_REVIEW' }, select: { id: true, name: true, submittedAt: true, createdAt: true }, orderBy: { submittedAt: 'asc' }, take: 5 }),
      this.prisma.equityOffering.findMany({ where: { status: 'PENDING_REVIEW' }, select: { id: true, ticker: true, name: true, updatedAt: true }, orderBy: { updatedAt: 'asc' }, take: 5 }),
      this.prisma.investorEligibility.findMany({ where: { eligibilityStatus: 'PENDING' }, select: { id: true, createdAt: true, user: { select: { displayName: true } } }, orderBy: { createdAt: 'asc' }, take: 5 }),
      this.prisma.equityOffering.count({ where: { status: { in: ['OPEN', 'FULLY_SUBSCRIBED'] } } }),
      this.prisma.equityOffering.count({ where: { status: 'APPROVED' } }),
      this.prisma.user.count(),
      this.prisma.userRole.groupBy({ by: ['role'], _count: { _all: true } }),
      this.prisma.user.count({ where: { status: 'SUSPENDED' } }),
      this.prisma.subscription.aggregate({ where: { status: 'CONFIRMED' }, _sum: { totalAmount: true }, _count: { _all: true } }),
      this.prisma.trade.findMany({ where: { status: 'SETTLED', createdAt: { gte: since } }, select: { totalAmount: true } }),
      this.prisma.trade.count({ where: { status: 'FAILED', createdAt: { gte: since } } }),
      this.prisma.auditLog.count({ where: { action: 'offering.deploy_failed', createdAt: { gte: week } } }),
      this.prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 12, include: { actor: { select: { displayName: true } } } }),
    ]);
    const pendingCompanies = await this.prisma.company.count({ where: { status: 'PENDING_REVIEW' } });
    const pendingOfferings = await this.prisma.equityOffering.count({ where: { status: 'PENDING_REVIEW' } });
    const pendingEligibility = await this.prisma.investorEligibility.count({ where: { eligibilityStatus: 'PENDING' } });
    return {
      queue: {
        companies: pendingCompanies, offerings: pendingOfferings, eligibility: pendingEligibility, awaitingDeploy,
        oldest: [
          ...companies.map((c) => ({ kind: 'COMPANY', id: c.id, label: c.name, since: c.submittedAt ?? c.createdAt })),
          ...offerings.map((o) => ({ kind: 'OFFERING', id: o.id, label: `${o.ticker} · ${o.name}`, since: o.updatedAt })),
          ...eligibility.map((e) => ({ kind: 'ELIGIBILITY', id: e.id, label: e.user.displayName, since: e.createdAt })),
        ].sort((a, b) => +a.since - +b.since).slice(0, 6),
      },
      platform: {
        users, suspended, openOfferings, byRole: Object.fromEntries(roles.map((r) => [r.role, r._count._all])),
        subscriptionsConfirmed: confirmed._count._all, raised: (confirmed._sum.totalAmount ?? 0n).toString(),
        trades24h: trades.length, volume24h: trades.reduce((a, t) => a + t.totalAmount, 0n).toString(), failedTrades24h: failedTrades, deployFailures7d: deployFailures,
      },
      activity: activity.map((a) => ({ id: a.id, at: a.createdAt, action: a.action, entityType: a.entityType, entityId: a.entityId, actor: a.actor?.displayName ?? 'System' })),
    };
  }

  @Get('users')
  async users(@Query() q: AdminListQuery) {
    const rows = await this.prisma.user.findMany({
      where: {
        ...(q.q ? { OR: [{ email: { contains: q.q, mode: 'insensitive' } }, { displayName: { contains: q.q, mode: 'insensitive' } }] } : {}),
        ...(q.role ? { roles: { some: { role: q.role as 'INVESTOR' } } } : {}),
      },
      include: { roles: true, wallets: { select: { publicKey: true, isVerified: true } }, companyMembers: { select: { company: { select: { name: true } } } } },
      orderBy: { createdAt: 'desc' }, take: q.take ?? 100,
    });
    const eligs = rows.length ? await this.prisma.investorEligibility.findMany({ where: { userId: { in: rows.map((u) => u.id) } }, select: { userId: true, eligibilityStatus: true } }) : [];
    return rows.map((u) => ({
      id: u.id, email: u.email, displayName: u.displayName, status: u.status, createdAt: u.createdAt, roles: u.roles.map((r) => r.role),
      wallets: u.wallets.length, verifiedWallets: u.wallets.filter((w) => w.isVerified).length, companies: u.companyMembers.map((m) => m.company.name),
      eligibility: eligs.filter((e) => e.userId === u.id).reduce<Record<string, number>>((a, e) => ({ ...a, [e.eligibilityStatus]: (a[e.eligibilityStatus] ?? 0) + 1 }), {}),
    }));
  }

  @Post('users/:id/status')
  async setUserStatus(@CurrentUser() admin: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UserStatusDto) {
    if (id === admin.id) throw new ForbiddenException({ code: 'SELF_ACTION', message: 'You cannot change your own account status.' });
    const u = await this.prisma.user.findUnique({ where: { id }, include: { roles: true } });
    if (!u) throw new NotFoundException({ code: 'USER_NOT_FOUND', message: 'User not found.' });
    if (u.roles.some((r) => r.role === 'ADMIN')) throw new ForbiddenException({ code: 'ADMIN_PROTECTED', message: 'Admin accounts cannot be suspended here.' });
    await this.prisma.user.update({ where: { id }, data: { status: dto.status } });
    if (dto.status === 'SUSPENDED') await this.prisma.refreshToken.deleteMany({ where: { userId: id } });
    await this.audit.record({ actorId: admin.id, action: `user.${dto.status.toLowerCase()}`, entityType: 'user', entityId: id, metadata: { reason: dto.reason ?? null } });
    return { id, status: dto.status };
  }

  @Get('audit')
  async auditLog(@Query() q: AdminListQuery) {
    const rows = await this.prisma.auditLog.findMany({
      where: {
        ...(q.action ? { action: { startsWith: q.action } } : {}),
        ...(q.q ? { OR: [{ action: { contains: q.q, mode: 'insensitive' } }, { entityType: { contains: q.q, mode: 'insensitive' } }, { entityId: { contains: q.q } }, { actor: { displayName: { contains: q.q, mode: 'insensitive' } } }] } : {}),
      },
      include: { actor: { select: { displayName: true, email: true } } }, orderBy: { createdAt: 'desc' }, take: q.take ?? 100,
    });
    return rows.map((a) => ({ id: a.id, at: a.createdAt, action: a.action, entityType: a.entityType, entityId: a.entityId, metadata: a.metadata, actor: a.actor?.displayName ?? 'System', actorEmail: a.actor?.email ?? null }));
  }

  @Get('system')
  async system() {
    const rpc = await this.stellar.rpcHealth();
    let signer: { address: string | null; exists: boolean | null } = { address: null, exists: null };
    try { const address = this.stellar.platformAddress; signer = { address, exists: await this.stellar.accountExists(address) }; } catch { /* signer not configured */ }
    return {
      network: this.stellar.network.network, rpc, signer, autoDeploy: this.deployer.enabled,
      contracts: { paymentAsset: this.stellar.paymentAssetId, exchange: this.stellar.exchangeId },
      pushEnabled: this.notifications.pushEnabled, indexer: this.indexer.status(),
      oracle: { contractId: this.prices.oracleId, bandsEnabled: this.prices.bandsEnabled }, rpcUrl: this.config.get('STELLAR_RPC_URL'),
    };
  }

  /** Names the price-feed symbol (and units per share) that anchors this offering's order price band. */
  @Post('offerings/:id/oracle')
  async setOracle(@CurrentUser() admin: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: OracleConfigDto) {
    const o = await this.prisma.equityOffering.findUnique({ where: { id } });
    if (!o) throw new NotFoundException({ code: 'OFFERING_NOT_FOUND', message: 'Offering not found.' });
    if (dto.symbol && !this.prices.oracleId) throw new BadRequestException({ code: 'ORACLE_NOT_CONFIGURED', message: 'No price oracle is configured (ORACLE_CONTRACT_ID).' });
    if (dto.divisor && Number(dto.divisor) <= 0) throw new BadRequestException({ code: 'INVALID_DIVISOR', message: 'Units per share must be positive.' });
    const r = await this.prisma.equityOffering.update({ where: { id }, data: { oracleSymbol: dto.symbol || null, oracleDivisor: dto.symbol ? dto.divisor ?? '1' : null } });
    await this.audit.record({ actorId: admin.id, action: 'offering.oracle_set', entityType: 'offering', entityId: id, metadata: { symbol: dto.symbol || null, divisor: dto.divisor ?? null } });
    return { id: r.id, oracleSymbol: r.oracleSymbol, oracleDivisor: r.oracleDivisor, reference: (({ reference, source, low, high }) => ({ reference, source, low, high }))(await this.prices.reference(r)) };
  }

  /** Pauses or resumes primary subscriptions. The offering contract is switched on-chain too, so the chain agrees with the database. */
  @Post('offerings/:id/pause')
  async pause(@CurrentUser() admin: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: PauseOfferingDto) {
    const o = await this.prisma.equityOffering.findUnique({ where: { id } });
    if (!o) throw new NotFoundException({ code: 'OFFERING_NOT_FOUND', message: 'Offering not found.' });
    const from = dto.paused ? 'OPEN' : 'PAUSED';
    if (o.status !== from || !o.offeringContractId) throw new BadRequestException({ code: 'INVALID_STATE', message: dto.paused ? 'Only an open offering can be paused.' : 'Only a paused offering can be resumed.' });
    await this.stellar.platformInvoke(o.offeringContractId, 'set_open', [this.stellar.bool(!dto.paused)]);
    const r = await this.prisma.equityOffering.update({ where: { id }, data: { status: dto.paused ? 'PAUSED' : 'OPEN' } });
    await this.audit.record({ actorId: admin.id, action: dto.paused ? 'offering.pause' : 'offering.resume', entityType: 'offering', entityId: id });
    const members = await this.prisma.companyMember.findMany({ where: { companyId: o.companyId }, select: { userId: true } });
    await this.notifications.notifyMany(members.map((m) => m.userId), { type: 'OFFERING_PAUSED', title: dto.paused ? `${o.ticker} paused` : `${o.ticker} resumed`, message: dto.paused ? 'Subscriptions were paused by an administrator.' : 'Subscriptions are open again.', link: `/issuer/offerings/${id}` });
    return r;
  }
}
