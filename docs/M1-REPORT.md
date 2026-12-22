# Milestone 1 — Foundation & Infrastructure: completion report

Date: 22 Dec 2026. Scope: Master Implementation Prompt §6 (M1).

## Acceptance criteria

| Criterion | Result | Evidence |
|---|---|---|
| Monorepo installs | ✅ | `pnpm install` (pnpm workspaces + Turborepo) |
| Frontend starts | ✅ | `next build` + `next start`; 13 routes; browser smoke 17/17, 0 console errors |
| Backend starts | ✅ | built `dist/main.js` boots; `/health`, `/health/ready`, `/api/docs` verified over HTTP |
| PostgreSQL connection | ✅ | readiness endpoint pings the DB; used by all integration tests |
| Prisma migrations | ✅ | `init` migration applied to the dev DB and to a fresh empty test DB (`migrate deploy`) |
| Shared design tokens | ✅ | `app/globals.css` (`@theme`); `test/tokens.test.ts` pins every spec hex, the lime ramps, radii, Figtree, and forbids raw hex in components |
| Reusable core components | ✅ | button, input (+unit input), label/field, card, badge/status, tabs, dialog, dropdown, select, avatar, tooltip, skeleton, progress, table, toast, search, empty/loading/error states; gallery at `/design` |
| Authentication foundation | ✅ | register/login/refresh/logout/me; rotating hashed refresh tokens; reuse detection; 34 API tests |
| Role-based access | ✅ | global JWT + Roles guards; DB-backed roles/status; ADMIN not self-registrable; audited role grants |
| Wallet connection on Testnet | ⚠️ **Partially verified** | Kit integration, branded modal, network validation and state machine are implemented and tested (kit listing 15 real providers in a real browser; hung/rejected/cancelled connections never produce a connected state). **Not exercised with a real wallet extension** — none is available in this headless environment. |
| Wallet ownership verification | ⚠️ **Server side verified; real-wallet path unverified** | SEP-53 challenge/verify tested end-to-end over HTTP with locally generated Ed25519 keys (wrong key, replay, expiry, cross-user, concurrency). Whether each real wallet's `signMessage` output matches SEP-53 exactly is not yet confirmed. |
| Environment documented | ✅ | `README.md` + `.env.example` files; API validates env at boot |
| No critical build/runtime errors | ✅ | build, lint, typecheck all green; no unhandled rejections or console errors |

**M1 verdict:** all criteria pass except that the two wallet criteria are verified up to — but not including — a real wallet extension. That one check needs a person with Freighter/xBull/LOBSTR on Testnet (or a browser with an extension loaded). It does not block starting M2 but should be done before M2's wallet-signing work relies on it.

## What was built

- **Monorepo:** `apps/web`, `apps/api`, `apps/worker`, `packages/shared`, `contracts/` (empty until M2), `docs/`, `scripts/`.
- **`packages/shared`:** exact `bigint` money maths (parse/format/total/overflow/rounding), domain enums, API envelope types, Stellar Testnet constants.
- **API (NestJS 12, ESM):** validated env, Prisma 7 service, global validation (whitelist + forbid unknown fields), uniform error envelope with correlation ids, Helmet, CORS allow-list, throttling (120/min; 10/min on auth & wallet verify), pino structured logs with redaction, URI versioning (`/api/v1`), Swagger, health/readiness, audit service. Modules: auth, users, wallets, companies, offerings, investors, stellar, transactions, notifications, health, audit.
- **Database:** 20 models covering every entity required by the Master Prompt §1.5, plus refresh tokens, wallet challenges and a Postgres job queue; UUID keys, enums for state machines, `BIGINT` money, unique constraints (incl. idempotency keys), indexes, timestamps.
- **Web (Next.js 16, Tailwind 4):** Equora tokens, Figtree, responsive shell (persistent sidebar / mobile drawer, top bar, demo banner, network indicator, wallet control, profile menu), landing, register/login, public + in-app company directory (search, sector filter, grid/list, loading/empty/error states), role-gated investor/issuer/admin areas, Redux Toolkit + RTK Query (single-flight token refresh), wallet adapter + modal.
- **Worker:** real Postgres job queue (`FOR UPDATE SKIP LOCKED`, bounded retries with backoff, stale-lock recovery, idempotent enqueue). No job handlers yet — they arrive with M2/M3.

## Tests executed (all run, results inspected)

| Suite | Result |
|---|---|
| `packages/shared` (money maths) | 15 / 15 |
| `apps/api` (unit + HTTP integration on real Postgres) | 34 / 34 |
| `apps/web` (components, validation, wallet state machine, API client, token guard) | 51 / 51 |
| `apps/worker` (queue incl. concurrent claims) | 8 / 8 |
| `pnpm build` / `lint` / `typecheck` | 4/4, 5/5, 5/5 tasks |
| Browser smoke (Edge via Playwright, ad hoc — not yet in the repo) | 17 / 17, 0 console errors; 390 px has no horizontal overflow |
| Rate limiting (live) | 10 allowed, then HTTP 429 |

## Issues found and fixed during M1

1. `Keypair.sign()` returns `Uint8Array` in stellar-sdk 17 (`toString('base64')` silently produces garbage) → wrapped in `Buffer`.
2. A wallet popup that never answers locked the whole connect modal → added timeout, "latest attempt wins", cancel path, and tests.
3. Unhandled promise rejection on failed login (`onQueryStarted`) → caught.
4. `tailwind-merge` dropped custom `text-label`/`text-body-sm` sizes when a colour class was present → configured for the Equora type scale (+ test).
5. React-compiler lint errors (ref read during render; setState in effect) → fixed properly, not suppressed.
6. Raw hex in components → promoted to documented tokens; a test now enforces it.
7. 429 response leaked an internal class name → friendly message.
8. Broken remote wallet icons → fallback tile.
9. `.env` `#` comment gotcha in the seed password → documented.

## Known issues / remaining work

- Real-wallet verification (above) — **open**.
- Password recovery deferred (D-6). Issuer/admin workflows and demo data → M2. Smoke test should become a committed Playwright suite in M4.
- Wallet icons load from third-party CDNs (the kit's own URLs); acceptable for a demo, a privacy consideration for production.
- Not a git commit yet: the repo is initialised but nothing has been committed.
