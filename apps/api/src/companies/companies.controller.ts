import { Controller, Get, NotFoundException, Param, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { Public } from '../common/decorators/index.js';
import { PageQuery } from '../common/pagination.js';
import { PrismaService } from '../database/prisma.service.js';

class CompanyQuery extends PageQuery {
  @IsOptional() @IsString() @MaxLength(80) q?: string;
  @IsOptional() @IsString() @MaxLength(60) sector?: string;
}

/** M1 foundation: public discovery of APPROVED companies. Issuer creation/review workflows arrive in M2. */
@ApiTags('companies')
@Controller('companies')
export class CompaniesController {
  constructor(private readonly prisma: PrismaService) {}

  @Public() @Get()
  async list(@Query() q: CompanyQuery) {
    const where = {
      status: 'APPROVED' as const,
      ...(q.sector ? { sector: q.sector } : {}),
      ...(q.q ? { name: { contains: q.q, mode: 'insensitive' as const } } : {}),
    };
    const [total, items] = await this.prisma.$transaction([
      this.prisma.company.count({ where }),
      this.prisma.company.findMany({ where, orderBy: { name: 'asc' }, skip: q.skip, take: q.pageSize }),
    ]);
    return { total, page: q.page, pageSize: q.pageSize, items };
  }

  @Public() @Get(':slug')
  async bySlug(@Param('slug') slug: string) {
    const c = await this.prisma.company.findFirst({ where: { slug, status: 'APPROVED' }, include: { offerings: { where: { status: { in: ['APPROVED', 'OPEN', 'FULLY_SUBSCRIBED', 'CLOSED', 'PAUSED'] } } } } });
    if (!c) throw new NotFoundException({ code: 'COMPANY_NOT_FOUND', message: 'Company not found.' });
    return c;
  }
}
