import { createApi, type BaseQueryFn, type FetchArgs, type FetchBaseQueryError, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { ApiResponse, AuthUser } from '@equora/shared';
import { config } from '@/lib/config';
import { sessionEnded, sessionStarted, tokenRefreshed, type AuthState } from './auth-slice';

export interface ApiError { status: number | string; code: string; message: string; details?: unknown }

const raw = fetchBaseQuery({
  baseUrl: config.apiUrl,
  credentials: 'include',
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as { auth: AuthState }).auth.accessToken;
    if (token) headers.set('authorization', `Bearer ${token}`);
    headers.set('x-equora-client', 'web');
    return headers;
  },
});

/** Refresh tokens rotate and reuse revokes the session, and the cookie is shared by every tab: tabs must refresh one at a time. */
export const exclusiveRefresh = <T,>(fn: () => Promise<T>): Promise<T> =>
  typeof navigator !== 'undefined' && navigator.locks ? navigator.locks.request('equora-refresh', fn) as Promise<T> : fn();

let refreshing: Promise<boolean> | null = null; // single-flight: one refresh for many concurrent 401s

const toApiError = (e: FetchBaseQueryError): ApiError => {
  const body = (e as { data?: ApiResponse<unknown> }).data;
  if (body && typeof body === 'object' && 'success' in body && body.success === false) {
    return { status: e.status, code: body.error.code, message: body.error.message, details: body.error.details };
  }
  if (e.status === 'FETCH_ERROR') return { status: 'FETCH_ERROR', code: 'NETWORK_ERROR', message: 'Cannot reach the Equora API. Check your connection and try again.' };
  return { status: e.status, code: 'ERROR', message: 'Unexpected response from the server.' };
};

/** Unwraps the `{success,data}` envelope, normalises errors, and transparently refreshes an expired access token once. */
const baseQuery: BaseQueryFn<string | FetchArgs, unknown, ApiError> = async (args, api, extra) => {
  let res = await raw(args, api, extra);
  const url = typeof args === 'string' ? args : args.url;
  if (res.error?.status === 401 && !url.startsWith('/auth/')) {
    refreshing ??= exclusiveRefresh(async () => {
      const r = await raw({ url: '/auth/refresh', method: 'POST' }, api, extra);
      const env = r.data as ApiResponse<{ accessToken: string }> | undefined;
      if (env?.success) { api.dispatch(tokenRefreshed(env.data.accessToken)); return true; }
      api.dispatch(sessionEnded());
      return false;
    }).finally(() => { refreshing = null; });
    if (await refreshing) res = await raw(args, api, extra);
  }
  if (res.error) return { error: toApiError(res.error) };
  const env = res.data as ApiResponse<unknown>;
  return env?.success ? { data: env.data } : { error: { status: 500, code: 'BAD_ENVELOPE', message: 'Unexpected response from the server.' } };
};

export const api = createApi({
  reducerPath: 'api',
  baseQuery,
  invalidationBehavior: 'immediately', // the default waits for every in-flight request, so one slow request could leave a list stale after an action
  tagTypes: ['Notifications', 'Funding', 'Wallets', 'Companies', 'Me', 'Offerings', 'Portfolio', 'Txs', 'Issuer', 'Admin', 'Eligibility', 'Markets', 'Orders', 'Trades'],
  endpoints: () => ({}),
});

export interface SessionResponse { accessToken: string; expiresIn: number; user: AuthUser }
export { sessionStarted };
