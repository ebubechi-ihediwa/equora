# M2 report — Company discovery & equity issuance

## Implemented
- **Soroban contracts** (`contracts/`): `equity-token` (SEP-41 + on-chain eligibility allowlist, minter-only issuance, pause) and `offering` (fixed-price primary sale, atomic DUSD→treasury + mint, over-allocation/min/max/open guards). Rust unit tests: 12.
- **Deployed on Stellar Testnet** (`contracts/deployments.testnet.json`, `docs/testnet-deployment.txt`): DUSD demo dollar, and token+offering for ASTRA, NOVA, VERT (fictional companies, all open, seeded).
- **API**: issuer company/offering CRUD + submit; admin review (audited) for companies, offerings, investor eligibility; offering activation that verifies contracts on-chain; subscription preparation; wallet-signed submission with envelope-hash verification; ledger-verified transaction lifecycle (AWAITING_SIGNATURE → SUBMITTED → CONFIRMED/FAILED/EXPIRED); on-chain portfolio; demo DUSD faucet (rate-limited); notifications on confirm/fail.
- **Web**: discover (offerings + companies), company profile, offering detail with on-chain contract IDs, subscribe card (cost computed with bigint, wallet signing, live tx tracker), portfolio (chain-sourced), activity, eligibility + faucet cards, issuer workspace, admin review console.

## Verification actually run
| Check | Result |
|---|---|
| `cargo test` (contracts) | 12/12 pass |
| `pnpm typecheck` / `lint` / `build` | 5/5, 5/5, 4/4 successful |
| `pnpm test` | shared 15, worker 8, web 54, api 37 — all pass |
| API e2e `m2.e2e-spec.ts` against **live Testnet** | pass: full flow — issuer→admin review→activation (mismatched contract refused)→eligibility→faucet→subscribe→sign→submit→ledger CONFIRMED→chain portfolio shows 20 shares worth 300.0000000 DUSD |
| Manual on-chain smoke via CLI | ineligible subscribe rejected (#6); eligible subscribe succeeded |
| Browser smoke (Edge, real API+web) | 10/10 pass, no overflow at 390 px, no page errors |

## Acceptance criteria
Companies created+reviewed ✅ · discovery ✅ · profiles ✅ · offerings created+reviewed ✅ · active offerings discoverable ✅ · subscriptions ✅ · wallet signing ⚠ (implemented and exercised with a programmatic signer; not yet with a real wallet extension) · Soroban issuance on Testnet ✅ · confirmed issuance in portfolio ✅ · verifiable tx status (explorer link) ✅ · demo asset identity communicated ✅ · failure/pending/expired states ✅ (expiry & failure paths unit-covered by logic, only success path exercised live) · tests pass ✅ · contract IDs documented ✅.

## Not verified / known gaps
- **Real wallet extension signing** (Freighter/xBull/LOBSTR `signTransaction`) is untested; needs a human with a wallet. Investors also need a Friendbot-funded Testnet account for fees.
- Failure/expiry live paths (chain FAILED, not-included expiry) are not exercised against the network.
- Issuer edits are limited to company PATCH while DRAFT/REJECTED; offering edit/pause/close are not built.
- Confirmation runs in the API sweeper, not the worker (D-24).
- Admin "reject" uses a fixed note; no free-text note UI.
- Seeded investors have no wallets; connect one and request eligibility.
