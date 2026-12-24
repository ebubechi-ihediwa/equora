'use client';
import { Bell, BellOff, BellRing, CheckCheck } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { useMarkAllNotificationsReadMutation, useMarkNotificationReadMutation, useNotificationsQuery, type NotificationDto } from './notifications-api';
import { usePush } from './use-push';

function ago(iso: string): string {
  const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return new Date(iso).toLocaleDateString();
}

export function NotificationBell() {
  const router = useRouter();
  const { data } = useNotificationsQuery(undefined, { pollingInterval: 20_000, skipPollingIfUnfocused: true });
  const [markRead] = useMarkNotificationReadMutation();
  const [markAll] = useMarkAllNotificationsReadMutation();
  const push = usePush();
  const unread = data?.unread ?? 0;

  // Toast what arrived while the page was open. The first load only records what is already there.
  const seen = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (!data) return;
    if (seen.current === null) { seen.current = new Set(data.items.map((n) => n.id)); return; }
    for (const n of data.items) {
      if (seen.current.has(n.id)) continue;
      seen.current.add(n.id);
      if (!n.isRead) toast(n.title, { description: n.message, action: n.metadata?.link ? { label: 'Open', onClick: () => router.push(n.metadata!.link!) } : undefined });
    }
  }, [data, router]);

  const open = (n: NotificationDto) => {
    if (!n.isRead) void markRead(n.id);
    if (n.metadata?.link) router.push(n.metadata.link);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}>
          <Bell aria-hidden />
          {unread > 0 && <span aria-hidden className="absolute right-1 top-1 flex min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-semibold leading-4 text-canvas">{unread > 9 ? '9+' : unread}</span>}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[22rem] max-w-[92vw] p-0">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <p className="text-body font-semibold">Notifications</p>
          <button type="button" disabled={!unread} onClick={() => void markAll()} className="flex items-center gap-1 text-label text-brand hover:underline disabled:cursor-default disabled:text-fg-disabled disabled:no-underline"><CheckCheck className="size-3.5" aria-hidden /> Mark all read</button>
        </div>
        <ul className="max-h-96 overflow-y-auto">
          {!data?.items.length ? (
            <li className="px-4 py-8 text-center text-body-sm text-fg-tertiary">Nothing yet. Approvals, matches and settlements show up here.</li>
          ) : data.items.map((n) => (
            <li key={n.id}>
              <button type="button" onClick={() => open(n)} className={cn('flex w-full gap-3 border-b border-border px-4 py-3 text-left transition-colors last:border-0 hover:bg-surface-raised', !n.isRead && 'bg-brand-tile/30')}>
                <span aria-hidden className={cn('mt-1.5 size-2 shrink-0 rounded-full', n.isRead ? 'bg-transparent' : 'bg-brand')} />
                <span className="min-w-0 flex-1">
                  <span className="block text-body-sm font-medium">{n.title}</span>
                  <span className="mt-0.5 block text-label text-fg-muted">{n.message}</span>
                  <span className="mt-1 block text-micro text-fg-tertiary">{ago(n.createdAt)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <div className="border-t border-border px-4 py-3 text-label">
          {push.state === 'on' && <div className="flex items-center justify-between gap-2 text-fg-muted"><span className="flex items-center gap-1.5"><BellRing className="size-3.5 text-brand" aria-hidden /> Push is on for this browser</span><button type="button" disabled={push.busy} onClick={() => void push.disable()} className="text-brand hover:underline">Turn off</button></div>}
          {push.state === 'off' && <div className="flex items-center justify-between gap-2 text-fg-muted"><span>Get alerts even when Equora is closed</span><Button size="sm" variant="secondary" loading={push.busy} onClick={() => void push.enable()}>Turn on push</Button></div>}
          {push.state === 'blocked' && <p className="flex items-start gap-1.5 text-fg-muted"><BellOff className="mt-0.5 size-3.5 shrink-0" aria-hidden /> Push is blocked in your browser settings for this site.</p>}
          {push.state === 'unsupported' && <p className="text-fg-muted">This browser does not support push notifications.</p>}
          {push.state === 'unavailable' && <p className="text-fg-muted">Push is not configured on this server. In-app notifications still work.</p>}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
