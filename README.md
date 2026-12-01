# When

When is a no-code builder for personal on-chain automations on Reactive Omni. The current milestone is a testnet feasibility spike.

## Getting Started

Use the Node version in `.node-version`, the pnpm version in `package.json`, and Foundry v1.8.1.

```bash
pnpm install --frozen-lockfile
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

The Next.js starter is under `src/app/`.

## Local checks

```sh
pnpm typecheck
pnpm lint
pnpm build
pnpm test
```

See the [task board](context/current-feature.md) for the spike status and [technical decisions](context/technical-decisions.md) for network evidence.

### Workflow V1 contract artifacts

Build the pinned contracts and regenerate the app's typed ABIs, executor creation
bytecode, and factory and vault runtime hashes with:

```sh
forge build --root contracts --force
node contracts/script/export-web-artifacts.mjs
node contracts/script/export-web-artifacts.mjs --check
```

The release settings live in `src/config/workflow-release.ts`. Populate the
Lasna factory and optional destination vaults and eligible tokens after
verifying deployment receipts and matching runtime bytecode to the pinned
build. Empty entries keep those deployment paths unavailable. Historical smoke
addresses in `contracts/deployments/` are evidence for the revisions they ran.

### Withdraw Automatic Savings

Deposits credit the workflow owner's wallet in the Base Sepolia SavingsVault.
Use the [verified vault deployment](https://sepolia.basescan.org/address/0xBc93D7302967fF55CE66fBEB4F01dC7e6Fd90A8a)
and the token address from the workflow's deposit policy.

1. Read `balanceOf(owner, token)` on the vault to find the owner's credited
   balance. For test USDC, 1 USDC is 1,000,000 base units. With Foundry,
   replace the placeholders with the vault, owner, and token addresses.

   ```sh
   cast call <vault> 'balanceOf(address,address)(uint256)' <owner> <token> \
     --rpc-url https://sepolia.base.org
   ```

2. With the workflow owner's wallet on Base Sepolia (chain ID 84532), call
   `withdraw(token, amount)` on the vault. Enter a positive amount in base
   units up to the credited balance. The vault sends the tokens to that wallet.
   If you use an encrypted Foundry keystore, verify its address with
   `cast wallet address --account <account>` before sending.

   ```sh
   cast send <vault> 'withdraw(address,uint256)' <token> <amount-in-base-units> \
     --rpc-url https://sepolia.base.org --chain 84532 --account <account>
   ```

3. Check the transaction receipt and read the vault balance again. The app's
   **Withdraw executor tokens** action handles tokens still held by the executor.

### RPC proxy setup

Copy `.env.example` to `.env.local` and set the server-only HTTPS upstreams for
the testnets you enable. Missing or invalid upstreams return an unavailable
response for that chain. App reads and simulations use
`POST /api/rpc/[chainId]`. Wallets submit signed transactions separately.

For a publicly reachable deployment, apply provider quotas and a hosting-level
rate limit to the route. Its in-process limits are per chain and per instance.
The route accepts a single request, caps request and response sizes, and
restricts methods, calldata, simulation gas and log ranges.

### Wallet connection

Set `NEXT_PUBLIC_REOWN_PROJECT_ID` to the Reown AppKit project ID and allow the
app's origin in the Reown dashboard. Restart the dev server or rebuild the
deployed app after changing the public ID. The guest builder remains available
when the wallet connection is unconfigured.
