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
