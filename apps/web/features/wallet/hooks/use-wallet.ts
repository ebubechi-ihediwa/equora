'use client';
import { useCallback } from 'react';
import { config } from '@/lib/config';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setWalletModal } from '@/store/ui-slice';
import { useAssociatePasskeyMutation, useAssociateWalletMutation, useListWalletsQuery, useRelayPasskeyMutation, useVerifyPasskeyMutation, useVerifyWalletMutation } from '../wallet-api';
import { connectWallet, disconnectWalletThunk, refreshWalletNetwork } from '../wallet-slice';
import { isPasskeyProvider, normalizeWalletError, setPasskeyRelay, signOwnershipMessage, signPasskeyEntry } from '../services/wallet-kit';

export function useWallet() {
  const dispatch = useAppDispatch();
  const wallet = useAppSelector((s) => s.wallet);
  const authed = useAppSelector((s) => s.auth.status === 'authenticated');
  const { data: wallets } = useListWalletsQuery(undefined, { skip: !authed });
  const [associate] = useAssociateWalletMutation();
  const [verify] = useVerifyWalletMutation();
  const [associatePasskey] = useAssociatePasskeyMutation();
  const [verifyPasskey] = useVerifyPasskeyMutation();
  const [relay] = useRelayPasskeyMutation();
  // A new passkey wallet is deployed through the signed-in user's API session, with fees sponsored by the platform.
  setPasskeyRelay(async (func, auth) => { const r = await relay({ func, auth }).unwrap(); return { hash: r.hash, ledger: r.ledger }; });

  /** Verified = this exact address has passed a server-checked signature for the signed-in account. */
  const isVerified = !!wallet.address && !!wallets?.some((w) => w.publicKey === wallet.address && w.isVerified);
  /** Signing is only allowed on a known-correct network. An unknown network is surfaced, not assumed fine. */
  const canTransact = wallet.status === 'connected' && wallet.networkState !== 'mismatch';

  const open = useCallback(() => dispatch(setWalletModal(true)), [dispatch]);
  const connect = useCallback((id: string) => dispatch(connectWallet(id)).unwrap(), [dispatch]);
  const disconnect = useCallback(() => dispatch(disconnectWalletThunk()), [dispatch]);
  const recheckNetwork = useCallback(() => dispatch(refreshWalletNetwork()), [dispatch]);

  /** Ownership proof: server challenge -> wallet signs (SEP-53) -> server verifies. Connection alone proves nothing. */
  const verifyOwnership = useCallback(async (): Promise<{ ok: true } | { ok: false; message: string }> => {
    if (!wallet.address) return { ok: false, message: 'Connect a wallet first.' };
    try {
      if (isPasskeyProvider(wallet.providerId)) {
        const { challenge } = await associatePasskey({ publicKey: wallet.address }).unwrap();
        const signedEntry = await signPasskeyEntry(challenge.entryXdr, challenge.validUntil);
        await verifyPasskey({ challengeId: challenge.id, signedEntry }).unwrap();
        return { ok: true };
      }
      const { challenge } = await associate({ publicKey: wallet.address, walletProvider: wallet.providerId ?? undefined }).unwrap();
      const signature = await signOwnershipMessage(challenge.message, wallet.address);
      await verify({ challengeId: challenge.id, signature }).unwrap();
      return { ok: true };
    } catch (e) {
      const apiErr = e as { message?: string; code?: string };
      return { ok: false, message: apiErr?.code ? (apiErr.message ?? 'Verification failed.') : normalizeWalletError(e).message };
    }
  }, [associate, verify, associatePasskey, verifyPasskey, wallet.address, wallet.providerId]);

  return { ...wallet, expectedNetwork: config.network, isVerified, canTransact, open, connect, disconnect, recheckNetwork, verifyOwnership };
}
