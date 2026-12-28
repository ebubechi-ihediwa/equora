# Passkey spike (not part of the app)

Proves a passkey smart wallet works on Stellar Testnet with the `smart-account-kit` SDK (OpenZeppelin smart account, WebAuthn verifier).
Run in headless Chrome with a virtual authenticator: create a passkey wallet, fund it via Friendbot, sign an XLM transfer with the passkey.

Setup in a scratch folder: `npm i smart-account-kit@0.11.1 @stellar/stellar-sdk@^17.4.0 esbuild puppeteer-core`,
then `npx esbuild app.js --bundle --format=iife --outfile=bundle.js --platform=browser --define:global=window` and `node drive.mjs`.

Findings:
- Needs `timeoutInSeconds` above the default 30 if the machine clock is behind the network (we saw `txTOO_LATE`).
- Needs a funded dedicated `deployerSecret` or a relayer. The shared default deployer is sign-only.
- `autoFund` needs `nativeTokenContract`.
- Contract accounts cannot `signMessage`, so Equora's wallet-login challenge needs a passkey-assertion path.
- The SDK states it is unaudited.

## Contract test (subscribe and settle with a passkey wallet)

`contracts-test.js` and `contracts-drive.mjs` run Equora's own contracts (deployed by `pnpm quickstart` chain mode, read from `.chain/`) against a passkey smart wallet.

Result on Testnet (all confirmed, Horizon `successful: true`):
- Passkey wallet made eligible on the ASTRA allowlist, funded with DUSD, then **subscribed to 10 ASTRA** in the offering with its passkey (`offering.subscribe`, 2 auth contexts: subscribe and the nested DUSD transfer).
- **Dual-authorised trade**: the passkey wallet bought 5 ASTRA at 26 DUSD from a normal Stellar account through `exchange.settle_trade`. Balances afterwards: wallet 15 shares and 9,619 DUSD, seller 95 shares and 130 DUSD.

Findings:
- A contract account needs `contextRuleIds` with **one entry per auth context** in the invocation tree (a nested token transfer counts). One id for a two-context call fails with `Error(Auth, InvalidAction)`.
- `kit.executeAndSubmit(target, fn, args, { contextRuleIds })` also works for a single-party call such as `subscribe`.
- SDK 17 represents credentials as `addressV2`. `authorizeEntry` for a G keypair failed against these entries here (`InvalidAction`). Making the G party the transaction source avoids the problem. Equora's own signing path for G wallets is separate and was verified earlier.
- Equora's API builds settlement auth entries itself, so supporting passkeys there means signing with the kit and passing the context rule ids.
