# Equora Soroban contracts (Stellar Testnet, demo only)

- `equity-token` — SEP-41 token. `restricted=true` => equity token (on-chain eligibility allowlist, minter-only issuance, pause). `restricted=false` => DUSD demo dollar (not USDC, no value).
- `offering` — fixed-price primary offering: `subscribe` pulls DUSD to the issuer treasury and mints equity atomically; over-allocation, min/max and closed windows enforced on-chain.

Build/test (Windows needs enough free commit memory; use `CARGO_BUILD_JOBS=1`):
`cargo test` · `stellar contract build`

Deployed IDs: see `docs/testnet-deployment.txt` (Testnet; deployer key lives only in the local stellar CLI keystore, never in the repo).
