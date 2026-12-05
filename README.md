# Proof of Tomorrow

One time capsule is one promise backed by ETH. Seal a capsule, check in honestly on its schedule, and open it after the final response window to settle your rewards. The single contract is `contracts/TimeCapsule.sol`.

## Run locally

1. `npm install`
2. `npm run chain:local` — starts an Ethereum development chain on localhost:8545, deploys TimeCapsule, and configures `.env.local`.
3. `npm run dev` in another terminal.
4. Add a wallet network with RPC `http://127.0.0.1:8545`, chain ID `1337`, currency `ETH`.
5. `npm run fund:local -- YOUR_WALLET_ADDRESS` sends your wallet 10 local test ETH.
6. Connect in **Your time capsules**, create a capsule, approve check-ins, open it, and withdraw earned ETH.

Keep the chain running. Restarting creates a fresh chain and updates the address. To deploy updated code onto a running local chain without resetting it: `node scripts/redeploy-local.mjs`. Old deployments remain separate and existing funds never migrate automatically.

## Capsule lifecycle

Creation takes a public promise, ETH deposit, interval, interval count, and response window. The interface accepts duration in seconds and requires it to divide evenly into 1–100 intervals, each at least 15 seconds, with a duration of at most 365 days. One active capsule per wallet keeps streak ordering deterministic.

The first check-in opens after one interval. A 60-second capsule with 15-second intervals opens cards at 15, 30, 45, and 60 seconds; with a 10-second response window the capsule opens at 70 seconds. Each Yes/No requires a wallet transaction mined within its response window. Late and duplicate reports revert. Closing the browser does not pause time. No transaction is needed to expire a card: an unanswered interval is missed by the contract's timestamp rules.

Each timely Yes earns an equal proportion of the deposit. No or missed reports place the remaining proportion in the owner's personal reserve when the capsule is opened. Integer rounding dust stays in reserve. Anyone can open an expired capsule; only the owner can check in and withdraw. Opening credits available ETH, followed by an explicit withdrawal transaction.

A perfect capsule also unlocks a reserve bonus: 10% of its deposit for the first perfect capsule, 20% for the next consecutive one, up to 50%, capped at the reserve balance. This moves the owner's existing money; it creates no yield. A non-perfect capsule resets the streak. Reserves also have a 30-day cooldown exit; adding funds does not extend an existing reserve deadline.

Completion is self-reported. The blockchain verifies deadlines, reports, and accounting, not real-world behavior. The promise and reports are public. There are no secret messages, reveal keys, beneficiary transfers, or simulated capsule balances in this flow.

## Public testnet deployment

Set RPC_URL and PRIVATE_KEY in your shell for a test-only wallet, then run `npm run deploy`. Set VITE_CONTRACT_ADDRESS and VITE_CHAIN_ID in your frontend environment to the new deployment and restart Vite. Local `.env.local` overrides `.env`; update or remove its overrides when switching networks. Never put private keys in frontend variables.

The previous Sepolia deployment used an older contract and does not support this flow. Historical transaction records in docs/sepolia-result.json are not validation of this contract. A new Sepolia deployment has not been performed. Choose longer response windows for public networks because wallet approvals and mining can exceed ten seconds. Local test ETH has no monetary value.

## Verify

`npm run compile`, `npm test`, `npm run build`.

Contract tests cover timing boundaries, unauthorized and duplicate reports, missed reports, proportional returns, streak bonuses and reset, cooldown deadlines, withdrawal, and ETH conservation. Browser visual checks have not been performed. This classroom prototype has not been audited.
