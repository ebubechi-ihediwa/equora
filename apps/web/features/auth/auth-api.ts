import type { AuthUser } from '@equora/shared';
import { api, type SessionResponse } from '@/store/api';
import { sessionEnded, sessionStarted } from '@/store/auth-slice';

export const authApi = api.injectEndpoints({
  endpoints: (b) => ({
    login: b.mutation<SessionResponse, { email: string; password: string }>({
      query: (body) => ({ url: '/auth/login', method: 'POST', body }),
      onQueryStarted: async (_, { dispatch, queryFulfilled }) => {
        // A failed attempt is surfaced to the caller via .unwrap(); swallowing it here avoids an unhandled rejection.
        try {
          const { data } = await queryFulfilled;
          dispatch(sessionStarted({ accessToken: data.accessToken, user: data.user }));
        } catch { /* handled by the caller */ }
      },
    }),
    register: b.mutation<SessionResponse, { email: string; password: string; displayName: string; role: 'INVESTOR' | 'ISSUER' }>({
      query: (body) => ({ url: '/auth/register', method: 'POST', body }),
      onQueryStarted: async (_, { dispatch, queryFulfilled }) => {
        // A failed attempt is surfaced to the caller via .unwrap(); swallowing it here avoids an unhandled rejection.
        try {
          const { data } = await queryFulfilled;
          dispatch(sessionStarted({ accessToken: data.accessToken, user: data.user }));
        } catch { /* handled by the caller */ }
      },
    }),
    logout: b.mutation<void, void>({
      query: () => ({ url: '/auth/logout', method: 'POST', responseHandler: 'text' }),
      onQueryStarted: async (_, { dispatch, queryFulfilled }) => {
        try { await queryFulfilled; } catch { /* sign out locally regardless */ } finally { dispatch(sessionEnded()); dispatch(api.util.resetApiState()); }
      },
    }),
    me: b.query<AuthUser, void>({ query: () => '/auth/me', providesTags: ['Me'] }),
  }),
});
export const { useLoginMutation, useRegisterMutation, useLogoutMutation } = authApi;
