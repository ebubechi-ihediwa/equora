import { describe, expect, it, vi } from 'vitest';

const send = vi.fn();
vi.mock('node:module', () => ({ createRequire: () => () => ({ setVapidDetails: vi.fn(), sendNotification: (...a: unknown[]) => send(...a) }) }));

const { NotificationsService } = await import('./notifications.service.js');

const make = (keys: boolean, subs: { endpoint: string; p256dh: string; auth: string }[] = []) => {
  const prisma = {
    notification: { create: vi.fn().mockResolvedValue({ id: 'n1' }) },
    pushSubscription: { findMany: vi.fn().mockResolvedValue(subs), deleteMany: vi.fn().mockResolvedValue({ count: 1 }) },
    userRole: { findMany: vi.fn().mockResolvedValue([{ userId: 'a1' }, { userId: 'a2' }]) },
  };
  const config = { get: (k: string) => ({ VAPID_PUBLIC_KEY: keys ? 'pub' : '', VAPID_PRIVATE_KEY: keys ? 'priv' : '', VAPID_SUBJECT: 'mailto:x@y.z' })[k] };
  return { prisma, svc: new NotificationsService(prisma as never, config as never) };
};
const tick = () => new Promise((r) => setTimeout(r, 0));

describe('NotificationsService', () => {
  it('stores the notification with its link and skips push when VAPID keys are missing', async () => {
    send.mockClear();
    const { prisma, svc } = make(false);
    await svc.notify('u1', { type: 'T', title: 'Hi', message: 'm', link: '/x' });
    expect(prisma.notification.create).toHaveBeenCalledWith({ data: expect.objectContaining({ userId: 'u1', metadata: { link: '/x' } }) });
    expect(svc.pushEnabled).toBe(false);
    expect(svc.publicKey).toBeNull();
    await tick();
    expect(send).not.toHaveBeenCalled();
  });

  it('pushes to every subscribed browser when push is configured', async () => {
    send.mockClear(); send.mockResolvedValue({});
    const { svc } = make(true, [{ endpoint: 'https://e/1', p256dh: 'k', auth: 'a' }, { endpoint: 'https://e/2', p256dh: 'k', auth: 'a' }]);
    await svc.notify('u1', { type: 'T', title: 'Hi', message: 'm' });
    await tick();
    expect(send).toHaveBeenCalledTimes(2);
    expect(JSON.parse(send.mock.calls[0]![1] as string)).toMatchObject({ title: 'Hi', body: 'm', url: '/overview' });
  });

  it('removes a subscription the push service reports as gone', async () => {
    send.mockReset(); send.mockRejectedValue(Object.assign(new Error('gone'), { statusCode: 410 }));
    const { prisma, svc } = make(true, [{ endpoint: 'https://e/1', p256dh: 'k', auth: 'a' }]);
    await svc.notify('u1', { type: 'T', title: 'Hi', message: 'm' });
    await tick(); await tick();
    expect(prisma.pushSubscription.deleteMany).toHaveBeenCalledWith({ where: { endpoint: 'https://e/1' } });
  });

  it('never throws when storing fails, so the triggering action is not broken', async () => {
    const { prisma, svc } = make(false);
    prisma.notification.create.mockRejectedValue(new Error('db down'));
    await expect(svc.notify('u1', { type: 'T', title: 'Hi', message: 'm' })).resolves.toBeUndefined();
  });

  it('notifies every admin once', async () => {
    const { prisma, svc } = make(false);
    await svc.notifyAdmins({ type: 'T', title: 'Hi', message: 'm' });
    expect(prisma.notification.create).toHaveBeenCalledTimes(2);
  });
});
