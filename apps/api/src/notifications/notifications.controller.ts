import { Body, Controller, Delete, Get, HttpCode, NotFoundException, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '@equora/shared';
import { CurrentUser } from '../common/decorators/index.js';
import { PageQuery } from '../common/pagination.js';
import { PrismaService } from '../database/prisma.service.js';
import { NotificationsService } from './notifications.service.js';
import { PushSubscribeDto, PushUnsubscribeDto } from './push.dto.js';

@ApiTags('notifications') @ApiBearerAuth()
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly prisma: PrismaService, private readonly notifications: NotificationsService) {}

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

  @HttpCode(204) @Post('read-all')
  async markAllRead(@CurrentUser() user: AuthUser): Promise<void> {
    await this.prisma.notification.updateMany({ where: { userId: user.id, isRead: false }, data: { isRead: true } });
  }

  /** The key the browser needs to subscribe; null when push is not configured on this server. */
  @Get('push/config')
  pushConfig() { return { publicKey: this.notifications.publicKey }; }

  @HttpCode(204) @Post('push/subscribe')
  async subscribe(@CurrentUser() user: AuthUser, @Body() dto: PushSubscribeDto): Promise<void> {
    await this.prisma.pushSubscription.upsert({
      where: { endpoint: dto.endpoint },
      update: { userId: user.id, p256dh: dto.p256dh, auth: dto.auth },
      create: { userId: user.id, endpoint: dto.endpoint, p256dh: dto.p256dh, auth: dto.auth },
    });
  }

  @HttpCode(204) @Delete('push/subscribe')
  async unsubscribe(@CurrentUser() user: AuthUser, @Body() dto: PushUnsubscribeDto): Promise<void> {
    await this.prisma.pushSubscription.deleteMany({ where: { userId: user.id, endpoint: dto.endpoint } });
  }

  @HttpCode(204) @Post(':id/read')
  async markRead(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    const r = await this.prisma.notification.updateMany({ where: { id, userId: user.id }, data: { isRead: true } });
    if (r.count === 0) throw new NotFoundException({ code: 'NOTIFICATION_NOT_FOUND', message: 'Notification not found.' });
  }
}
