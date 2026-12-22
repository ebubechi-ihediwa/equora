import { Controller, Get, HttpCode, NotFoundException, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '@equora/shared';
import { CurrentUser } from '../common/decorators/index.js';
import { PageQuery } from '../common/pagination.js';
import { PrismaService } from '../database/prisma.service.js';

@ApiTags('notifications') @ApiBearerAuth()
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list(@CurrentUser() user: AuthUser, @Query() q: PageQuery) {
    const where = { userId: user.id };
    const [total, unread, items] = await this.prisma.$transaction([
      this.prisma.notification.count({ where }),
      this.prisma.notification.count({ where: { ...where, isRead: false } }),
      this.prisma.notification.findMany({ where, orderBy: { createdAt: 'desc' }, skip: q.skip, take: q.pageSize }),
    ]);
    return { total, unread, page: q.page, pageSize: q.pageSize, items };
  }

  @HttpCode(204) @Post(':id/read')
  async markRead(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    const r = await this.prisma.notification.updateMany({ where: { id, userId: user.id }, data: { isRead: true } });
    if (r.count === 0) throw new NotFoundException({ code: 'NOTIFICATION_NOT_FOUND', message: 'Notification not found.' });
  }
}
