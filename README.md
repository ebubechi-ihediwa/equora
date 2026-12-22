# Equora — The Web3 Equity Exchange

> **Demo only.** Equora is a hackathon MVP on **Stellar Testnet**. Companies are fictional. Equity tokens are demonstration assets with no monetary value and do **not** represent legally recognised ownership in any real company or security. The demo payment asset **DUSD is not USDC** and has no value.

Own a piece of what comes next. Companies issue tokenised equity in a **primary market** (fixed-price offerings); shareholders trade it in a **secondary market** (limit-order book) with **atomic, dual-authorised settlement on Soroban**.

| Milestone | State |
|---|---|
| M1 Foundation · M2 Discovery & issuance · M3 Secondary market & settlement | ✅ implemented and verified ([M1](docs/M1-REPORT.md), [M2](docs/M2-REPORT.md), [M3](docs/M3-REPORT.md)) |
| M4 Integration, hardening, documentation | ✅ see [docs/M4-REPORT.md](docs/M4-REPORT.md) |
| M4 hosted deployment (Vercel + Railway) | ⏳ prepared, **not yet deployed** — see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) |

## Demo-only asset model

- **Equity tokens** (e.g. `ASTRA`) are SEP-41 Soroban tokens with an on-chain *eligibility allowlist*: only wallets an Equora admin has approved can hold them. They are labelled as demonstration tokens everywhere in the UI.
- **DUSD** ("Demo Dollar") is a second token contract with no restrictions, mintable by the platform through a rate-limited demo faucet (once per hour). It stands in for a stablecoin so the exchange can be shown end to end. It is not USDC, not redeemable, and has no value.
- Nothing in Equora implies legal title, dividends, voting rights, or a regulated offering.

## Architecture

```
Next.js (apps/web) ──REST──▶ NestJS modular monolith (apps/api) ──▶ PostgreSQL (Prisma)
      │                              │                                   ▲
      └─ Stellar Wallets Kit         └─ Stellar RPC ─▶ Soroban           └── apps/worker (Postgres job queue)
         (the wallet signs)                 equity-token · offering · exchange contracts
```

Principles (each is tested):

- **The wallet signs.** Equora never sees a private key. Subscriptions are wallet-signed transactions. Trades are settled by **both parties signing their own Soroban authorisation entry** over the exact trade; the platform key only pays fees and cannot change the call.
- **The chain is authoritative.** PostgreSQL is a projection. A transaction is `CONFIRMED` only when the ledger reports success. Balances shown come from the chain.
- **A match is not a trade.** `MATCHED → SETTLEMENT_PENDING → SETTLED` (or `FAILED`, which releases the quantity). Only settled trades appear on the public tape or set the last price.
- **Exact money.** Integer base units (`bigint`; shares 0 decimals, DUSD 7 decimals) end to end; the API serialises them as strings; ESLint bans `parseFloat`.
- **Concurrency-safe matching.** Price-time priority, executed at the resting order's price, partial fills, no self-trades, Postgres advisory locks per market and per wallet, reservations derived from chain balance minus open orders and unsettled trades.

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind 4 · shadcn/ui · Redux Toolkit + RTK Query · NestJS 12 · Prisma 7 · PostgreSQL 17 · `@creit.tech/stellar-wallets-kit` · `@stellar/stellar-sdk` 17 · Rust + Soroban SDK 30 · pnpm workspaces + Turborepo · Vitest · Playwright (smoke). Deviations from the specs are recorded in [docs/DECISIONS.md](docs/DECISIONS.md) (D-1 … D-36).

## Repository layout

```
apps/web         Next.js frontend                 apps/api     NestJS API, Prisma schema, migrations, seed
apps/worker      Postgres-backed job worker       packages/shared  money maths, enums, network config
contracts/       Soroban contracts + deployments  deploy/       Dockerfiles for Railway
docs/            specs, decisions, milestone reports, deployment & demo guides
scripts/         dev-db.ps1 (project-local PostgreSQL on Windows)
```

## Local setup

Prerequisites: Node ≥ 22, pnpm 10, PostgreSQL 17 (Windows binaries at `C:\Program Files\PostgreSQL\17`, or any Postgres via `DATABASE_URL`). For contracts: Rust (`wasm32v1-none` target) and the Stellar CLI.

```bash
pnpm install
pwsh scripts/dev-db.ps1 init                   # first time: local Postgres on :54329, DBs `equora` and `equora_test`
cp apps/api/.env.example apps/api/.env         # set AUTH_SECRET, SEED_DEMO_PASSWORD, and the contract IDs below
cp apps/web/.env.example apps/web/.env.local
pnpm --filter @equora/api prisma:migrate       # apply migrations
pnpm --filter @equora/api prisma:seed          # demo accounts + 3 fictional companies/offerings
pnpm dev                                       # web http://localhost:3000 · api http://localhost:4010 (Swagger /api/docs)
```

Later sessions: `pnpm db:up`.

## Environment variables

**API** (`apps/api/.env`; validated at boot by `src/config/env.ts` — the process refuses to start on invalid config)

| Variable | Required | Notes |
|---|---|---|
| `DATABASE_URL` | ✅ | PostgreSQL URL |
| `AUTH_SECRET` | ✅ | ≥ 32 chars: `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` |
| `PAYMENT_ASSET_ID` | ✅ for trading | DUSD contract ID (below) |
| `EXCHANGE_CONTRACT_ID` | ✅ for trading | exchange contract ID (below) |
| `PLATFORM_SIGNER_SECRET` | ✅ for chain features | **Secret.** Platform account that pays fees, mints demo DUSD, syncs the allowlist. Cannot move user assets. Never commit; set only in the host's secret store |
| `PORT`, `NODE_ENV`, `LOG_LEVEL` | | `production` enforces `COOKIE_SECURE=true` and rejects placeholder secrets |
| `CORS_ORIGINS` | | comma-separated allowed browser origins (the Vercel URL in production) |
| `COOKIE_SECURE` / `COOKIE_SAMESITE` | | cross-site production: `true` / `none` |
| `ACCESS_TOKEN_TTL_SECONDS` / `REFRESH_TOKEN_TTL_DAYS` | | 900 / 14 |
| `RATE_LIMIT_ENABLED` | | default true (120/min; 10/min on auth and wallet verify) |
| `SWAGGER_ENABLED` | | set `false` in production |
| `STELLAR_RPC_URL`, `HORIZON_URL` | | SDF Testnet defaults; only Testnet is accepted |
| `SEED_DEMO_PASSWORD` | seed only | ≥ 10 chars; never use in production |

**Web** (public values only): `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_STELLAR_NETWORK`, `NEXT_PUBLIC_STELLAR_NETWORK_PASSPHRASE`, `NEXT_PUBLIC_SUPPORTED_WALLETS`.
**Worker**: `DATABASE_URL`, `WORKER_POLL_MS`, `LOG_LEVEL`.

## Commands

| | |
|---|---|
| `pnpm dev` · `pnpm build` | run / build everything |
| `pnpm lint` · `pnpm typecheck` · `pnpm test` | quality gates (API tests need the local database; chain tests need `.env` contract IDs + signer and internet) |
| `pnpm dev:web` · `pnpm dev:api` | one app |
| `pnpm --filter @equora/api prisma:migrate` / `prisma:deploy` / `prisma:seed` | dev migration / apply existing migrations / seed |
| `pnpm --filter @equora/worker dev` | worker |
| `cd contracts && cargo test` | contract tests (equity-token 6, offering 6, exchange 5) |
| `cd contracts && stellar contract build` | build WASM; `deploy-offering.sh <TICKER>` deploys a token + offering (needs key alias `equora-deployer`) |

## Contracts on Stellar Testnet

Source of truth: [`contracts/deployments.testnet.json`](contracts/deployments.testnet.json). Platform/admin/treasury account: `GBXHSFI2YQRKX5J2IODMKS2TSKHOCM7L52KBI355SYJN57PKE4RMBGXH`.

| Contract | ID |
|---|---|
| DUSD (demo dollar) | `CCGSQJLEXW2W6FUY5UVDUZQWHHEBUA2SC57QNECZ3372JGSM6RYH7WZD` |
| Exchange | `CC4M7WNBYBP75IAISX6EB52PRIAP7AR7V7WPIUGC2JCVG7OIOZ6H5OSK` |
| ASTRA token / offering | `CDG24Q64I7O66URCZ46LLW3XCWWQGWPLCF2FDNV2SEZYIWKABKMEZIUW` / `CBDRSAECPVQD6IKNEVMLLSSU3LKAFQXCOIPOK2HEBNDBQ5OS225UYEDT` |
| NOVA token / offering | `CB6A2YYERNBBLB5QDUOXWXLSEARUIGX7WYYHA6LK7QIYUPPQ3MWM4BOZ` / `CDHK54QIXS7G4J2RKHGAJIH3JT2QPJYPW2PQ3WJSBEOPMOTTI2IGARWM` |
| VERT token / offering | `CCT5EDEZ6YLYZKRLJZN4QA56SJWBCV6JSJK2LPZIDALBGJJF66TT3ZW7` / `CBNJSVH334L5GWGA5RM6SIALG7EUFOPAH6S3D4TQLIBXM3O7ALD5TFB4` |

Example confirmed Testnet transactions from the automated end-to-end runs (checked on Horizon: `successful: true`):

| What | Hash | Ledger |
|---|---|---|
| Dual-signed trade settlement | `129dc0e4a63d4999303f3f3bb149ea747b2dec313ad6d0b688c1440c03501ba5` | 6384108 |
| Primary subscription (wallet-signed) | `dbe21d54bbcff9f704a08d6ca17bb3c3793cc8b9a537297972d996a163b6a615` | 6384120 |
| Demo faucet mint | `565cd83c265381adfbd85493090f86420acd44b4009b2d215a4f439958bdd043` | 6384118 |

View at `https://stellar.expert/explorer/testnet/tx/<hash>`.

## Demo instructions

Full script: [docs/DEMO.md](docs/DEMO.md). In short: sign in as the seeded admin and approve two investors' eligibility; Investor A connects wallet 1, uses the demo faucet, subscribes to ASTRA shares and signs; A places a sell order; Investor B (wallet 2) takes the faucet, places a matching buy; either party opens **My activity → Start settlement & sign**, both sign in their wallets; the ledger confirms and both balances and histories update.

## Deployment

Frontend → Vercel, API + worker + PostgreSQL → Railway. Configuration is in the repo (`apps/web/vercel.json`, `railway.*.json`, `deploy/*.Dockerfile`) and the procedure is in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). **Deployment URLs: none yet** — see the M4 report.

## Known limitations

- **Real wallet extensions are not verified.** Signing (`signTransaction`, `signMessage`, and especially `signAuthEntry` for Testnet's protocol-26 address-V2 credentials) was exercised with script-held keys on live Testnet, not with Freighter/xBull/LOBSTR. Test with two real wallets before demoing.
- Both parties must sign a settlement within ~12 minutes or it expires and the quantity returns to the book.
- No order-expiry job, no dedicated order-history page, no offering edit/pause/close, no password recovery.
- Reconciliation of in-flight transactions runs in the API (on read and a 5-second sweeper); the worker app only hosts the queue.
- A live *failed on-chain* settlement is covered at database level only.
- Vitest occasionally fails to load the Nest app on the first run after edits (DI "Reflector" error); a rerun passes. Root cause unresolved.
- Testnet only; the Stellar Testnet resets periodically, which invalidates deployed contracts (redeploy with `contracts/deploy-offering.sh`).
