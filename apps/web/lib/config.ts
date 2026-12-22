import { TESTNET_PASSPHRASE } from '@equora/shared';

/** Public configuration only. Nothing here may be a secret. */
export const config = {
  apiUrl: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4010/api/v1',
  network: process.env.NEXT_PUBLIC_STELLAR_NETWORK ?? 'TESTNET',
  networkPassphrase: process.env.NEXT_PUBLIC_STELLAR_NETWORK_PASSPHRASE ?? TESTNET_PASSPHRASE,
  supportedWallets: (process.env.NEXT_PUBLIC_SUPPORTED_WALLETS ?? 'all').split(',').map((s) => s.trim()).filter(Boolean),
} as const;
