# Equora — Engineering decisions & deviations

Recorded per the Master Implementation Prompt §2 and §10.5. "Deviation" = differs from a source document.

## Document conflicts and how they were resolved

| # | Issue | Resolution |
|---|---|---|
| D-1 | Master Prompt says "five documents"; six exist (it is the sixth). | None needed. |
| D-2 | MVP spec's repo layout omits `apps/worker` and `packages/types`; the Master Prompt includes them. | Followed the Master Prompt. `apps/worker` is a separate process; shared types live in `packages/shared`. `packages/config` was **not** created (nothing to put in it yet). |
| D-3 | PRD/Architecture offering statuses lack `APPROVED`; the User Journey state machine has `DRAFT→PENDING_REVIEW→APPROVED→OPEN`. | Added `APPROVED` to the enum: approval is distinct from the subscription window opening (User Journey §9.7). |
| D-4 | Architecture's route groups `(investor)/overview` and `(issuer)/overview` would both resolve to `/overview` (route groups are not part of the URL) — Next.js rejects duplicate routes. | Investor routes stay at the root (`/overview`, `/discover` …). Issuer and admin areas are prefixed: `/issuer/…`, `/admin/…`. |
| D-5 | User Journey requires "request additional information" for reviews. | Will be modelled as review notes + a `CHANGES_REQUESTED` outcome in M2 (no extra status needed in M1). |
| D-6 | PRD requires password recovery (`/auth/forgot-password`). | **Deferred.** No email infrastructure exists; a stub that pretends to send mail would be fabricated behaviour. Endpoint intentionally not exposed. |

## Technology decisions

| # | Decision | Why |
|---|---|---|
| D-7 | **NestJS 12 is ESM-only** (`"type":"module"`). The API is ESM: `NodeNext`, `.js` import suffixes, SWC for decorator metadata in tests. | Required by the current Nest major. |
| D-8 | **Prisma 7** with `@prisma/adapter-pg`, generated client in `src/generated/prisma` (git-ignored, built by `prisma generate`), `prisma.config.ts` for the datasource. | Prisma 7 requires driver adapters. |
| D-9 | **Tremor**: `@tremor/react` 3.x peers React 18 + Tailwind 3; the app is React 19 + Tailwind 4. Charts use Tremor's current "raw" approach: Recharts primitives in `components/charts`, styled with Equora tokens. | Package incompatibility. Visual/behavioural intent preserved. |
| D-10 | **Magic UI** (`border-beam`) and **Motion Primitives** (`text-effect`) are vendored from their official registries into `components/magicui` and `components/motion-primitives` (the shadcn CLI could not reach `ui.shadcn.com` from this environment, so the registry JSON was fetched directly). Used on the landing page only. | Copy-in libraries; restrained usage per Design Language §10. |
| D-11 | **Auth**: 15-minute JWT access token (kept in memory only, never `localStorage`) + 14-day rotating refresh token in an httpOnly cookie (`Path=/api/v1/auth`), stored hashed (SHA-256). Reuse of a rotated token revokes the whole token family. Cookie endpoints require an `X-Equora-Client` header (forces a CORS preflight → CSRF defence). Roles and account status are re-read from the DB on every request, so suspension/role changes apply immediately. | Cross-origin Vercel→Railway deployment; satisfies Architecture §11.1. |
| D-12 | **Password hashing**: Node's built-in `scrypt` (N=2^15, r=8, p=1, self-describing format). | OWASP-acceptable, zero native dependencies (avoids Windows build issues). |
| D-13 | **Wallet ownership**: server issues a single-use, 5-minute challenge embedding account, wallet, network and nonce; wallet signs it with `signMessage` (SEP-43/53); server verifies Ed25519 over `sha256("Stellar Signed Message:\n" + message)`. Challenge is consumed atomically. | Architecture §6.3, User Journey §4.2. **Unverified with real wallets** — see Known limitations. |
| D-14 | **Money**: `bigint` base units end-to-end (shares: 0 decimals; DUSD: 7 decimals). Stored as Postgres `BIGINT`; serialised over the API as decimal strings. ESLint bans `parseFloat` in the API. | Master Prompt §5.4. |
| D-15 | **Local database**: Docker was unavailable and the existing local Postgres services required unknown credentials, so a project-local PostgreSQL 17 instance runs on port **54329** (`pnpm db:up`, data in git-ignored `.devdb/`). Production uses Railway Postgres via `DATABASE_URL`. | Isolation; no impact on other databases. |
| D-16 | API dev port is **4010** (4000 was occupied by an unrelated process on the developer machine). | Avoid collision. |

## Planned design for later milestones (to be validated, not yet implemented)

- **D-17 Settlement authorisation (M3):** one Soroban invocation `settle_trade` whose authorisation entries include *both* buyer and seller (`require_auth`). The backend assembles the transaction; each party signs their own auth entry with `signAuthEntry`; no backend pathway can move user assets.
- **D-18 Payment asset (M2):** a clearly-labelled demo asset `DUSD` (Stellar Asset Contract). Never described as USDC.
- **D-19 Reservations (M3):** DB accounting (`Holding.reservedBalance`, `Order.reservedAmount`) with row locks; the chain is the final arbiter at settlement.

## M2 decisions

- **D-20 One token contract, two roles.** `equity-token` is used for both the restricted equity token (`restricted=true`: on-chain allowlist, minter-only issuance, pause) and the DUSD demo dollar (`restricted=false`, admin-mintable). DUSD is therefore a Soroban SEP-41 token, not a classic Stellar asset, and needs no trustlines. It is labelled a demo dollar everywhere and is never called USDC.
- **D-21 Offering contract per offering.** `offering.subscribe` atomically pulls DUSD to the issuer treasury and mints equity (offering is the token's registered minter). Over-allocation, min/max per investor and open/closed are enforced on-chain.
- **D-22 Contracts are deployed by the operator, then verified by the API.** The backend does not deploy contracts. `contracts/deploy-offering.sh` deploys; `POST /admin/offerings/:id/activate` reads the contract's config on-chain and refuses to open the offering unless token, payment asset, price and total shares match the reviewed terms. (Deviation from "issuer creates → platform auto-deploys"; chosen so a bug cannot silently open an offering with different terms.)
- **D-23 Eligibility = DB decision, enforced on-chain.** Admin approval is stored in DB; the platform signer syncs `set_eligible` on the relevant tokens (at approval, and again right before a subscription is prepared). The contract is the actual gate. The platform signer can only change allowlists and mint DUSD; it cannot move user assets.
- **D-24 Transaction confirmation runs in the API, not the worker (deviation).** `TransactionsService` reconciles SUBMITTED transactions against the ledger on read and via a 5 s in-process sweeper. A transaction is CONFIRMED only when `getTransaction` returns SUCCESS. The worker app is kept for M3 (`trade.settle.watch`, `orders.expire`) because it has no Prisma/Stellar stack yet. Revisit in M4 if horizontal scale is needed.
- **D-25 Subscribe = server-prepared, wallet-signed.** The API simulates and assembles the Soroban transaction with the investor as source; the wallet signs; the API accepts only an envelope whose hash equals the prepared one and that carries a signature. Signing window 5 min; then EXPIRED. Idempotency: `(investorId, idempotencyKey)`.
- **D-26 No reservation on subscribe.** Concurrent subscribers can both pass API pre-checks; the contract is the arbiter and the loser's transaction fails/simulation-fails with no assets moved. Pre-checks only give friendly errors.
- **D-27 Platform signer secret.** `PLATFORM_SIGNER_SECRET` (the `equora-deployer` key, also DUSD/equity admin and treasury on Testnet) lives only in git-ignored `apps/api/.env`. Testnet demo only; production would use a KMS/HSM and separate issuer treasuries.
- **D-28 `scripts/dev-db.ps1` pins PostgreSQL 17** (it previously picked the highest installed version, which refused the PG17 data directory).

## M3 decisions

- **D-29 Exchange contract.** `exchange.settle_trade(trade_id, buyer, seller, equity_token, payment_token, quantity, price)` calls `require_auth` for **both** parties over the exact arguments, moves DUSD buyer→seller and equity seller→buyer in one invocation, and records the trade id so it can settle only once. It has no admin or operator. Either leg failing (funds, shares, on-chain eligibility) reverts everything.
- **D-30 Who signs what.** The Equora platform account is only the transaction *source* (pays fees). Buyer and seller each sign their own Soroban authorisation entry with the wallet's `signAuthEntry`; the server verifies each Ed25519 signature against that exact account and preimage before attaching it, re-simulates, platform-signs and submits only when both are present. Soroban on Testnet now returns **ADDRESS_V2** credentials (CAP-71, a different preimage), which the SDK's `buildAuthorizationEntryPreimage` handles.
- **D-31 Wallet support risk.** `signAuthEntry` (and the V2 preimage) must be supported by the wallet. Freighter and xBull implement SEP-43 `signAuthEntry`; LOBSTR/Albedo support is uncertain. Unverified with real extensions.
- **D-32 Matching.** Price-time priority, executes at the resting order's price, partial fills, no self-trades. All book mutations take a Postgres advisory lock per market, then per wallet (fixed order). A match creates a `MATCHED` trade only; it becomes `SETTLED` solely when the ledger confirms `settle_trade`.
- **D-33 Reservations are derived, not stored.** Available DUSD/shares = on-chain balance − (open orders + matched/unsettled trades), computed under the wallet lock. `Order.reservedAmount` mirrors the BUY reservation; `Holding.reservedBalance` is unused. The chain still arbitrates: another transfer out of the wallet makes settlement fail safely.
- **D-34 Failure handling.** A failed/expired settlement marks the trade FAILED and returns the quantity to any still-live order. If prepare finds a party underfunded/short/ineligible, that party's order is withdrawn so it cannot re-match in a loop. Signature window ≈12 minutes (150 ledgers).
- **D-35 Confirmation still in the API** (extends D-24): settlement transactions are reconciled on trade/tape reads and by the 5 s sweeper.

## M4 decisions

- **D-36 Atomic faucet claim.** The demo faucet inserts its transaction row under a per-user Postgres advisory lock *before* minting, so concurrent calls cannot double-mint (found in the M4 security review; covered by a 4-way concurrent test).
- **D-37 Migrations run on API boot in the Railway image** (`prisma migrate deploy && node dist/main.js`), a deliberate demo-scale simplification of "apply migrations deliberately".
- **D-38 Deployment is prepared, not executed.** Publishing to Vercel/Railway and placing the signer secret on a hosted server is outward-facing and was left for the owner's go-ahead.

## D-39 Card surfaces: cool charcoal
User asked for a different gray than the spec neutral (#141414/#181818/#1d1d1d/#0d0d0d, border #343434). Tried a lime-tinted green-black, then settled on cool charcoal: sidebar #0f1012, card #141517, raised #1a1c1f, deep #0b0c0d, border #2a2d31. Deviates from the spec palette; token test updated.
