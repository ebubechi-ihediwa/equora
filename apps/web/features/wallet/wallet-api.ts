import type { WalletDto } from '@equora/shared';
import { api } from '@/store/api';

export interface AssociateResponse { wallet: WalletDto; challenge: { id: string; message: string; expiresAt: string } }

export const walletsApi = api.injectEndpoints({
  endpoints: (b) => ({
    listWallets: b.query<WalletDto[], void>({ query: () => '/wallets', providesTags: ['Wallets'] }),
    associateWallet: b.mutation<AssociateResponse, { publicKey: string; walletProvider?: string }>({
      query: (body) => ({ url: '/wallets/associate', method: 'POST', body }),
    }),
    walletAccount: b.query<{ publicKey: string; funded: boolean }, string>({ query: (id) => `/wallets/${id}/account`, providesTags: ['Funding'] }),
    fundWallet: b.mutation<{ publicKey: string; funded: boolean }, string>({ query: (id) => ({ url: `/wallets/${id}/fund`, method: 'POST' }), invalidatesTags: ['Funding'] }),
    verifyWallet: b.mutation<WalletDto, { challengeId: string; signature: string }>({
      query: (body) => ({ url: '/wallets/verify', method: 'POST', body }),
      invalidatesTags: ['Wallets'],
    }),
  }),
});
export const { useWalletAccountQuery, useFundWalletMutation, useListWalletsQuery, useAssociateWalletMutation, useVerifyWalletMutation } = walletsApi;
