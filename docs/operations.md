# When

**When this happens, do that.** When is a visual builder for personal on-chain
automations on Reactive Omni. Pick a trigger, arrange typed blocks, and activate
the workflow from your wallet. Once active, it runs independently of the browser
and the app server.

Built for **Set It and Forget It** at the Reactive Omni Buildathon. This release
uses testnets and test tokens only.

## See a real run

A transfer of one ERC-20 base unit on Base Sepolia triggered a workflow created in When.
Reactive Lasna matched the event, requested a callback, and ended the one-shot
workflow. On Base Sepolia the official callback proxy delivered the request, and
the workflow's executor recorded Alert 42 and completed one action.

To verify the run, follow the three transaction receipts in order.

| Leg | Receipt | Event |
| --- | --- | --- |
| Base Sepolia origin | [ERC-20 transfer](https://sepolia.basescan.org/tx/0xcc7854a6749e5496bfa33a007cc781bf4921f25712d8791df50ebf68a43dfd01) | `Transfer`, log 0 |
| Reactive Lasna reaction | [Callback request](https://lasna.reactscan.net/tx/0x5827ecddf76b38ae2b5b38784b220a0aabc29575a81a34164de88fbc44c486c1) | `CallbackRequested`, log 4 |
| Base Sepolia destination | [Callback and alert](https://sepolia.basescan.org/tx/0x38ec8d114abd37d796b9c9085ab074bd0f149aacfd210cfa52b84c7701f53b82) | `Alert`, log 47, and `ExecutionCompleted`, log 48 |

The request and completion share execution ID
`0xca7c1bb71d9966abd37fedac580ef3495427fdefc3c868fc5922f662f04d0e41`.
The [release manifest](../contracts/deployments/workflow-v1-release.json) records
the workflow and executor addresses, deployment receipts, runtime hashes and
cleanup. It also links two earlier C1 runs that verified a Lasna Cron10 alert
and a prefunded payout on Unichain Sepolia.

If an explorer is unavailable, use Foundry and `jq` to read the same receipts
from the public RPC endpoints in the manifest.

```bash
jq -r '.publicRpcByChainId as $rpc | .primaryRun |
  .origin,.reaction,.completion | [.hash, $rpc[(.chainId|tostring)]] | @tsv' \
  contracts/deployments/workflow-v1-release.json |
while IFS="$(printf '\t')" read -r hash rpc_url; do
  cast receipt --rpc-url "$rpc_url" --json "$hash"
done
```

## Run locally

Use Node 26.3.0, pnpm 12.3.4 and Foundry 1.8.1. From the repository root:

```bash
pnpm install --frozen-lockfile
cp .env.example .env.local
pnpm dev
```

Open [localhost:3000](http://localhost:3000) and choose **Open builder** to start
blank or **Browse templates** for a recipe. Drafts are stored in this browser.

The guest editor works without wallet or RPC setup. To enable public chain
reads and deployment review, set these HTTPS upstreams in `.env.local` and
restart the server.

| Server-only variable | Testnet | Public endpoint for local testing |
| --- | --- | --- |
| `REACTIVE_RPC_URL` | Reactive Lasna (5318007) | `https://lasna-rpc.rnk.dev` |
| `BASE_SEPOLIA_RPC_URL` | Base Sepolia (84532) | `https://sepolia.base.org` |
| `UNICHAIN_SEPOLIA_RPC_URL` | Unichain Sepolia (1301) | `https://sepolia.unichain.org` |

For wallet connection, set `NEXT_PUBLIC_REOWN_PROJECT_ID` to your Reown AppKit
project ID and allow the app origin in the Reown dashboard. Rebuild when changing
the public ID for a production deployment. Keep private RPC URLs and credentials
in server-only variables.

To inspect the deployed workflow and its current permissions without connecting
a wallet, open the [local workflow details](http://localhost:3000/flows/5318007/0xE52e2c061D3CFad7214D23AfDc5a961c550e8F0A).
**Run history** scans backward from the latest block in bounded ranges. For
direct access to the recorded run, use the [transaction receipts](#see-a-real-run).

## Build a workflow

| Template | Trigger and action | Testnet setup |
| --- | --- | --- |
| Automatic Savings | Save a percentage of incoming ERC-20 tokens in the Base Sepolia vault. | Configure the owner as recipient, use the listed test USDC and set bounded spending limits. |
| Large Transaction Monitor | Record an on-chain alert when a Base Sepolia transfer exceeds the threshold and passes cooldown. | Supply the sender, token, threshold and cooldown. |
| Cross-chain Payment | A Base Sepolia transfer at or above the threshold triggers a fixed ERC-20 payment on Unichain Sepolia. | Configure the recipient and limits, then prefund the destination executor with the payout token. |
| Approval Watchdog | Record an alert when a Base Sepolia ERC-20 approval exceeds the threshold. | Supply the token, approving wallet and threshold. Optionally filter by spender. The workflow leaves the approval in place. |
| Automatic Donation | Donate a percentage of eligible incoming tokens on Base Sepolia. | Watch your wallet and enter the minimum receipt, percentage, fixed recipient and spending caps. Authorize a bounded allowance for the same token. |
| Recurring Payment | A due Lasna schedule requests a fixed ERC-20 payment on Base Sepolia. | Enter the first due time, repeat interval, Cron cadence, recipient, amount and caps. Prefund the executor and maintain fee funds for schedule checks and callbacks. |
| Revenue Splitter | Send incoming tokens to two recipients on Base Sepolia. The second gets the rounding remainder. | Watch your wallet and enter the first share, two distinct recipients and a cap for each policy. Both use the receipt token and share a bounded allowance. |
| One-Time Reward | The first matching Base Sepolia contract event requests a fixed payout and ends the Lasna workflow. | Enter the emitter, static event layout and any intended filters. Set a fixed recipient, positive amount and caps, then prefund the executor. |

Select **Use Template**, complete the required fields, and choose **Preview
flow**. Connect a testnet wallet and select **Check deployment readiness** to
review the required transactions. Creation and activation use Lasna. Executor
deployment, spending permissions and callback fees use the destination chain.

Verified callback routes cover Base Sepolia back to Base Sepolia, Base Sepolia
to Unichain Sepolia, and native Lasna Cron10 to Base Sepolia. Cross-chain
payments draw from funds already on the destination. Alerts appear in run
history as on-chain events.

Enter matching token addresses and decimals wherever a template reuses a token.
For Recurring Payment, enter the first due time in Unix seconds. A due check
requests at most one payment, even if several intervals were missed.
Revenue Splitter runs both transfers in one destination transaction, so either
failure rolls back the payout. For One-Time Reward, check the destination
result in **Run history**. If the payout fails after the workflow ends, you
may need to clone the workflow and deploy it again.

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

## Architecture

The Next.js app saves drafts to IndexedDB and compiles them to the Workflow V1
ABI. The Lasna factory creates and registers the on-chain workflow. The
workflow subscribes to an origin event, evaluates conditions, and requests a
callback to a dedicated executor. The executor verifies the official proxy and
the bound Lasna workflow, enforces configured spending limits, and records the
action result. Run history correlates the Lasna request and destination result
by execution ID.

The app's server exposes a bounded, allowlisted RPC route for reads and
simulations. All signing happens in the wallet. A public deployment needs a
Next.js server runtime, provider quotas and a hosting-level limit on
`/api/rpc/[chainId]`. The built-in limits apply per chain and server instance.

## Development checks

```bash
pnpm lint
pnpm typecheck
pnpm test
forge build --root contracts --force
node contracts/script/export-web-artifacts.mjs --check
pnpm build
```

The test command runs Vitest and Foundry. Fork cases are opt-in. To regenerate
the ABI and bytecode exports after changing contracts, run
`node contracts/script/export-web-artifacts.mjs` after the forced Foundry build.
Live release addresses are pinned in `src/config/workflow-release.ts`. Check
deployment receipts and runtime bytecode before changing a pin.

## License

The [MIT license](../LICENSE) applies to the source distributed in this repository,
including Solidity. The deployed contracts were built with `UNLICENSED` SPDX
headers. The source retains those headers to reproduce the pinned bytecode.
