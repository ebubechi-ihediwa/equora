import type { WalletDto } from '@equora/shared';
import { api } from '@/store/api';

export interface AssociateResponse { wallet: WalletDto; challenge: { id: string; message: string; expiresAt: string } }

export interface PasskeyAssociateResponse { wallet: WalletDto; challenge: { id: string; entryXdr: string; validUntil: number; expiresAt: string } }

export const walletsApi = api.injectEndpoints({
  endpoints: (b) => ({
    listWallets: b.query<WalletDto[], void>({ query: () => '/wallets', providesTags: ['Wallets'] }),
    associateWallet: b.mutation<AssociateResponse, { publicKey: string; walletProvider?: string }>({
      query: (body) => ({ url: '/wallets/associate', method: 'POST', body }),
    }),
    associatePasskey: b.mutation<PasskeyAssociateResponse, { publicKey: string }>({ query: (body) => ({ url: '/wallets/passkey/associate', method: 'POST', body }) }),
    verifyPasskey: b.mutation<WalletDto, { challengeId: string; signedEntry: string }>({ query: (body) => ({ url: '/wallets/passkey/verify', method: 'POST', body }), invalidatesTags: ['Wallets'] }),
    relayPasskey: b.mutation<{ success: boolean; hash: string; ledger: number }, { func: string; auth: string[] }>({ query: (body) => ({ url: '/passkey/relay', method: 'POST', body }) }),
    walletAccount: b.query<{ publicKey: string; funded: boolean }, string>({ query: (id) => `/wallets/${id}/account`, providesTags: ['Funding'] }),
    fundWallet: b.mutation<{ publicKey: string; funded: boolean }, string>({ query: (id) => ({ url: `/wallets/${id}/fund`, method: 'POST' }), invalidatesTags: ['Funding'] }),
    verifyWallet: b.mutation<WalletDto, { challengeId: string; signature: string }>({
      query: (body) => ({ url: '/wallets/verify', method: 'POST', body }),
      invalidatesTags: ['Wallets'],
    }),
  }),
});
export const { useAssociatePasskeyMutation, useVerifyPasskeyMutation, useRelayPasskeyMutation, useWalletAccountQuery, useFundWalletMutation, useListWalletsQuery, useAssociateWalletMutation, useVerifyWalletMutation } = walletsApi;
