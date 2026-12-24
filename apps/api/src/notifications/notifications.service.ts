import { Injectable, Logger } from '@nestjs/common';
import { createRequire } from 'node:module';
import { AppConfig } from '../config/app-config.service.js';
import { PrismaService } from '../database/prisma.service.js';

// web-push is CommonJS with no ES default export, so it is loaded with require under native ESM.
const webpush = createRequire(import.meta.url)('web-push') as typeof import('web-push');

export interface NotifyInput {
  type: string;
  title: string;
  message: string;
  /** In-app path opened when the notification is clicked. */
  link?: string;
  metadata?: Record<string, unknown>;
}

/**
 * One place to tell a user something. Every notification is stored (the in-app bell) and, when the user has subscribed a browser and
 * VAPID keys are configured, also pushed. Delivery is best effort: a failing push never breaks the action that caused it.
 */
@Injectable()
export class NotificationsService {
  private readonly log = new Logger(NotificationsService.name);
  readonly pushEnabled: boolean;

  constructor(private readonly prisma: PrismaService, private readonly config: AppConfig) {
    const pub = config.get('VAPID_PUBLIC_KEY'); const priv = config.get('VAPID_PRIVATE_KEY');
    this.pushEnabled = !!pub && !!priv;
    if (this.pushEnabled) webpush.setVapidDetails(config.get('VAPID_SUBJECT'), pub!, priv!);
  }

  get publicKey(): string | null { return this.pushEnabled ? this.config.get('VAPID_PUBLIC_KEY')! : null; }

  async notify(userId: string, n: NotifyInput): Promise<void> {
    try {
      const row = await this.prisma.notification.create({
        data: { userId, type: n.type, title: n.title, message: n.message, metadata: { ...(n.metadata ?? {}), ...(n.link ? { link: n.link } : {}) } },
      });
      void this.push(userId, { id: row.id, title: n.title, body: n.message, url: n.link ?? '/overview', tag: n.type });
    } catch (e) {
      this.log.warn(`Could not notify user ${userId} (${n.type}): ${(e as Error).message}`);
    }
  }

  async notifyMany(userIds: string[], n: NotifyInput): Promise<void> {
    await Promise.all([...new Set(userIds)].map((id) => this.notify(id, n)));
  }

  async notifyAdmins(n: NotifyInput): Promise<void> {
    const admins = await this.prisma.userRole.findMany({ where: { role: 'ADMIN' }, select: { userId: true } });
    await this.notifyMany(admins.map((a) => a.userId), n);
  }

  /** Both investors on a trade (buyer and seller), whoever's order was resting. */
  async notifyTradeParties(tradeId: string, n: NotifyInput, only?: 'BUYER' | 'SELLER'): Promise<void> {
    const t = await this.prisma.trade.findUnique({ where: { id: tradeId }, include: { buyOrder: { select: { investorId: true } }, sellOrder: { select: { investorId: true } } } });
    if (!t) return;
    const ids = only === 'BUYER' ? [t.buyOrder.investorId] : only === 'SELLER' ? [t.sellOrder.investorId] : [t.buyOrder.investorId, t.sellOrder.investorId];
    await this.notifyMany(ids, n);
  }

  private async push(userId: string, payload: { id: string; title: string; body: string; url: string; tag: string }): Promise<void> {
    if (!this.pushEnabled) return;
    const subs = await this.prisma.pushSubscription.findMany({ where: { userId } });
    await Promise.all(subs.map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(payload), { TTL: 60 * 60 });
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await this.prisma.pushSubscription.deleteMany({ where: { endpoint: s.endpoint } }); // the browser dropped it
        else this.log.warn(`Push to ${s.endpoint.slice(0, 40)}… failed: ${(e as Error).message}`);
      }
    }));
  }
}
