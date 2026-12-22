# M3 report — Secondary marketplace & settlement

## Implemented
- **Exchange contract** (`contracts/exchange`) — dual-authorised atomic settlement, replay-protected; deployed on Testnet (`contracts/deployments.testnet.json` → `exchange`). 5 Rust tests.
- **API**: markets (indicative price from last *settled* trade else the offering price, labelled), aggregated order book, public tape of settled trades only, availability (chain balance minus reservations); limit orders with validation, idempotency, reservations, price-time matching with partial fills and no self-trades; cancellation (blocked for quantity committed to a match); trade settlement prepare → per-party signature → platform submit; ledger-verified SETTLED / FAILED / EXPIRED with order rollback; notifications.
- **Web**: Markets list, market page (stats, order book, Buy/Sell limit form with review step and demo/“match is not a trade” notices, your orders with cancel, your executions with a per-trade settlement/sign flow and status, settled tape), link from offering page.

## Verification actually run
| Check | Result |
|---|---|
| `cargo test` | exchange 5/5 (plus earlier 12) |
| `pnpm typecheck` / `lint` / `build` | 5/5, 5/5, 4/4 |
| `pnpm test` | shared 15, worker 8, web 54, api 40 — all pass |
| `m3.e2e-spec.ts` on **live Testnet** | pass: real shares obtained via primary offering; rejected invalid orders; reservations (21>20 shares, 6 free after 15 reserved); idempotent order key; self-trade not matched; 8-share buy matched 5@20 then 3@20 in time order (maker price); orders show SETTLEMENT_PENDING / PARTIALLY_FILLED; matched trades absent from tape & last price null; committed order not cancellable; 4 parallel buys vs 8 supply → exactly 8 matched, no sell order over-filled; wrong-key signature rejected; stranger gets 404; one signature insufficient; both signatures → ledger SETTLED; second settle attempt 409; chain balances buyer 5 / seller 15; tape shows tx hash; last price = 20 DUSD; rollback restores quantity |
| Browser smoke (Edge) | 5/5, no page errors, no overflow |

## Acceptance criteria
Buy ✅ · sell ✅ · invalid rejected ✅ · reservations ✅ · price-time ✅ · partial fills ✅ · duplicate execution prevented ✅ (advisory locks + single-claim submit + on-chain trade id) · cancellation ✅ · Soroban settlement on Testnet ✅ · atomic both legs ✅ (contract tests; live success path) · correct authorisation ✅ (both parties' entries verified server-side and on-chain) · match not shown as trade ✅ · confirmed trades update ownership projections ✅ · failed transactions handled ✅ (rollback unit-exercised, live failure not triggered) · concurrency & integration tests ✅.

## Not verified / known gaps
- **Real wallet `signAuthEntry`** is untested (and may be unsupported by some wallets; the V2 preimage is new). Server and contract verified with a programmatic Ed25519 signer.
- Live *failed* on-chain settlement not triggered; rollback covered by a DB-level test.
- Both parties must be present within ~12 minutes; there is no push notification beyond the in-app one.
- No order expiry job and no market orders (limit only, per scope). Order history view is the market-page list (no dedicated history page).
- Worker still unused; reconciliation runs in the API (D-24/D-35).
- Vitest sometimes fails to load the Nest app on the first run after source edits (a "Reflector undefined" DI error); a rerun passes. Cause not yet found — to be investigated in M4.
