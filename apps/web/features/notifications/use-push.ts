'use client';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { usePushConfigQuery, usePushSubscribeMutation, usePushUnsubscribeMutation } from './notifications-api';

export type PushState = 'unsupported' | 'unavailable' | 'blocked' | 'off' | 'on';

const toKey = (b64: string): Uint8Array<ArrayBuffer> => {
  const raw = atob(b64.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(b64.length / 4) * 4, '='));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
};
const supported = () => typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

/** Browser push on/off for this device. Asking permission needs a click, so enabling is always an explicit action. */
export function usePush() {
  const { data: cfg } = usePushConfigQuery();
  const [subscribe] = usePushSubscribeMutation();
  const [unsubscribe] = usePushUnsubscribeMutation();
  const [state, setState] = useState<PushState>('off');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    void (async () => {
      if (!supported()) return live && setState('unsupported');
      if (cfg && !cfg.publicKey) return live && setState('unavailable');
      if (Notification.permission === 'denied') return live && setState('blocked');
      const reg = await navigator.serviceWorker.getRegistration('/sw.js');
      const sub = await reg?.pushManager.getSubscription();
      if (live) setState(sub && Notification.permission === 'granted' ? 'on' : 'off');
    })();
    return () => { live = false; };
  }, [cfg]);

  const enable = useCallback(async () => {
    if (!cfg?.publicKey) return;
    setBusy(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') { setState(permission === 'denied' ? 'blocked' : 'off'); return; }
      const reg = await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) ?? await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toKey(cfg.publicKey) });
      const j = sub.toJSON();
      await subscribe({ endpoint: sub.endpoint, p256dh: j.keys?.p256dh ?? '', auth: j.keys?.auth ?? '' }).unwrap();
      setState('on');
      toast.success('Push notifications are on for this browser');
    } catch (e) {
      toast.error((e as { message?: string }).message ?? 'Could not turn on push notifications');
    } finally { setBusy(false); }
  }, [cfg, subscribe]);

  const disable = useCallback(async () => {
    setBusy(true);
    try {
      const reg = await navigator.serviceWorker.getRegistration('/sw.js');
      const sub = await reg?.pushManager.getSubscription();
      if (sub) { await unsubscribe({ endpoint: sub.endpoint }).unwrap().catch(() => undefined); await sub.unsubscribe(); }
      setState('off');
    } finally { setBusy(false); }
  }, [unsubscribe]);

  return { state, busy, enable, disable };
}
