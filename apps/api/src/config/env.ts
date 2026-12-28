import { z } from 'zod';
import { TESTNET_HORIZON_URL, TESTNET_PASSPHRASE, TESTNET_RPC_URL } from '@equora/shared';

const bool = z
  .enum(['true', 'false'])
  .default('false')
  .transform((v) => v === 'true');

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  DATABASE_URL: z.string().url(),
  /** HMAC secret for access tokens. Must be long and random in every real environment. */
  AUTH_SECRET: z.string().min(32, 'AUTH_SECRET must be at least 32 characters'),
  ACCESS_TOKEN_TTL_SECONDS: z.coerce.number().int().positive().default(900),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(14),
  /** Comma-separated list of allowed browser origins. */
  CORS_ORIGINS: z.string().default('http://localhost:3000'),
  COOKIE_SECURE: bool,
  COOKIE_SAMESITE: z.enum(['lax', 'strict', 'none']).default('lax'),
  RATE_LIMIT_ENABLED: z.enum(['true', 'false']).default('true').transform((v) => v === 'true'),
  SWAGGER_ENABLED: z.enum(['true', 'false']).default('true').transform((v) => v === 'true'),
  STELLAR_NETWORK: z.literal('TESTNET').default('TESTNET'),
  STELLAR_NETWORK_PASSPHRASE: z.literal(TESTNET_PASSPHRASE).default(TESTNET_PASSPHRASE),
  STELLAR_RPC_URL: z.string().url().default(TESTNET_RPC_URL),
  HORIZON_URL: z.string().url().default(TESTNET_HORIZON_URL),
  /** Testnet faucet that creates and funds a classic account; used by the in-app "Fund account" step. */
  FRIENDBOT_URL: z.string().url().default('https://friendbot.stellar.org'),
  /** Optional CoinGecko demo key (free). Without it the public endpoint is used and throttles quickly. */
  COINGECKO_API_KEY: z.string().optional(),
  /** Web Push (VAPID). Without the key pair push is switched off and only in-app notifications are delivered. */
  VAPID_PUBLIC_KEY: z.string().optional(),
  VAPID_PRIVATE_KEY: z.string().optional(),
  VAPID_SUBJECT: z.string().default('mailto:admin@example.com'),
  WALLET_CHALLENGE_TTL_SECONDS: z.coerce.number().int().positive().default(300),
  // Populated from M2 onward.
  EQUITY_TOKEN_CONTRACT_ID: z.string().optional(),
  OFFERING_CONTRACT_ID: z.string().optional(),
  EXCHANGE_CONTRACT_ID: z.string().optional(),
  PAYMENT_ASSET_ID: z.string().optional(),
  /** Server-side platform signer; only for operations the platform itself must authorise (never user funds). */
  PLATFORM_SIGNER_SECRET: z.string().optional(),
  /** Deploy token + offering contracts automatically when an admin approves an offering. Set to "false" to paste IDs by hand. */
  /** Read token events from the chain and keep holdings in step. */
  EVENT_INDEXER: z.enum(['true', 'false']).default('true'),
  EVENT_INDEXER_INTERVAL_MS: z.coerce.number().int().min(2000).optional(),
  /** SEP-40 price oracle (e.g. Reflector) used as the reference price for offerings that name a feed symbol. */
  ORACLE_CONTRACT_ID: z.string().regex(/^C[A-Z2-7]{55}$/).optional(),
  ORACLE_MAX_AGE_SECONDS: z.coerce.number().int().min(30).optional(),
  /** Reject limit orders further than this from the reference price. Set PRICE_BANDS=false to disable. */
  PRICE_BANDS: z.enum(['true', 'false']).default('true'),
  ORACLE_BAND_BPS: z.coerce.number().int().min(10).max(9000).optional(),
  MARKET_BAND_BPS: z.coerce.number().int().min(10).max(9000).optional(),
  OPENING_BAND_BPS: z.coerce.number().int().min(10).max(9000).optional(),
  /** Experimental passkey smart wallets (OpenZeppelin smart account, WebAuthn). Off by default. */
  PASSKEYS_ENABLED: z.enum(['true', 'false']).default('false'),
  PASSKEY_ACCOUNT_WASM_HASH: z.string().length(64).default('c514d35ea67eaea9bfc1fb3327854c0c06111bc1ddebd4fe217c504c1004b9e1'),
  PASSKEY_VERIFIER_ID: z.string().default('CC7EKIHQP3TN4CARQDND6CEOY2UXLWWC2X5GHTD5NLAT7BG5GPZIOM3F'),
  AUTO_DEPLOY_OFFERINGS: z.enum(['true', 'false']).default('true'),
  /** Directory holding the compiled equity_token.wasm / offering.wasm. Defaults to contracts/target/wasm32v1-none/release. */
  CONTRACTS_WASM_DIR: z.string().optional(),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(raw: Record<string, unknown>): Env {
  const parsed = envSchema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Invalid environment configuration:\n${issues}`);
  }
  const env = parsed.data;
  if (env.NODE_ENV === 'production') {
    if (!env.COOKIE_SECURE) throw new Error('COOKIE_SECURE must be true in production');
    if (/change|secret|example/i.test(env.AUTH_SECRET)) {
      throw new Error('AUTH_SECRET looks like a placeholder; set a random value in production');
    }
  }
  if (env.COOKIE_SAMESITE === 'none' && !env.COOKIE_SECURE) {
    throw new Error('COOKIE_SAMESITE=none requires COOKIE_SECURE=true');
  }
  return env;
}
