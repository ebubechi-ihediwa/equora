import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import * as kit from './services/wallet-kit';
import type { NetworkState } from './services/wallet-kit';

export interface WalletState {
  /** requestId of the newest connect attempt; results of superseded/cancelled attempts are ignored. */
  attempt: string | null;
  status: 'disconnected' | 'connecting' | 'connected' | 'error';
  providerId: string | null;
  address: string | null;
  networkState: NetworkState;
  networkPassphrase: string | null;
  error: string | null;
}
const initialState: WalletState = { attempt: null, status: 'disconnected', providerId: null, address: null, networkState: 'unknown', networkPassphrase: null, error: null };

/** A wallet popup that is closed or blocked may never settle; don't leave the UI waiting forever. */
const CONNECT_TIMEOUT_MS = 90_000;
const withTimeout = <T,>(p: Promise<T>, ms: number): Promise<T> =>
  new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('The wallet did not respond. Close any open wallet window and try again.')), ms);
    p.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
  });

export const connectWallet = createAsyncThunk('wallet/connect', async (providerId: string, { rejectWithValue }) => {
  try {
    const { address } = await withTimeout(kit.connectProvider(providerId), CONNECT_TIMEOUT_MS);
    const net = await kit.readNetwork();
    return { providerId, address, net };
  } catch (e) {
    return rejectWithValue(kit.normalizeWalletError(e).message);
  }
});

export const restoreWallet = createAsyncThunk('wallet/restore', async () => {
  const restored = await kit.restoreConnection();
  if (!restored) return null;
  return { ...restored, net: await kit.readNetwork() };
});

export const refreshWalletNetwork = createAsyncThunk('wallet/refreshNetwork', () => kit.readNetwork());

export const disconnectWalletThunk = createAsyncThunk('wallet/disconnect', () => kit.disconnectWallet());

const slice = createSlice({
  name: 'wallet',
  initialState,
  reducers: {
    clearWalletError: (s) => { s.error = null; if (s.status === 'error') s.status = 'disconnected'; },
    /** User abandoned a pending connection (closed the popup / modal). */
    cancelConnect: (s) => { if (s.status === 'connecting') { s.status = 'disconnected'; s.attempt = null; } },
  },
  extraReducers: (b) => {
    b.addCase(connectWallet.pending, (s, a) => { s.status = 'connecting'; s.error = null; s.attempt = a.meta.requestId; });
    b.addCase(connectWallet.fulfilled, (s, a) => {
      if (s.attempt !== a.meta.requestId) return; // superseded or cancelled
      s.attempt = null; s.status = 'connected'; s.providerId = a.payload.providerId; s.address = a.payload.address;
      s.networkState = a.payload.net.state; s.networkPassphrase = a.payload.net.passphrase;
    });
    // A failed or rejected connection must never leave a "connected" state behind.
    b.addCase(connectWallet.rejected, (s, a) => { if (s.attempt !== a.meta.requestId) return; Object.assign(s, initialState, { status: 'error', error: (a.payload as string) ?? 'Could not connect the wallet.' }); });
    b.addCase(restoreWallet.fulfilled, (s, a) => {
      if (!a.payload) return;
      s.status = 'connected'; s.providerId = a.payload.providerId; s.address = a.payload.address;
      s.networkState = a.payload.net.state; s.networkPassphrase = a.payload.net.passphrase;
    });
    b.addCase(refreshWalletNetwork.fulfilled, (s, a) => { s.networkState = a.payload.state; s.networkPassphrase = a.payload.passphrase; });
    b.addCase(disconnectWalletThunk.fulfilled, () => initialState);
  },
});
export const { clearWalletError, cancelConnect } = slice.actions;
export const walletReducer = slice.reducer;
