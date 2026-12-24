'use client';
import { toast } from 'sonner';
import { useFundWalletMutation, useListWalletsQuery, useWalletAccountQuery } from '../wallet-api';
import { useWallet } from './use-wallet';

/**
 * A Stellar account must exist on the ledger before it can authorise anything. Wallets that were never funded show balances
 * (tokens live in contracts) but cannot sign a settlement, so trading and subscribing are blocked with a way to fix it.
 */
export function useAccountFunding() {
  const w = useWallet();
  const { data: wallets } = useListWalletsQuery(undefined, { skip: !w.isVerified });
  const id = wallets?.find((x) => x.publicKey === w.address)?.id;
  const { data } = useWalletAccountQuery(id ?? '', { skip: !id || !w.isVerified });
  const [fundWallet, { isLoading: funding }] = useFundWalletMutation();
  const needsFunding = data?.funded === false;
  const fund = () => {
    if (!id) return;
    fundWallet(id).unwrap().then((r) => (r.funded ? toast.success('Account funded with Testnet XLM') : toast.error('The account is not visible on the network yet. Try again in a few seconds.'))).catch((e: { message?: string }) => toast.error(e.message ?? 'Funding failed'));
  };
  return { needsFunding, fund, funding };
}
