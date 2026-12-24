import { api } from '@/store/api';

export interface NotificationDto {
  id: string; type: string; title: string; message: string; isRead: boolean; createdAt: string;
  metadata: { link?: string } | null;
}
export interface NotificationsPage { total: number; unread: number; page: number; pageSize: number; items: NotificationDto[] }

export const notificationsApi = api.injectEndpoints({
  endpoints: (b) => ({
    notifications: b.query<NotificationsPage, void>({ query: () => '/notifications?pageSize=15', providesTags: ['Notifications'] }),
    markNotificationRead: b.mutation<void, string>({
      query: (id) => ({ url: `/notifications/${id}/read`, method: 'POST' }),
      // Optimistic: the badge drops the moment it is clicked.
      async onQueryStarted(id, { dispatch, queryFulfilled }) {
        const undo = dispatch(notificationsApi.util.updateQueryData('notifications', undefined, (d) => {
          const n = d.items.find((x) => x.id === id);
          if (n && !n.isRead) { n.isRead = true; d.unread = Math.max(0, d.unread - 1); }
        }));
        // Re-sync once the server has written, so a refresh that was already in flight cannot bring back stale unread rows.
        queryFulfilled.then(() => dispatch(notificationsApi.util.invalidateTags(['Notifications']))).catch(undo.undo);
      },
    }),
    markAllNotificationsRead: b.mutation<void, void>({
      query: () => ({ url: '/notifications/read-all', method: 'POST' }),
      async onQueryStarted(_a, { dispatch, queryFulfilled }) {
        const undo = dispatch(notificationsApi.util.updateQueryData('notifications', undefined, (d) => { d.items.forEach((n) => { n.isRead = true; }); d.unread = 0; }));
        queryFulfilled.then(() => dispatch(notificationsApi.util.invalidateTags(['Notifications']))).catch(undo.undo);
      },
    }),
    pushConfig: b.query<{ publicKey: string | null }, void>({ query: () => '/notifications/push/config' }),
    pushSubscribe: b.mutation<void, { endpoint: string; p256dh: string; auth: string }>({ query: (body) => ({ url: '/notifications/push/subscribe', method: 'POST', body }) }),
    pushUnsubscribe: b.mutation<void, { endpoint: string }>({ query: (body) => ({ url: '/notifications/push/subscribe', method: 'DELETE', body }) }),
  }),
});
export const {
  useNotificationsQuery, useMarkNotificationReadMutation, useMarkAllNotificationsReadMutation,
  usePushConfigQuery, usePushSubscribeMutation, usePushUnsubscribeMutation,
} = notificationsApi;
