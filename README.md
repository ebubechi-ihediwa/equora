<p align="center">
  <img src="docs/brand/equora-banner.png" alt="Equora: own a piece of what comes next. The Web3 equity exchange on Stellar." width="100%">
</p>

# Equora: The Web3 Equity Exchange

> **Demo only.** Equora is a hackathon MVP on **Stellar Testnet**. Companies are fictional. Equity tokens are demonstration assets with no monetary value. They do **not** represent legal ownership in any real company or security. The demo payment asset **DUSD is not USDC** and has no value.

Own a piece of what comes next. Companies issue tokenised equity in a **primary market** (fixed-price offerings), and open source and community projects can raise with non-equity **supporter tokens**. Shareholders trade it in a **secondary market** (limit-order book) with **atomic, dual-authorised settlement on Soroban**.

| Milestone | State |
|---|---|
| M1 Foundation, M2 Discovery and issuance, M3 Secondary market and settlement | Done and verified ([M1](docs/M1-REPORT.md), [M2](docs/M2-REPORT.md), [M3](docs/M3-REPORT.md)) |
| M4 Integration, hardening, documentation | Done ([M4 report](docs/M4-REPORT.md)) |
| M4 hosted deployment (Vercel and Railway) | Live since 24 Dec 2026 ([Live demo](#live-demo), [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)) |

## Contents

1. [Live demo](#live-demo)
2. [The problem](#the-problem)
3. [Who it is for](#who-it-is-for)
4. [Why Equora](#why-equora)
5. [How it works](#how-it-works)
6. [How to run](#how-to-run)
7. [Walkthrough](#walkthrough)
8. [Reference](#reference)
9. [Business model](#business-model-proposed)
10. [Roadmap](#roadmap)
11. [Known limitations](#known-limitations)

## Live demo

| | |
|---|---|
| **Web app** | https://equora-fi.vercel.app |
| **API** | https://api-production-6788e416.up.railway.app/api/v1 (health: `/health/ready`) |
| **Network** | Stellar **Testnet**. Every contract is listed under [Contracts on Stellar Testnet](#contracts-on-stellar-testnet) |

Anyone can register as an investor and try it with a Stellar wallet. The demo faucet hands out demo dollars. The admin and issuer logins for the live site are in the submission notes, not published here.

## The problem

Equity in young companies is illiquid and opaque. A startup raises from a handful of investors through paperwork-heavy rounds. Small investors are shut out. A shareholder who wants to sell usually cannot. Platforms that "tokenise" equity mostly keep custody of the assets and the ownership records in their own database, so the buyer still has to trust the platform.

## Who it is for

| Role | What they do in Equora |
|---|---|
| **Investor** | Subscribes to an offering, then buys and sells shares from their own wallet |
| **Issuer** | Lists a company, or an open source or community project, and runs an offering with guided wizards, then watches subscriptions and the cap table fill in |
| **Reviewer (admin)** | Approves companies, offerings and investor eligibility, with an audit trail of every decision |

## Why Equora

| Claim | How it is delivered |
|---|---|
| Nobody has to trust the platform | The wallet signs every transaction and Equora never holds a key. Eligibility is enforced inside the token contract. A trade settles in one atomic call that both parties sign |
| The chain is the source of truth | Balances and trade status come from the ledger. The database is a projection |
| The whole workflow exists, not only the token | Issuer wizards, an admin review centre, automatic contract deployment on approval, oracle-anchored price bands and a chain event indexer surround the contracts |

### Open source and community projects (supporter tokens)

Not everything that deserves backing is a company. An open source or community project can list too, and raise with **supporter tokens** instead of equity.

- The maintainer lists a project with a repository link, a plain statement of what the token is and is not, and a payout account. An admin reviews it like any other listing.
- Funds go straight to the project's own Stellar account. The offering contract's treasury is that account, and activation checks it matches the reviewed one.
- Supporters can trade tokens with each other on the same order book, settled in one atomic call.
- A supporter token is not equity. It gives no ownership, no vote, no income and no financial return, and the UI says so on every screen.

A fictional example, Stellar Toolkit, is listed live on Testnet: https://equora-fi.vercel.app/companies/stellar-toolkit

### Demo-only asset model

| Asset | What it is |
|---|---|
| **Equity tokens** (for example `ASTRA`) | SEP-41 Soroban tokens with an on-chain eligibility allowlist. Only wallets an admin has approved can hold them. Labelled as demonstration tokens everywhere in the UI |
| **Supporter tokens** (for example `TKITX`) | Same token contract, for open source and community projects. Not equity: no ownership, vote, income or return. Funds go to the project's own payout account |
| **DUSD** (Demo Dollar) | An unrestricted token contract minted by a rate-limited faucet (once per hour). It stands in for a stablecoin so the exchange works end to end. Not USDC, not redeemable, no value |

Nothing in Equora implies legal title, dividends, voting rights or a regulated offering.

## How it works

### Architecture

```mermaid
flowchart LR
  subgraph Browser
    W[Next.js app<br/>apps/web]
    K[Stellar Wallets Kit<br/>the wallet signs]
  end
  subgraph Server
    A[NestJS API<br/>apps/api]
    Q[Job worker<br/>apps/worker]
    D[(PostgreSQL<br/>Prisma)]
  end
  subgraph Stellar Testnet
    R[Soroban RPC]
    C1[equity-token]
    C2[offering]
    C3[exchange]
  end
  W -- REST --> A
  W --- K
  K -- signed transactions --> R
  A --> D
  Q --> D
  A -- reads and platform-paid fees --> R
  R --> C1
  R --> C2
  R --> C3
```

### Settlement lifecycle

A match is not a trade. Only settled trades reach the public tape or set the last price.

```mermaid
stateDiagram-v2
  [*] --> OPEN: order placed
  OPEN --> MATCHED: price-time priority
  MATCHED --> SETTLEMENT_PENDING: a party starts settlement
  SETTLEMENT_PENDING --> SETTLED: both parties sign and the ledger confirms
  SETTLEMENT_PENDING --> FAILED: expiry or on-chain failure
  FAILED --> OPEN: quantity released to the book
  SETTLED --> [*]
```

### Offering lifecycle

```mermaid
sequenceDiagram
  actor I as Issuer
  actor A as Admin
  participant P as Equora API
  participant S as Stellar Testnet
  actor V as Investor
  I->>P: Submit company and offering
  A->>P: Review and approve
  P->>S: Deploy token and offering contracts, set minter and allowlist
  P->>P: Verify on-chain terms, mark OPEN
  V->>S: Sign subscription (wallet)
  S-->>P: Confirmed, shares minted to investor
```

### Design principles

Each principle is covered by tests.

| Principle | Detail |
|---|---|
| **The wallet signs** | Equora never sees a private key. Trades settle when **both parties sign their own Soroban authorisation entry** over the exact trade. The platform key pays fees only and cannot change the call |
| **The chain is authoritative** | A transaction is `CONFIRMED` only when the ledger reports success. Balances shown come from the chain |
| **Exact money** | Integer base units (`bigint`, shares 0 decimals, DUSD 7 decimals) end to end. The API serialises them as strings. ESLint bans `parseFloat` |
| **Safe matching** | Price-time priority, execution at the resting order's price, partial fills, no self-trades. Postgres advisory locks per market and per wallet. Reservations come from chain balance minus open orders and unsettled trades |

### Stack

| Layer | Technology |
|---|---|
| Web | Next.js 16 (App Router), TypeScript, Tailwind 4, shadcn/ui, Redux Toolkit with RTK Query |
| API | NestJS 12, Prisma 7, PostgreSQL 17 |
| Chain | Rust with Soroban SDK 30, `@stellar/stellar-sdk` 17, `@creit.tech/stellar-wallets-kit` |
| Tooling | pnpm workspaces, Turborepo, Vitest, Playwright (smoke) |

Deviations from the original specs are recorded in [docs/DECISIONS.md](docs/DECISIONS.md) (D-1 to D-36).

### Repository layout

| Path | Contents |
|---|---|
| `apps/web` | Next.js frontend |
| `apps/api` | NestJS API, Prisma schema, migrations, seed |
| `apps/worker` | Postgres-backed job worker |
| `packages/shared` | Money maths, enums, network config |
| `contracts/` | Soroban contracts, deployment records, prebuilt `wasm/` |
| `deploy/` | Dockerfiles for Railway |
| `docs/` | Specs, decisions, milestone reports, deployment and demo guides |
| `scripts/` | `setup.mjs` (one-command setup), `chain-bootstrap.mjs` (deploys the demo contracts), `dev-db.ps1` (Windows database), `hackathon-score/` |

## How to run

There are two ways to see Equora. Pick one.

| | **A. Live demo** | **B. Run it locally** |
|---|---|---|
| Install | Nothing | Node 22, pnpm 10, Docker or PostgreSQL |
| Time | 0 minutes | About 10 minutes (5 of them deploying contracts) |
| Wallet-signed steps and faucet | Work | Work, on contracts the wizard deploys for you (chain mode) |
| Browsing, wizards, admin review, order books | Work | Work |
| Best for | Judging the full on-chain journey | Reading and running the code |

### Option A: use the live demo

Open https://equora-fi.vercel.app and follow the [walkthrough](#walkthrough). For on-chain steps install a Stellar wallet (Freighter, xBull or LOBSTR) and switch it to **Testnet**.

### Option B: run it locally with one command

**Before you start**

| You need | Check with | Get it |
|---|---|---|
| Node 22 or newer | `node -v` | https://nodejs.org |
| pnpm 10 | run `pnpm` with the version flag | `corepack enable` |
| Docker Desktop, or any PostgreSQL 15+ | `docker info` | https://www.docker.com/products/docker-desktop |
| Internet access | | The app reads Stellar Testnet |

**The command**

```bash
git clone https://github.com/ebubechi-ihediwa/equora.git
cd equora
pnpm quickstart
```

`pnpm quickstart` is a guided wizard. It asks nothing and you gather no keys. It creates its own funded Testnet signer, so every on-chain flow works on your machine.

```mermaid
flowchart TD
  S([pnpm quickstart]) --> C1{Node 22 and pnpm found?}
  C1 -- no --> X1[Stops with install instructions]
  C1 -- yes --> I[Install dependencies and build the shared package]
  I --> D{Database found?}
  D -- "--database-url given" --> U[Use it]
  D -- "already on port 54329" --> U
  D -- "Docker running" --> DK[Start PostgreSQL 17 in Docker]
  D -- none --> X2[Stops with two ways to fix it]
  U --> CH[Chain mode: new Friendbot-funded signer,<br/>deploy DUSD, exchange and 5 offerings]
  DK --> CH
  CH --> E[Generate secrets and write env files]
  E --> M[Create tables and seed demo data]
  M --> L[Print and save demo logins]
  L --> G([Start web and API])
```

| Step | What the wizard does | Where the result goes |
|---|---|---|
| 1 | Checks Node and pnpm | Stops with a clear message if missing |
| 2 | Runs `pnpm install --frozen-lockfile`, builds `packages/shared` | `node_modules`, `packages/shared/dist` |
| 3 | Finds or starts PostgreSQL 17 | Docker container `equora-db` on port 54329 |
| 4 | **Chain mode.** Creates a new Testnet account funded by Friendbot and deploys DUSD, the exchange and five offerings from the prebuilt wasm in `contracts/wasm` (4 to 6 minutes) | `.chain/` (git-ignored) |
| 5 | Generates `AUTH_SECRET` and a demo password. Writes the new contract IDs and the signer into the env files | `apps/api/.env`, `apps/web/.env.local` |
| 6 | Generates the Prisma client, applies migrations, seeds four demo accounts and five fictional offerings (four companies and one supporter-token project) | The database |
| 7 | Prints the logins and starts everything | `logins.env` (git-ignored), then `pnpm dev` |

When it finishes:

| What | Where |
|---|---|
| Web app | http://localhost:3000 |
| API and Swagger docs | http://localhost:4010/api/docs |
| Demo logins | Printed in the terminal and saved to `logins.env` |

**Wizard options**

| Flag | Effect |
|---|---|
| `--database-url <url>` | Use your own PostgreSQL instead of Docker |
| `--force` | Replace existing env files (a `.bak` copy is kept) |
| `--no-start` | Set up but do not start the servers |
| `--no-chain` | Skip chain mode and point at the shared public contracts (faster, but faucet and wallet-signed steps will not work) |
| `--fresh-chain` | Deploy new contracts even if `.chain/` has a previous set |

Later sessions need only `docker start equora-db` and `pnpm dev`.

**Why this is safe.** The signer is generated on your machine and holds Testnet funds only. It administers contracts that only you control. The key of our live deployment is never in the repository. If Friendbot or the network is down the wizard falls back to the shared contracts and says so. Rerun with `--force` to try chain mode again.

<details>
<summary><b>Manual setup</b> (what the wizard automates)</summary>

```bash
pnpm install
pnpm --filter @equora/shared build
# Database on :54329 (Windows script, or Docker on any system)
powershell -File scripts/dev-db.ps1 init
docker run -d --name equora-db -p 54329:5432 -e POSTGRES_USER=equora -e POSTGRES_PASSWORD=equora_dev_pw -e POSTGRES_DB=equora postgres:17
# Configuration: set AUTH_SECRET, SEED_DEMO_PASSWORD, PAYMENT_ASSET_ID, EXCHANGE_CONTRACT_ID
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
pnpm --filter @equora/api prisma:generate
pnpm --filter @equora/api prisma:deploy
pnpm --filter @equora/api prisma:seed
pnpm dev
```

</details>

### Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| "No database found" | Docker is not running and nothing listens on 54329 | Start Docker Desktop or pass `--database-url` |
| Port 3000 or 4010 busy | Another process uses it | The wizard checks both up front and picks free ports on its own, then prints the real URLs. If your env files already exist, it stops and tells you to free the port or re-run with `--force` |
| API refuses to start | Invalid env | Read the message. `src/config/env.ts` names the bad variable |
| Login says incorrect password | Seeded with an older password | Run `pnpm quickstart --force` and use the new `logins.env` |
| Wallet will not sign | Wallet is on the wrong network | Switch the wallet to **Testnet** |

## Walkthrough

A tour of the whole product. Local logins come from `logins.env`. On the live site use the logins from the submission notes, or register as an investor.

| # | Who | Do this | You should see |
|---|---|---|---|
| 1 | Anyone | Open **Companies** | Four fictional companies and one open source project, each with its offering |
| 2 | Admin | Sign in, open **Admin**, review pending items | The review centre with an audit trail |
| 3 | Issuer | Sign in as the Astra Robotics issuer, open **Issuer** | The offering wizard and the cap table |
| 4 | Investor A | Connect wallet 1, claim demo dollars from the faucet | A DUSD balance (live demo) |
| 5 | Investor A | Subscribe to ASTRA shares and sign | Shares minted to the wallet |
| 6 | Investor A | Place a sell order | The order appears in the book |
| 7 | Investor B | Connect wallet 2, claim dollars, place a matching buy | A match, status `MATCHED` |
| 8 | Either | **My activity**, then **Start settlement and sign** | Both parties sign |
| 9 | Both | Watch the trade | `SETTLED` on the tape, balances updated |

The full script with screenshots-level detail is [docs/DEMO.md](docs/DEMO.md). Steps 4 to 9 need the live demo or your own contracts.

## Reference

### Environment variables

**API** (`apps/api/.env`). The process refuses to start on invalid config (`src/config/env.ts`).

| Variable | Required | Notes |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL URL |
| `AUTH_SECRET` | Yes | At least 32 chars. `pnpm quickstart` generates it |
| `PAYMENT_ASSET_ID` | For trading | DUSD contract ID (below) |
| `EXCHANGE_CONTRACT_ID` | For trading | Exchange contract ID (below) |
| `PLATFORM_SIGNER_SECRET` | For chain features | **Secret.** Platform account that pays fees, mints demo DUSD and syncs the allowlist. Cannot move user assets. Never commit. Set only in the host's secret store |
| `PORT`, `NODE_ENV`, `LOG_LEVEL` | No | `production` enforces `COOKIE_SECURE=true` and rejects placeholder secrets |
| `CORS_ORIGINS` | No | Comma-separated browser origins (the Vercel URL in production) |
| `COOKIE_SECURE`, `COOKIE_SAMESITE` | No | Cross-site production: `true`, `none` |
| `ACCESS_TOKEN_TTL_SECONDS`, `REFRESH_TOKEN_TTL_DAYS` | No | 900 and 14 |
| `RATE_LIMIT_ENABLED` | No | Default true (120 per minute, 10 per minute on auth and wallet verify) |
| `SWAGGER_ENABLED` | No | Set `false` in production |
| `AUTO_DEPLOY_OFFERINGS` | No | Deploy contracts on approval. Needs the platform key and compiled wasm |
| `STELLAR_RPC_URL`, `HORIZON_URL` | No | SDF Testnet defaults. Only Testnet is accepted |
| `SEED_DEMO_PASSWORD` | Seed only | At least 10 chars. Never use in production |

**Web** (public values only): `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_STELLAR_NETWORK`, `NEXT_PUBLIC_STELLAR_NETWORK_PASSPHRASE`, `NEXT_PUBLIC_SUPPORTED_WALLETS`, `NEXT_PUBLIC_SITE_URL`.
**Worker**: `DATABASE_URL`, `WORKER_POLL_MS`, `LOG_LEVEL`.

### Commands

| Command | Purpose |
|---|---|
| `pnpm quickstart` | One-command local setup, then start |
| `pnpm dev` | Run everything |
| `pnpm build` | Build everything |
| `pnpm lint`, `pnpm typecheck`, `pnpm test` | Quality gates. API tests need the local database. Chain tests need contract IDs, the signer and internet |
| `pnpm dev:web`, `pnpm dev:api` | One app |
| `pnpm score` | Estimate Equora's score against the Stellar Hacks: Full Orbit criteria (`--tests` for the full run) |
| `pnpm --filter @equora/api prisma:migrate` | Create a development migration |
| `pnpm --filter @equora/api prisma:deploy` | Apply existing migrations |
| `pnpm --filter @equora/api prisma:seed` | Seed demo data |
| `pnpm --filter @equora/worker dev` | Run the worker |
| `cd contracts && cargo test` | Contract tests (equity-token 6, offering 6, exchange 5) |
| `cd contracts && stellar contract build` | Build wasm. `deploy-offering.sh <TICKER>` deploys a token and offering (needs key alias `equora-deployer`) |

### Contracts on Stellar Testnet

Source of truth: [`contracts/deployments.testnet.json`](contracts/deployments.testnet.json). Platform, admin and treasury account: `GBXHSFI2YQRKX5J2IODMKS2TSKHOCM7L52KBI355SYJN57PKE4RMBGXH`.

| Contract | ID |
|---|---|
| DUSD (demo dollar) | `CCGSQJLEXW2W6FUY5UVDUZQWHHEBUA2SC57QNECZ3372JGSM6RYH7WZD` |
| Exchange | `CC4M7WNBYBP75IAISX6EB52PRIAP7AR7V7WPIUGC2JCVG7OIOZ6H5OSK` |
| ASTRA token | `CDG24Q64I7O66URCZ46LLW3XCWWQGWPLCF2FDNV2SEZYIWKABKMEZIUW` |
| ASTRA offering | `CBDRSAECPVQD6IKNEVMLLSSU3LKAFQXCOIPOK2HEBNDBQ5OS225UYEDT` |
| NOVA token | `CB6A2YYERNBBLB5QDUOXWXLSEARUIGX7WYYHA6LK7QIYUPPQ3MWM4BOZ` |
| NOVA offering | `CDHK54QIXS7G4J2RKHGAJIH3JT2QPJYPW2PQ3WJSBEOPMOTTI2IGARWM` |
| VERT token | `CCT5EDEZ6YLYZKRLJZN4QA56SJWBCV6JSJK2LPZIDALBGJJF66TT3ZW7` |
| VERT offering | `CBNJSVH334L5GWGA5RM6SIALG7EUFOPAH6S3D4TQLIBXM3O7ALD5TFB4` |
| DGOLD token | `CCIC7VA5FXJS3MTLFYSANYGNECWELB3QRR5UGIB4KCZ7DKINNFMCPCIE` |
| DGOLD offering | `CCQUHDWXE6ZHL2OLJJA7TDMJG67NV2YR2QDGEH5MHMCAIGQQ4WLVJCVB` |
| TKITX supporter token (Stellar Toolkit, a demo project) | `CBMG2P2SFVEKNDALDYFLZ46PD3G7FJZF3M4QSEQDKSOPN54L5VPKKKWQ` |
| TKITX offering | `CCCRNU4B3NBYE3XBX6MIIJ62MXXG5CPFTRGIAUAN5CLBZPNYT36MYREP` |

Confirmed Testnet transactions from the automated end-to-end runs (Horizon reports `successful: true`):

| What | Hash | Ledger |
|---|---|---|
| Dual-signed trade settlement | `129dc0e4a63d4999303f3f3bb149ea747b2dec313ad6d0b688c1440c03501ba5` | 6384108 |
| Primary subscription (wallet-signed) | `dbe21d54bbcff9f704a08d6ca17bb3c3793cc8b9a537297972d996a163b6a615` | 6384120 |
| Demo faucet mint | `565cd83c265381adfbd85493090f86420acd44b4009b2d215a4f439958bdd043` | 6384118 |

View a transaction at `https://stellar.expert/explorer/testnet/tx/<hash>`.

### Deployment

```mermaid
flowchart LR
  G[GitHub master] -- push --> V[Vercel<br/>apps/web]
  G -- push --> R[Railway]
  R --> API[api service]
  R --> WK[worker service]
  R --> PG[(PostgreSQL)]
  V -- HTTPS and cookies --> API
  API --> PG
  WK --> PG
  API --> ST[Stellar Testnet]
```

Configuration lives in the repo (`apps/web/vercel.json`, `railway.*.json`, `deploy/*.Dockerfile`). The procedure is in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Business model (proposed)

The demo charges no fees, and the exchange contract has no fee parameter yet. A production Equora would earn in ways that grow with money raised and shares traded. The rates are illustrative starting points to validate with real issuers and investors, not commitments.

| Who pays | What | Basis |
|---|---|---|
| Issuer | **Listing fee**, one time, charged when an offering is approved | Flat fee covering review and contract deployment |
| Issuer | **Success fee** on capital raised in the primary offering | Small percentage of funds raised, for example 1 to 3% |
| Buyer and seller | **Trading fee** on every settled secondary trade | Small percentage per side, for example 0.1 to 0.5%, taken inside the same atomic settlement |
| Issuer | **Investor tools**: cap-table exports, investor updates, reporting | Optional subscription |

Costs stay low. Stellar fees are a fraction of a cent per transaction (Equora sponsors them today), hosting is two small services, and the main variable cost is compliance review.

## Roadmap

**Built so far:** primary offerings, a limit-order secondary market with atomic dual-signed settlement, issuer and admin apps with guided walkthroughs, automatic contract deployment on approval, oracle-anchored price bands, a chain event indexer and a one-command local setup that deploys its own contracts.

| Horizon | Item |
|---|---|
| Next | Verify signing with real wallet extensions (Freighter, xBull, LOBSTR), the main open item below |
| Next | Passkey smart wallets and sponsored fees, so a new investor starts without an extension |
| Next | Fund with USDC through a Stellar anchor or CCTP instead of demo dollars |
| Next | Point price bands at a live Testnet oracle feed (SEP-40, for example Reflector) and ship compiled contracts in the API image so approval deploys contracts on the hosted site |
| Later | Standard compliance modules (transfer restrictions, investor limits) and a KYC provider |
| Later | Confidential balances for sensitive holdings |
| Later | An independent security audit and legal review before any mainnet use |

## Known limitations

- **Real wallet extensions are not verified.** Signing (`signTransaction`, `signMessage` and especially `signAuthEntry` for Testnet's protocol-26 address-V2 credentials) was exercised with script-held keys on live Testnet, not with Freighter, xBull or LOBSTR. Test with two real wallets before demoing.
- With `--no-chain` or a failed chain bootstrap, a local run points at the shared contracts and cannot use the faucet, allowlist sync or auto-deploy.
- Both parties must sign a settlement within about 12 minutes or it expires and the quantity returns to the book.
- No order-expiry job, no dedicated order-history page, no password recovery. Issuers can edit draft offerings and admins can pause or resume subscriptions.
- In-flight transactions are reconciled in the API (on read and a 5-second sweeper). The worker app only hosts the queue.
- A live failed on-chain settlement is covered at database level only.
- Vitest occasionally fails to load the Nest app on the first run after edits (DI "Reflector" error). A rerun passes. Root cause unresolved.
- Testnet only. Testnet resets periodically, which invalidates deployed contracts (redeploy with `contracts/deploy-offering.sh`).
- The one-command setup was tested on Windows with an existing local PostgreSQL. The Docker path is written but untested here. Chain mode was verified by deploying to Testnet, simulating a DUSD mint and checking an offering is open. A full wallet-signed trade on a freshly bootstrapped chain was not re-run.
