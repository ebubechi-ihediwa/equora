import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { AuthUser } from '@equora/shared';

/** The access token lives in memory only (never localStorage); the refresh token is an httpOnly cookie. */
export interface AuthState {
  status: 'unknown' | 'authenticated' | 'anonymous';
  accessToken: string | null;
  user: AuthUser | null;
}
const initialState: AuthState = { status: 'unknown', accessToken: null, user: null };

const slice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    sessionStarted: (s, a: PayloadAction<{ accessToken: string; user: AuthUser }>) => {
      s.status = 'authenticated'; s.accessToken = a.payload.accessToken; s.user = a.payload.user;
    },
    tokenRefreshed: (s, a: PayloadAction<string>) => { s.accessToken = a.payload; },
    sessionEnded: (s) => { s.status = 'anonymous'; s.accessToken = null; s.user = null; },
  },
});
export const { sessionStarted, tokenRefreshed, sessionEnded } = slice.actions;
export const authReducer = slice.reducer;

export const homeForRoles = (roles: readonly string[]): string =>
  roles.includes('ADMIN') ? '/admin/overview' : roles.includes('ISSUER') && !roles.includes('INVESTOR') ? '/issuer/overview' : '/overview';
