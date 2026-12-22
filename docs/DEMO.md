# Demo script (about 10 minutes, two wallets)

You need two Testnet wallets (Freighter, xBull or LOBSTR, set to Testnet) funded from https://friendbot.stellar.org. Seeded accounts use the `SEED_DEMO_PASSWORD` you chose.

1. **Admin** (`admin@equora.demo`) → *Admin → Investor eligibility*: nothing yet. Keep this tab for step 3.
2. **Investor A** (`investor.a@equora.demo`): sign in → connect wallet 1 and sign the ownership message → *Overview → eligibility card*.
3. Admin approves A's eligibility (this adds the wallet to the on-chain allowlist when A first transacts).
4. A: **Overview → Get 10,000 DUSD** (faucet), then **Discover → ASTRA** → subscribe to e.g. 20 shares → sign in the wallet → wait for *Confirmed*. *Portfolio* shows the shares read from the chain.
5. **Investor B** (`investor.b@equora.demo`, a different browser profile): connect wallet 2, request eligibility, admin approves, take the faucet on Overview.
6. A: **Markets → ASTRA → Sell** 5 shares at a limit price → review → submit. The book shows the ask.
7. B: **Buy** 5 at that price. The orders match (status *Matched*, not yet a trade: nothing has moved).
8. **My activity → Start settlement & sign** (either party), then **both** A and B use *Sign settlement* and approve in their wallets.
9. The page moves *Settlement pending → Settled* once the ledger confirms. A's DUSD rose and shares fell by 5; B's are the reverse. The public trade tape and last price now show the trade; *Activity* lists both transactions with Stellar Expert links.

Failure paths to show: reject the wallet prompt (trade stays pending, can retry); let the 12-minute window lapse (trade expires, quantity returns to the book); try to sell more than you hold (order rejected); wrong-network wallet (banner blocks signing).
