import { BadRequestException, Body, Controller, ForbiddenException, Get, NotFoundException, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { parseUnits, PAYMENT_DECIMALS, totalCost, type AuthUser } from '@equora/shared';
import { CurrentUser, Roles } from '../common/decorators/index.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { AuditService } from '../audit/audit.service.js';
import { PrismaService } from '../database/prisma.service.js';
import { CreateCompanyDto, CreateOfferingDto, UpdateCompanyDto } from './market.dto.js';

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

/** Issuer onboarding. Issuers only ever touch companies they are a member of; nothing is public until admin review. */
@ApiTags('issuer') @ApiBearerAuth()
@Controller('issuer')
export class IssuerController {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService, private readonly notifications: NotificationsService) {}

  private async ownedCompany(user: AuthUser, id: string) {
    const c = await this.prisma.company.findFirst({ where: { id, members: { some: { userId: user.id } } } });
    if (!c) throw new NotFoundException({ code: 'COMPANY_NOT_FOUND', message: 'Company not found.' });
    return c;
  }

  @Roles('ISSUER') @Get('companies')
  mine(@CurrentUser() user: AuthUser) {
    return this.prisma.company.findMany({ where: { members: { some: { userId: user.id } } }, include: { offerings: true }, orderBy: { createdAt: 'desc' } });
  }

  @Roles('ISSUER') @Post('companies')
  async create(@CurrentUser() user: AuthUser, @Body() dto: CreateCompanyDto) {
    let slug = slugify(dto.name);
    if (await this.prisma.company.findUnique({ where: { slug } })) slug = `${slug}-${Date.now().toString(36)}`;
    const c = await this.prisma.company.create({
      data: {
        name: dto.name, slug, description: dto.description, sector: dto.sector, stage: dto.stage, website: dto.website,
        ecosystem: dto.ecosystem, foundedYear: dto.foundedYear, createdById: user.id,
        valuation: dto.valuation ? parseUnits(dto.valuation, PAYMENT_DECIMALS) : null,
        members: { create: { userId: user.id, role: 'OWNER' } },
      },
    });
    await this.audit.record({ actorId: user.id, action: 'company.create', entityType: 'company', entityId: c.id });
    return c;
  }

  @Roles('ISSUER') @Patch('companies/:id')
  async update(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateCompanyDto) {
    const c = await this.ownedCompany(user, id);
    if (!['DRAFT', 'REJECTED'].includes(c.status)) throw new ForbiddenException({ code: 'COMPANY_LOCKED', message: 'Only draft or rejected companies can be edited.' });
    return this.prisma.company.update({ where: { id }, data: dto });
  }

  @Roles('ISSUER') @Post('companies/:id/submit')
  async submit(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    const c = await this.ownedCompany(user, id);
    if (!['DRAFT', 'REJECTED'].includes(c.status)) throw new BadRequestException({ code: 'INVALID_STATE', message: `A ${c.status} company cannot be submitted.` });
    const r = await this.prisma.company.update({ where: { id }, data: { status: 'PENDING_REVIEW', submittedAt: new Date(), reviewNote: null } });
    await this.audit.record({ actorId: user.id, action: 'company.submit', entityType: 'company', entityId: id });
    await this.notifications.notifyAdmins({ type: 'COMPANY_SUBMITTED', title: 'Company awaiting review', message: `${r.name} was submitted for review.`, link: '/admin/overview' });
    return r;
  }

  @Roles('ISSUER') @Post('offerings')
  async createOffering(@CurrentUser() user: AuthUser, @Body() dto: CreateOfferingDto) {
    const company = await this.ownedCompany(user, dto.companyId);
    if (company.status !== 'APPROVED') throw new BadRequestException({ code: 'COMPANY_NOT_APPROVED', message: 'The company must be approved before creating an offering.' });
    const total = BigInt(dto.totalShares);
    const price = parseUnits(dto.pricePerShare, PAYMENT_DECIMALS);
    if (price <= 0n) throw new BadRequestException({ code: 'INVALID_PRICE', message: 'Price must be positive.' });
    const min = dto.minimumSubscription ? BigInt(dto.minimumSubscription) : 1n;
    const max = dto.maximumSubscription ? BigInt(dto.maximumSubscription) : total;
    if (max > total || min > max) throw new BadRequestException({ code: 'INVALID_LIMITS', message: 'Minimum must be ≤ maximum ≤ total shares.' });
    const start = new Date(dto.startDate), end = new Date(dto.endDate);
    if (!(end > start)) throw new BadRequestException({ code: 'INVALID_WINDOW', message: 'End date must be after start date.' });
    if (await this.prisma.equityOffering.findUnique({ where: { ticker: dto.ticker } })) throw new BadRequestException({ code: 'TICKER_TAKEN', message: 'That ticker is already used.' });
    const o = await this.prisma.equityOffering.create({
      data: {
        companyId: company.id, name: dto.name, ticker: dto.ticker, totalShares: total, availableShares: total, pricePerShare: price,
        offeringTarget: totalCost(total, price), equityBps: dto.equityBps, minimumSubscription: min, maximumSubscription: max,
        startDate: start, endDate: end, eligibilityNotes: dto.eligibilityNotes,
      },
    });
    await this.audit.record({ actorId: user.id, action: 'offering.create', entityType: 'offering', entityId: o.id });
    return o;
  }

  @Roles('ISSUER') @Post('offerings/:id/submit')
  async submitOffering(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    const o = await this.prisma.equityOffering.findFirst({ where: { id, company: { members: { some: { userId: user.id } } } } });
    if (!o) throw new NotFoundException({ code: 'OFFERING_NOT_FOUND', message: 'Offering not found.' });
    if (!['DRAFT', 'REJECTED'].includes(o.status)) throw new BadRequestException({ code: 'INVALID_STATE', message: `A ${o.status} offering cannot be submitted.` });
    const r = await this.prisma.equityOffering.update({ where: { id }, data: { status: 'PENDING_REVIEW', reviewNote: null } });
    await this.audit.record({ actorId: user.id, action: 'offering.submit', entityType: 'offering', entityId: id });
    await this.notifications.notifyAdmins({ type: 'OFFERING_SUBMITTED', title: 'Offering awaiting review', message: `${r.ticker} was submitted for review.`, link: '/admin/overview' });
    return r;
  }

  @Roles('ISSUER') @Get('offerings')
  myOfferings(@CurrentUser() user: AuthUser) {
    return this.prisma.equityOffering.findMany({ where: { company: { members: { some: { userId: user.id } } } }, include: { company: true }, orderBy: { createdAt: 'desc' } });
  }
}
