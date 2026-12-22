#!/usr/bin/env bash
# Deploys an equity token + offering for one demo company on Stellar Testnet and opens it.
# Usage: ./deploy-offering.sh TICKER "Token name" PRICE_BASE_UNITS TOTAL_SHARES MIN MAX
# Requires: stellar CLI, key alias `equora-deployer`, built wasm (stellar contract build), docs/testnet-deployment.txt (DUSD id).
set -euo pipefail
T="$1"; NAME="$2"; PRICE="$3"; TOTAL="$4"; MIN="$5"; MAX="$6"
cd "$(dirname "$0")"; W=target/wasm32v1-none/release; I="--source equora-deployer --network testnet"
source <(sed 's/^/export /' ../docs/testnet-deployment.txt); A=$(stellar keys address equora-deployer)
TOK=$(stellar contract deploy --wasm $W/equity_token.wasm $I 2>&1 | tail -1)
stellar contract invoke --id "$TOK" $I -- initialize --admin "$A" --name "$NAME" --symbol "$T" --decimals 0 --restricted true >/dev/null 2>&1
OFF=$(stellar contract deploy --wasm $W/offering.wasm $I 2>&1 | tail -1)
CFG="{\"admin\":\"$A\",\"equity_token\":\"$TOK\",\"payment_token\":\"$DUSD\",\"treasury\":\"$A\",\"price_per_share\":\"$PRICE\",\"total_shares\":\"$TOTAL\",\"min_shares\":\"$MIN\",\"max_shares_per_investor\":\"$MAX\"}"
stellar contract invoke --id "$OFF" $I -- initialize --config "$CFG" >/dev/null 2>&1
stellar contract invoke --id "$TOK" $I -- set_minter --minter "$OFF" --allowed true >/dev/null 2>&1
stellar contract invoke --id "$TOK" $I -- set_eligible --who "$A" --eligible true >/dev/null 2>&1
stellar contract invoke --id "$OFF" $I -- set_open --open true >/dev/null 2>&1
echo "${T}_TOKEN=$TOK"; echo "${T}_OFFERING=$OFF"
