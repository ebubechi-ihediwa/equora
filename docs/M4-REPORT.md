# M4 report — integration, hardening, documentation, deployment prep

## Honest summary
M4 is **partly complete**. Security review, fixes, new tests and documentation are done and verified. **Hosted deployment (Vercel/Railway) was not performed**: configuration is ready, but it needs the owner's go-ahead (it publishes externally and places the signer secret on a server) and the Docker images could not be build-tested (Docker daemon not running). Real wallet-extension testing is still outstanding.

## Implemented
- **Security review** of authentication, authorisation, wallet verification, input validation, transaction authorisation, contract access control, DB constraints, idempotency, matching concurrency, reservations, error handling, secrets and audit logging (findings below).
- **Fix (important): faucet double-mint race** — cooldown check and mint were not atomic; now claimed under a per-user advisory lock before minting, failures marked `FAILED` (D-36). `apps/api/src/market/portfolio.controller.ts`.
- **New tests** `apps/api/test/m4.e2e-spec.ts` (17): every protected route needs a token (10), forged token, no self-registration as ADMIN, role boundaries (investor↔issuer↔admin, role self-grant), cross-user access returns 404, faucet needs a verified wallet, no secrets in profile, and a live-Testnet check that 4 concurrent faucet calls mint exactly once.
- **Deployment config**: `deploy/api.Dockerfile`, `deploy/worker.Dockerfile`, `railway.api.json`, `railway.worker.json`, `apps/web/vercel.json`; procedure in `docs/DEPLOYMENT.md`.
- **Docs**: rewritten `README.md` (all 4.4 items except deployment URLs, which don't exist yet), `docs/DEMO.md`, `docs/DEPLOYMENT.md`, decisions D-36…D-38.

## Review findings
| Area | Result |
|---|---|
| AuthN/Z | Global JWT + roles guards, deny by default, `@Public` explicit. Roles re-read from DB. Cross-user resources return 404. ✔ |
| Registration | ADMIN not registrable; only admins grant roles. ✔ |
| Wallet verification | SEP-53 challenge, single-use, expiring. ✔ |
| Transaction authorisation | Subscriptions: only the exact prepared envelope accepted; trades: each party's signature verified against its own auth entry; platform key can't alter the call. ✔ |
| Contracts | No admin on exchange; trade id settles once; equity transfers limited to allowlist. ✔ (contract tests) |
| Idempotency | Orders/subscriptions unique per `(investor, key)`; settlement submit claimed once by conditional update. ✔ |
| Concurrency | Advisory locks per market/wallet; 4 parallel buys vs 8 shares matched exactly 8. ✔ |
| **Faucet** | **Race → fixed (above).** |
| Secrets | Only env; `.env` git-ignored; prod refuses placeholder secrets/insecure cookies. Signer secret is a Testnet key with no value. ✔ |
| Medium/low, **not** fixed | Swagger defaults on (deployment guide sets it off); migrations on boot (D-37); no order-expiry job; no per-IP limit beyond Throttler defaults. |

No critical or high issue remains open that I know of; this was a code review plus tests, **not** an external audit or penetration test.

## Verification actually run
- `pnpm typecheck` 5/5 · `pnpm lint` 5/5 · `pnpm build` 4/4 (after the final change).
- API tests: **57 passed** (7 files, includes live-Testnet M2/M3/M4 runs, 184 s). Earlier in M3: cargo 6+6+5, shared 15, worker 8, web 54 — web/worker/shared/contracts were not changed in M4 and were not re-run.
- Two confirmed Testnet transactions in the README were checked on Horizon (`successful: true`).

## Acceptance criteria (4.5)
| Criterion | Status |
|---|---|
| All four milestones complete | ⚠️ M4 deployment pending |
| Investor primary / secondary / issuer / admin workflows | ✔ (automated live-Testnet tests with script-held keys; browser smokes) |
| Contracts deployed, IDs documented | ✔ |
| End-to-end tests pass | ✔ API-level; ✖ no real-wallet-extension test |
| Critical security issues resolved | ✔ per review above |
| Frontend / backend / database / worker deployed | ✖ not deployed |
| README complete | ✔ except deployment URLs |
| Demo flow reproducible | ✔ on a local setup; not yet confirmed with real wallets |
| Demo-only disclaimers visible | ✔ (banner, DUSD labels; checked in earlier browser smokes) |

## Not verified / open
Real Freighter/xBull/LOBSTR signing incl. `signAuthEntry`; Docker image builds; hosted deployment; live failed-settlement; the Vitest first-run DI flake (not investigated in M4). The 17-step journey is covered by the M2 + M3 tests together rather than one browser-driven test.
