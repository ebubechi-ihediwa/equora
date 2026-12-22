import type { WalletDto } from '@equora/shared';
import { api } from '@/store/api';

export interface AssociateResponse { wallet: WalletDto; challenge: { id: string; message: string; expiresAt: string } }

export const walletsApi = api.injectEndpoints({
  endpoints: (b) => ({
    listWallets: b.query<WalletDto[], void>({ query: () => '/wallets', providesTags: ['Wallets'] }),
    associateWallet: b.mutation<AssociateResponse, { publicKey: string; walletProvider?: string }>({
      query: (body) => ({ url: '/wallets/associate', method: 'POST', body }),
    }),
    verifyWallet: b.mutation<WalletDto, { challengeId: string; signature: string }>({
      query: (body) => ({ url: '/wallets/verify', method: 'POST', body }),
      invalidatesTags: ['Wallets'],
    }),
  }),
});
export const { useListWalletsQuery, useAssociateWalletMutation, useVerifyWalletMutation } = walletsApi;
