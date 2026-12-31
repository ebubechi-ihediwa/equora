import { BadRequestException, Body, Controller, Delete, ForbiddenException, Get, NotFoundException, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { formatUnits, parseUnits, PAYMENT_DECIMALS, type AuthUser } from '@equora/shared';
import { CurrentUser, Roles } from '../common/decorators/index.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { AuditService } from '../audit/audit.service.js';
import { PrismaService } from '../database/prisma.service.js';
import { CreateCompanyDto, CreateOfferingDto, IssuerUpdateDto, UpdateCompanyDto, UpdateOfferingDto } from './market.dto.js';
import { assertStellarAddress, companyChecklist, parseTerms, projectProblems, sanitizeProfile } from './issuer.logic.js';

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
const EDITABLE = ['DRAFT', 'REJECTED'];
const DAY = 86_400_000;

/** Issuer onboarding and tools. Issuers only ever touch companies they are a member of; nothing is public until admin review. */
@ApiTags('issuer') @ApiBearerAuth()
@Controller('issuer')
export class IssuerController {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService, private readonly notifications: NotificationsService) {}

  private async ownedCompany(user: AuthUser, id: string) {
    const c = await this.prisma.company.findFirst({ where: { id, members: { some: { userId: user.id } } } });
    if (!c) throw new NotFoundException({ code: 'COMPANY_NOT_FOUND', message: 'Company not found.' });
    return c;
  }

  private async ownedOffering(user: AuthUser, id: string) {
    const o = await this.prisma.equityOffering.findFirst({ where: { id, company: { members: { some: { userId: user.id } } } }, include: { company: true } });
    if (!o) throw new NotFoundException({ code: 'OFFERING_NOT_FOUND', message: 'Offering not found.' });
    return o;
  }

  @Roles('ISSUER') @Get('companies')
  async mine(@CurrentUser() user: AuthUser) {
    const rows = await this.prisma.company.findMany({ where: { members: { some: { userId: user.id } } }, include: { offerings: true }, orderBy: { createdAt: 'desc' } });
    return rows.map((c) => ({ ...c, checklist: companyChecklist(c) }));
  }

  @Roles('ISSUER') @Post('companies')
  async create(@CurrentUser() user: AuthUser, @Body() dto: CreateCompanyDto) {
    if (dto.payoutAddress) assertStellarAddress(dto.payoutAddress);
    let slug = slugify(dto.name);
    if (await this.prisma.company.findUnique({ where: { slug } })) slug = `${slug}-${Date.now().toString(36)}`;
    const c = await this.prisma.company.create({
      data: {
        name: dto.name, slug, description: dto.description, sector: dto.sector, stage: dto.stage, website: dto.website,
        ecosystem: dto.ecosystem, foundedYear: dto.foundedYear, createdById: user.id, assetClass: dto.assetClass ?? 'EQUITY', logoUrl: dto.logoUrl, payoutAddress: dto.payoutAddress,
        valuation: dto.valuation ? parseUnits(dto.valuation, PAYMENT_DECIMALS) : null,
        profile: (sanitizeProfile(dto.profile) ?? undefined) as never,
        members: { create: { userId: user.id, role: 'OWNER' } },
      },
    });
    await this.audit.record({ actorId: user.id, action: 'company.create', entityType: 'company', entityId: c.id });
    return c;
  }

  @Roles('ISSUER') @Patch('companies/:id')
  async update(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateCompanyDto) {
    const c = await this.ownedCompany(user, id);
    if (!EDITABLE.includes(c.status)) throw new ForbiddenException({ code: 'COMPANY_LOCKED', message: 'Only draft or rejected companies can be edited.' });
    if (dto.payoutAddress) assertStellarAddress(dto.payoutAddress);
    const { valuation, profile, ...rest } = dto;
    return this.prisma.company.update({
      where: { id },
      data: { ...rest, ...(valuation !== undefined ? { valuation: parseUnits(valuation, PAYMENT_DECIMALS) } : {}), ...(profile !== undefined ? { profile: (sanitizeProfile(profile) ?? undefined) as never } : {}) },
    });
  }

  @Roles('ISSUER') @Delete('companies/:id')
  async remove(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    const c = await this.ownedCompany(user, id);
    if (c.status !== 'DRAFT') throw new ForbiddenException({ code: 'COMPANY_LOCKED', message: 'Only draft companies can be deleted.' });
    if (await this.prisma.equityOffering.count({ where: { companyId: id } })) throw new BadRequestException({ code: 'HAS_OFFERINGS', message: 'Delete this company’s offerings first.' });
    await this.prisma.$transaction([this.prisma.companyMember.deleteMany({ where: { companyId: id } }), this.prisma.company.delete({ where: { id } })]);
    await this.audit.record({ actorId: user.id, action: 'company.delete', entityType: 'company', entityId: id });
    return { ok: true };
  }

  @Roles('ISSUER') @Post('companies/:id/submit')
  async submit(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    const c = await this.ownedCompany(user, id);
    if (!EDITABLE.includes(c.status)) throw new BadRequestException({ code: 'INVALID_STATE', message: `A ${c.status} company cannot be submitted.` });
    const missing = projectProblems(c);
    if (missing.length) throw new BadRequestException({ code: 'PROJECT_INCOMPLETE', message: `Before a project can be reviewed it needs ${missing.join(', ')}.` });
    const r = await this.prisma.company.update({ where: { id }, data: { status: 'PENDING_REVIEW', submittedAt: new Date(), reviewNote: null } });
    await this.audit.record({ actorId: user.id, action: 'company.submit', entityType: 'company', entityId: id });
    await this.notifications.notifyAdmins({ type: 'COMPANY_SUBMITTED', title: 'Company awaiting review', message: `${r.name} was submitted for review.`, link: '/admin/overview' });
    return r;
  }

  @Roles('ISSUER') @Post('offerings')
  async createOffering(@CurrentUser() user: AuthUser, @Body() dto: CreateOfferingDto) {
    const company = await this.ownedCompany(user, dto.companyId);
    if (company.status !== 'APPROVED') throw new BadRequestException({ code: 'COMPANY_NOT_APPROVED', message: 'The company must be approved before creating an offering.' });
    const t = parseTerms(dto);
    if (company.assetClass !== 'PROJECT' && !dto.equityBps) throw new BadRequestException({ code: 'EQUITY_REQUIRED', message: 'State the percentage of the company this offering represents.' });
    if (await this.prisma.equityOffering.findUnique({ where: { ticker: dto.ticker } })) throw new BadRequestException({ code: 'TICKER_TAKEN', message: 'That ticker is already used.' });
    const o = await this.prisma.equityOffering.create({
      data: {
        companyId: company.id, name: dto.name, ticker: dto.ticker, totalShares: t.total, availableShares: t.total, pricePerShare: t.price,
        offeringTarget: t.target, equityBps: company.assetClass === 'PROJECT' ? 0 : dto.equityBps!, minimumSubscription: t.min, maximumSubscription: t.max,
        startDate: t.start, endDate: t.end, eligibilityNotes: dto.eligibilityNotes,
      },
    });
    await this.audit.record({ actorId: user.id, action: 'offering.create', entityType: 'offering', entityId: o.id });
    return o;
  }

  @Roles('ISSUER') @Patch('offerings/:id')
  async updateOffering(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateOfferingDto) {
    const o = await this.ownedOffering(user, id);
    if (!EDITABLE.includes(o.status)) throw new ForbiddenException({ code: 'OFFERING_LOCKED', message: 'Only draft or rejected offerings can be edited.' });
    if (dto.ticker && dto.ticker !== o.ticker && (await this.prisma.equityOffering.findUnique({ where: { ticker: dto.ticker } }))) throw new BadRequestException({ code: 'TICKER_TAKEN', message: 'That ticker is already used.' });
    const t = parseTerms({
      totalShares: dto.totalShares ?? o.totalShares.toString(), pricePerShare: dto.pricePerShare ?? formatUnits(o.pricePerShare, PAYMENT_DECIMALS),
      minimumSubscription: dto.minimumSubscription ?? o.minimumSubscription?.toString(), maximumSubscription: dto.maximumSubscription ?? o.maximumSubscription?.toString(),
      startDate: dto.startDate ?? o.startDate.toISOString(), endDate: dto.endDate ?? o.endDate.toISOString(),
    });
    return this.prisma.equityOffering.update({
      where: { id },
      data: {
        name: dto.name, ticker: dto.ticker, equityBps: dto.equityBps, eligibilityNotes: dto.eligibilityNotes,
        totalShares: t.total, availableShares: t.total, pricePerShare: t.price, offeringTarget: t.target, minimumSubscription: t.min, maximumSubscription: t.max, startDate: t.start, endDate: t.end,
      },
    });
  }

  @Roles('ISSUER') @Delete('offerings/:id')
  async removeOffering(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    const o = await this.ownedOffering(user, id);
    if (o.status !== 'DRAFT') throw new ForbiddenException({ code: 'OFFERING_LOCKED', message: 'Only draft offerings can be deleted.' });
    await this.prisma.equityOffering.delete({ where: { id } });
    await this.audit.record({ actorId: user.id, action: 'offering.delete', entityType: 'offering', entityId: id });
    return { ok: true };
  }

  @Roles('ISSUER') @Post('offerings/:id/submit')
  async submitOffering(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    const o = await this.ownedOffering(user, id);
    if (!EDITABLE.includes(o.status)) throw new BadRequestException({ code: 'INVALID_STATE', message: `A ${o.status} offering cannot be submitted.` });
    const r = await this.prisma.equityOffering.update({ where: { id }, data: { status: 'PENDING_REVIEW', reviewNote: null } });
    await this.audit.record({ actorId: user.id, action: 'offering.submit', entityType: 'offering', entityId: id });
    await this.notifications.notifyAdmins({ type: 'OFFERING_SUBMITTED', title: 'Offering awaiting review', message: `${r.ticker} was submitted for review.`, link: '/admin/overview' });
    return r;
  }

  @Roles('ISSUER') @Get('offerings')
  myOfferings(@CurrentUser() user: AuthUser) {
    return this.prisma.equityOffering.findMany({ where: { company: { members: { some: { userId: user.id } } } }, include: { company: true }, orderBy: { createdAt: 'desc' } });
  }

  /** One-call dashboard: per-offering raise progress, investors, secondary-market stats and a recent-activity feed. */
  @Roles('ISSUER') @Get('dashboard')
  async dashboard(@CurrentUser() user: AuthUser) {
    const offerings = await this.prisma.equityOffering.findMany({ where: { company: { members: { some: { userId: user.id } } } }, include: { company: true }, orderBy: { createdAt: 'desc' } });
    const ids = offerings.map((o) => o.id);
    const since = new Date(Date.now() - DAY);
    const [subs, trades, openOrders, holdings] = ids.length
      ? await Promise.all([
          this.prisma.subscription.findMany({ where: { offeringId: { in: ids } }, include: { investor: { select: { displayName: true } } }, orderBy: { createdAt: 'desc' } }),
          this.prisma.trade.findMany({ where: { offeringId: { in: ids }, status: 'SETTLED' }, orderBy: { createdAt: 'desc' }, take: 500 }),
          this.prisma.order.findMany({ where: { offeringId: { in: ids }, status: { in: ['OPEN', 'PARTIALLY_FILLED'] } }, select: { offeringId: true, side: true, limitPrice: true } }),
          this.prisma.holding.findMany({ where: { tokenContractId: { in: offerings.map((o) => o.tokenContractId).filter((x): x is string => !!x) }, balance: { gt: 0n } }, select: { tokenContractId: true } }),
        ])
      : [[], [], [], []];

    const rows = offerings.map((o) => {
      const confirmed = subs.filter((s) => s.offeringId === o.id && s.status === 'CONFIRMED');
      const sold = confirmed.reduce((a, s) => a + s.quantity, 0n);
      const raised = confirmed.reduce((a, s) => a + s.totalAmount, 0n);
      const ts = trades.filter((t) => t.offeringId === o.id);
      const day = ts.filter((t) => t.createdAt >= since);
      const book = openOrders.filter((x) => x.offeringId === o.id);
      const bids = book.filter((x) => x.side === 'BUY').map((x) => x.limitPrice), asks = book.filter((x) => x.side === 'SELL').map((x) => x.limitPrice);
      const max = (xs: bigint[]) => xs.reduce<bigint | null>((m, x) => (m === null || x > m ? x : m), null);
      const min = (xs: bigint[]) => xs.reduce<bigint | null>((m, x) => (m === null || x < m ? x : m), null);
      return {
        id: o.id, companyId: o.companyId, companyName: o.company.name, name: o.name, ticker: o.ticker, status: o.status, endDate: o.endDate,
        totalShares: o.totalShares.toString(), availableShares: o.availableShares.toString(), pricePerShare: o.pricePerShare.toString(), target: o.offeringTarget.toString(),
        sold: sold.toString(), raised: raised.toString(),
        investors: new Set(confirmed.map((s) => s.investorId)).size,
        pendingSubscriptions: subs.filter((s) => s.offeringId === o.id && ['PENDING_SIGNATURE', 'SUBMITTED'].includes(s.status)).length,
        holders: o.tokenContractId ? holdings.filter((h) => h.tokenContractId === o.tokenContractId).length : 0,
        market: {
          lastPrice: ts[0]?.executionPrice.toString() ?? null, trades24h: day.length, volume24h: day.reduce((a, t) => a + t.totalAmount, 0n).toString(),
          bestBid: max(bids)?.toString() ?? null, bestAsk: min(asks)?.toString() ?? null, openOrders: book.length,
        },
      };
    });

    const activity = [
      ...subs.filter((s) => s.status === 'CONFIRMED').slice(0, 15).map((s) => {
        const o = offerings.find((x) => x.id === s.offeringId)!;
        return { at: s.updatedAt, kind: 'SUBSCRIPTION', ticker: o.ticker, text: `${s.investor.displayName} subscribed to ${s.quantity.toString()} ${o.ticker}`, amount: s.totalAmount.toString() };
      }),
      ...trades.slice(0, 15).map((t) => {
        const o = offerings.find((x) => x.id === t.offeringId)!;
        return { at: t.createdAt, kind: 'TRADE', ticker: o.ticker, text: `${t.quantity.toString()} ${o.ticker} traded on the market`, amount: t.totalAmount.toString() };
      }),
    ].sort((a, b) => +b.at - +a.at).slice(0, 12);

    return {
      totals: {
        raised: rows.reduce((a, r) => a + BigInt(r.raised), 0n).toString(), investors: new Set(subs.filter((s) => s.status === 'CONFIRMED').map((s) => s.investorId)).size,
        holders: rows.reduce((a, r) => a + r.holders, 0), volume24h: rows.reduce((a, r) => a + BigInt(r.market.volume24h), 0n).toString(),
      },
      offerings: rows, activity,
    };
  }

  /** Cap table for one offering: confirmed primary subscribers joined with current on-chain-synced holders. */
  @Roles('ISSUER') @Get('offerings/:id/investors')
  async investors(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    const o = await this.ownedOffering(user, id);
    const [subs, holdings] = await Promise.all([
      this.prisma.subscription.findMany({ where: { offeringId: id, status: 'CONFIRMED' }, include: { investor: { select: { displayName: true, email: true } } }, orderBy: { createdAt: 'asc' } }),
      o.tokenContractId ? this.prisma.holding.findMany({ where: { tokenContractId: o.tokenContractId, balance: { gt: 0n } } }) : Promise.resolve([]),
    ]);
    const wallets = await this.prisma.wallet.findMany({ where: { publicKey: { in: [...new Set([...subs.map((s) => s.walletAddress), ...holdings.map((h) => h.walletAddress)])] } }, include: { user: { select: { displayName: true } } } });
    const nameOf = new Map(wallets.map((w) => [w.publicKey, w.user.displayName]));
    const byWallet = new Map<string, { walletAddress: string; name: string | null; subscribed: bigint; invested: bigint; firstAt: Date | null; balance: bigint }>();
    const row = (w: string) => byWallet.get(w) ?? byWallet.set(w, { walletAddress: w, name: nameOf.get(w) ?? null, subscribed: 0n, invested: 0n, firstAt: null, balance: 0n }).get(w)!;
    for (const s of subs) { const r = row(s.walletAddress); r.subscribed += s.quantity; r.invested += s.totalAmount; r.firstAt ??= s.createdAt; }
    for (const h of holdings) row(h.walletAddress).balance = h.balance;
    const total = o.totalShares;
    return [...byWallet.values()].sort((a, b) => (b.balance > a.balance ? 1 : b.balance < a.balance ? -1 : 0)).map((r) => ({
      walletAddress: r.walletAddress, name: r.name, subscribed: r.subscribed.toString(), invested: r.invested.toString(), balance: r.balance.toString(),
      firstAt: r.firstAt, ownershipBps: total > 0n ? Number((r.balance * 10_000n) / total) : 0,
    }));
  }

  /** Broadcast an update (progress, milestone, notice) to everyone who invested in or holds this offering. */
  @Roles('ISSUER') @Post('offerings/:id/updates')
  async postUpdate(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: IssuerUpdateDto) {
    const o = await this.ownedOffering(user, id);
    if (!['OPEN', 'FULLY_SUBSCRIBED', 'CLOSED', 'PAUSED'].includes(o.status)) throw new BadRequestException({ code: 'NOT_LIVE', message: 'Updates can be sent once the offering is live.' });
    const subs = await this.prisma.subscription.findMany({ where: { offeringId: id, status: 'CONFIRMED' }, select: { investorId: true, walletAddress: true } });
    const held = o.tokenContractId ? await this.prisma.holding.findMany({ where: { tokenContractId: o.tokenContractId, balance: { gt: 0n } }, select: { walletAddress: true } }) : [];
    const holderUsers = held.length ? await this.prisma.wallet.findMany({ where: { publicKey: { in: held.map((h) => h.walletAddress) } }, select: { userId: true } }) : [];
    const recipients = [...new Set([...subs.map((s) => s.investorId), ...holderUsers.map((w) => w.userId)])].filter((u) => u !== user.id);
    await this.notifications.notifyMany(recipients, { type: 'ISSUER_UPDATE', title: `${o.ticker}: ${dto.title}`, message: dto.message, link: `/companies/${o.company.slug}`, metadata: { offeringId: id } });
    await this.audit.record({ actorId: user.id, action: 'offering.update_posted', entityType: 'offering', entityId: id, metadata: { title: dto.title, recipients: recipients.length } });
    return { recipients: recipients.length };
  }

  @Roles('ISSUER') @Get('offerings/:id/updates')
  async updates(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    await this.ownedOffering(user, id);
    const rows = await this.prisma.auditLog.findMany({ where: { entityType: 'offering', entityId: id, action: 'offering.update_posted' }, orderBy: { createdAt: 'desc' }, take: 20 });
    return rows.map((r) => ({ id: r.id, at: r.createdAt, ...((r.metadata as { title?: string; recipients?: number } | null) ?? {}) }));
  }
}
