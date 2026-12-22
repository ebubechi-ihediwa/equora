// @vitest-environment node
import { configureStore } from '@reduxjs/toolkit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from './api';
import { authReducer, sessionStarted } from './auth-slice';

const ok = (data: unknown) => new Response(JSON.stringify({ success: true, data }), { status: 200, headers: { 'content-type': 'application/json' } });
const fail = (status: number, code: string, message: string) => new Response(JSON.stringify({ success: false, error: { code, message } }), { status, headers: { 'content-type': 'application/json' } });

const probe = api.injectEndpoints({ endpoints: (b) => ({ probe: b.query<{ n: number }, number>({ query: (n) => `/probe/${n}` }) }) });
const makeStore = () => configureStore({ reducer: { [api.reducerPath]: api.reducer, auth: authReducer }, middleware: (g) => g().concat(api.middleware) });

describe('api base query', () => {
  const fetchMock = vi.fn<(req: Request) => Promise<Response>>();
  beforeEach(() => { fetchMock.mockReset(); vi.stubGlobal('fetch', (r: Request) => fetchMock(r)); });
  afterEach(() => vi.unstubAllGlobals());

  it('unwraps the success envelope and sends the bearer token + CSRF client header', async () => {
    const store = makeStore();
    store.dispatch(sessionStarted({ accessToken: 'tok', user: { id: '1', email: 'a@b.c', displayName: 'A', roles: ['INVESTOR'] } }));
    fetchMock.mockResolvedValue(ok({ n: 1 }));
    const res = await store.dispatch(probe.endpoints.probe.initiate(1));
    expect(res.data).toEqual({ n: 1 });
    const req = fetchMock.mock.calls[0]![0];
    expect(req.headers.get('authorization')).toBe('Bearer tok'); expect(req.headers.get('x-equora-client')).toBe('web');
  });

  it('normalises API errors to { code, message }', async () => {
    const store = makeStore();
    fetchMock.mockResolvedValue(fail(403, 'INSUFFICIENT_ROLE', 'Nope.'));
    const res = await store.dispatch(probe.endpoints.probe.initiate(2));
    expect(res.error).toMatchObject({ status: 403, code: 'INSUFFICIENT_ROLE', message: 'Nope.' });
  });

  it('reports a network failure with an actionable message', async () => {
    const store = makeStore();
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    const res = await store.dispatch(probe.endpoints.probe.initiate(3));
    expect(res.error).toMatchObject({ code: 'NETWORK_ERROR' });
  });

  it('on 401: refreshes ONCE for concurrent requests, then retries them with the new token', async () => {
    const store = makeStore();
    store.dispatch(sessionStarted({ accessToken: 'old', user: { id: '1', email: 'a@b.c', displayName: 'A', roles: ['INVESTOR'] } }));
    let refreshes = 0;
    fetchMock.mockImplementation(async (req) => {
      const url = new URL(req.url).pathname;
      if (url.endsWith('/auth/refresh')) { refreshes++; await new Promise((r) => setTimeout(r, 20)); return ok({ accessToken: 'new' }); }
      return req.headers.get('authorization') === 'Bearer new' ? ok({ n: 7 }) : fail(401, 'INVALID_TOKEN', 'expired');
    });
    const results = await Promise.all([10, 11, 12].map((n) => store.dispatch(probe.endpoints.probe.initiate(n))));
    expect(results.every((r) => r.data?.n === 7)).toBe(true);
    expect(refreshes).toBe(1);
    expect(store.getState().auth.accessToken).toBe('new');
  });

  it('if refresh fails the session ends (no retry loop)', async () => {
    const store = makeStore();
    store.dispatch(sessionStarted({ accessToken: 'old', user: { id: '1', email: 'a@b.c', displayName: 'A', roles: ['INVESTOR'] } }));
    fetchMock.mockImplementation(async (req) => (new URL(req.url).pathname.endsWith('/auth/refresh') ? fail(401, 'REFRESH_REUSE', 'x') : fail(401, 'INVALID_TOKEN', 'expired')));
    const res = await store.dispatch(probe.endpoints.probe.initiate(20));
    expect(res.error).toMatchObject({ status: 401 });
    expect(store.getState().auth.status).toBe('anonymous');
  });
});
