import { describe, expect, it } from 'vitest';
import { cancelConnect, connectWallet, disconnectWalletThunk, refreshWalletNetwork, walletReducer, type WalletState } from './wallet-slice';

const start = (): WalletState => walletReducer(undefined, { type: '@@init' });
const net = { state: 'ok' as const, passphrase: 'Test SDF Network ; September 2015' };
const ADDR = 'G' + 'A'.repeat(55);

describe('wallet state machine', () => {
  it('starts disconnected', () => expect(start()).toMatchObject({ status: 'disconnected', address: null }));

  it('connects only on a fulfilled attempt', () => {
    let s = walletReducer(start(), connectWallet.pending('r1', 'freighter'));
    expect(s.status).toBe('connecting'); expect(s.address).toBeNull();
    s = walletReducer(s, connectWallet.fulfilled({ providerId: 'freighter', address: ADDR, net }, 'r1', 'freighter'));
    expect(s).toMatchObject({ status: 'connected', address: ADDR, networkState: 'ok' });
  });

  it('a rejected or failed connection NEVER leaves a connected state', () => {
    let s = walletReducer(start(), connectWallet.pending('r1', 'x'));
    s = walletReducer(s, connectWallet.rejected(null, 'r1', 'x', 'The request was rejected in your wallet.'));
    expect(s).toMatchObject({ status: 'error', address: null, error: 'The request was rejected in your wallet.' });
  });

  it('ignores the result of a cancelled attempt (no ghost connection)', () => {
    let s = walletReducer(start(), connectWallet.pending('r1', 'albedo'));
    s = walletReducer(s, cancelConnect());
    expect(s.status).toBe('disconnected');
    s = walletReducer(s, connectWallet.fulfilled({ providerId: 'albedo', address: ADDR, net }, 'r1', 'albedo'));
    expect(s).toMatchObject({ status: 'disconnected', address: null });
  });

  it('latest attempt wins over a superseded one', () => {
    let s = walletReducer(start(), connectWallet.pending('r1', 'albedo'));
    s = walletReducer(s, connectWallet.pending('r2', 'xbull'));
    s = walletReducer(s, connectWallet.fulfilled({ providerId: 'albedo', address: ADDR, net }, 'r1', 'albedo'));
    expect(s.status).toBe('connecting'); // r1 ignored
    s = walletReducer(s, connectWallet.fulfilled({ providerId: 'xbull', address: ADDR, net }, 'r2', 'xbull'));
    expect(s).toMatchObject({ status: 'connected', providerId: 'xbull' });
  });

  it('records a wrong network and an unknown network distinctly', () => {
    let s = walletReducer(start(), connectWallet.pending('r1', 'x'));
    s = walletReducer(s, connectWallet.fulfilled({ providerId: 'x', address: ADDR, net: { state: 'mismatch', passphrase: 'Public Global Stellar Network ; September 2015' } }, 'r1', 'x'));
    expect(s.networkState).toBe('mismatch');
    s = walletReducer(s, refreshWalletNetwork.fulfilled({ state: 'unknown', passphrase: null }, 'r3'));
    expect(s.networkState).toBe('unknown');
  });

  it('disconnect clears everything', () => {
    let s = walletReducer(start(), connectWallet.pending('r1', 'x'));
    s = walletReducer(s, connectWallet.fulfilled({ providerId: 'x', address: ADDR, net }, 'r1', 'x'));
    s = walletReducer(s, disconnectWalletThunk.fulfilled(undefined, 'r4'));
    expect(s).toMatchObject({ status: 'disconnected', address: null, providerId: null });
  });
});
