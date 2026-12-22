import { Controller, Get, NotFoundException, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public } from '../common/decorators/index.js';
import { PageQuery } from '../common/pagination.js';
import { PrismaService } from '../database/prisma.service.js';

/** M1 foundation: public read access to published offerings. Creation, review and subscription arrive in M2. */
@ApiTags('offerings')
@Controller('offerings')
export class OfferingsController {
  constructor(private readonly prisma: PrismaService) {}

  @Public() @Get()
  async list(@Query() q: PageQuery) {
    const where = { status: { in: ['OPEN' as const, 'FULLY_SUBSCRIBED' as const] }, company: { status: 'APPROVED' as const } };
    const [total, items] = await this.prisma.$transaction([
      this.prisma.equityOffering.count({ where }),
      this.prisma.equityOffering.findMany({ where, include: { company: true }, orderBy: { createdAt: 'desc' }, skip: q.skip, take: q.pageSize }),
    ]);
    return { total, page: q.page, pageSize: q.pageSize, items };
  }

  @Public() @Get(':id')
  async byId(@Param('id', ParseUUIDPipe) id: string) {
    const o = await this.prisma.equityOffering.findFirst({ where: { id, status: { in: ['OPEN', 'FULLY_SUBSCRIBED', 'CLOSED', 'PAUSED'] } }, include: { company: true } });
    if (!o) throw new NotFoundException({ code: 'OFFERING_NOT_FOUND', message: 'Offering not found.' });
    return o;
  }
}
