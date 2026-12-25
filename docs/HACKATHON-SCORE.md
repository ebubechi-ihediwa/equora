# Equora: Stellar Hacks: Full Orbit scorecard

**Estimated score: 89 / 100**

_An evidence audit against the listed criteria (weights unverified: the official page was unreachable). Innovation and market fit are proxies; judges weigh quality, not only presence._

| Criterion | Score |
|---|---|
| Working product | 30 / 30 |
| Innovation | 25 / 25 |
| Market fit | 16 / 25 |
| Code quality | 18 / 20 |

## Submission requirements (must all pass to be eligible)

- ✘ Public source repository (github.com/ebubechi-ihediwa/equora is PRIVATE or missing (anonymous access gets 404): make it public before submitting)
- ✔ README present
- ✔ Runs on Stellar testnet or mainnet, with contract IDs or transaction hashes (10 contract IDs)
- ✔ Run instructions or a live link
- ✘ Live link in the README (add the live URL to the top of the README)
- ✔ Only work done during 2026-12-14 to 2026-12-29 counts (89/89 commits inside the window)

## Working product: 30 / 30

- ✔ Web app is live (4) — https://equora-puce-six.vercel.app → 200
- ✔ API is live and healthy (database and RPC up) (4) — https://api-production-6788e416.up.railway.app/api/v1/health/ready → 200
- ✔ Contracts exist on Stellar Testnet (6) — 10/10 contract IDs found on the ledger
- ✔ Real subscriptions on at least 3 live offerings (3) — 5 offerings with confirmed subscriptions
- ✔ Secondary-market trades settled on-chain (3) — 2 markets with a settled trade
- ✔ End-to-end tests against real Testnet (3) — 6 e2e spec files
- ✔ Wallet connection (Stellar Wallets Kit) (2) — apps/web/package.json
- ✔ Demo guide for judges (2) — docs/DEMO.md
- ✔ Core journeys exist for investor, issuer and admin (3) — 5/5 key pages

## Innovation: 25 / 25

- ✔ Atomic, dual-signed secondary-market settlement contract (6) — contracts/exchange/src/lib.rs
- ✔ On-chain compliance allowlist (eligibility enforced in the token) (4) — contracts/equity-token/src/lib.rs
- ✔ Oracle-anchored price bands (SEP-40 reference prices) (4) — apps/api/src/market/price-reference.service.ts
- ✔ Automatic contract deployment when an admin approves an offering (4) — apps/api/src/market/offering-deployer.service.ts
- ✔ Chain event indexer keeps holdings in sync (3) — apps/api/src/market/event-indexer.service.ts
- ✔ Non-custodial: users sign their own transactions (2) — apps/api/src/market/market.dto.ts
- ✔ Web push notifications (2) — apps/api/package.json

## Market fit: 16 / 25

- ✔ Separate apps for investors, issuers and admins (5) — (investor), issuer, admin
- ✔ Guided onboarding (walkthrough tours and wizards) (3)
- ✘ README states the problem, the users and the value (4) — README.md
- ✔ Risk and compliance disclosures shown to users (3)
- ✔ Public landing page with SEO and share previews (3) — opengraph-image, sitemap
- ✔ Real-world asset angle (RWA catalogue) (2) — app/(investor)/real-assets
- ✘ Roadmap or next steps documented (2)
- ✘ Business model documented (a section on fees, revenue or who pays) (3) — README or docs/BUSINESS-MODEL.md

## Code quality: 18 / 20

- ✔ TypeScript compiles cleanly (web and API) (4)
- ✔ Lint passes (3)
- ✔ Unit tests pass (4)
- ✔ Broad test suite (20+ test files) (2) — 29 test files
- ✘ Continuous integration workflow (2) — .github/workflows
- ✔ README covers setup, environment, architecture and tests (2) — README.md
- ✔ No secrets committed (Stellar seeds, private keys) (3) — 379 tracked files clean

## Biggest gaps (most points to gain first)

- **+4** README states the problem, the users and the value: Open the README with: the problem, who it is for, and why Equora.
- **+3** Business model documented (a section on fees, revenue or who pays): Add a Business model section: who pays (issuer listing fee, trading fee) and how much.
- **+2** Roadmap or next steps documented: Add a Roadmap section to the README.
- **+2** Continuous integration workflow: Add a GitHub Actions workflow that runs typecheck, lint and tests.

