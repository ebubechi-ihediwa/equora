/** Stellar network configuration shared by web and api. Testnet is the only supported network in the MVP. */
export const TESTNET_PASSPHRASE = 'Test SDF Network ; September 2015';
export const TESTNET_RPC_URL = 'https://soroban-testnet.stellar.org';
export const TESTNET_HORIZON_URL = 'https://horizon-testnet.stellar.org';

export type StellarNetworkName = 'TESTNET';

export const SUPPORTED_NETWORK: StellarNetworkName = 'TESTNET';

/** Ed25519 public key (G...) — 56 chars of base32. Structural check only; checksum is validated with the SDK. */
export const STELLAR_PUBLIC_KEY_RE = /^G[A-Z2-7]{55}$/;

export const DEMO_PAYMENT_ASSET = {
  code: 'DUSD',
  name: 'Equora Demo Dollar',
  decimals: 7,
  disclosure:
    'DUSD is a demonstration asset on Stellar Testnet. It is not USDC, has no monetary value and is not redeemable.',
} as const;

export const DEMO_DISCLOSURE =
  'Demo only. Equity tokens on Equora are fictional Stellar Testnet assets. They do not represent legally recognised ownership in any real company or security.';
