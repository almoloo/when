# when.

**[Try the live demo →](https://when.almoloo.com)**

**When this happens, do that.** When is a visual builder for personal on-chain automations. Choose a trigger, arrange typed blocks, and activate your flow with a wallet. Active flows run independently of your browser and the app server, subject to funding and permissions.

Built for the **Set It and Forget It** track of the Reactive Omni Buildathon. This release uses testnets and test tokens.

## Explore When

Start with a blank flow or customize one of eight templates, including Automatic Savings, Approval Watchdog, and Cross-chain Payment. Drafts are saved locally in your browser. Connect a wallet when you are ready to activate a flow or manage it on-chain.

![When landing page with an example automation](docs/screenshots/landing.jpg)

![Public workflow details showing its trigger and route](docs/screenshots/workflow.jpg)

![Run history showing a completed testnet action](docs/screenshots/run-history.jpg)

*Run history connects a callback request to the observed destination result.*

## Powered by Reactive Omni

1. **Subscribe and react.** A factory creates a workflow on Reactive Lasna. The workflow subscribes to matching origin-chain logs through the Omni system contract. The system delivers matching logs to `react(LogRecord)`, where the workflow evaluates its blocks and conditions.
2. **Schedule.** Scheduled flows subscribe to Lasna Cron events and check their due time using the reaction's timestamp. The verified scheduled run used Cron10.
3. **Request and execute.** The workflow calls `requestCallbackV_1_0` to send actions to its dedicated destination-chain executor. The executor checks both the official callback proxy and the injected Lasna workflow address, enforces spending policies, and prevents replay.
4. **Inspect the result.** Run History correlates requests and destination outcomes by execution ID. Cross-chain payments use funds already on the destination chain. Alerts are recorded on-chain.

## See a real run

An ERC-20 transfer on Base Sepolia triggered a Lasna workflow, which requested a callback. Its executor recorded an alert and completed the action on Base Sepolia.

| Step | Evidence |
| --- | --- |
| Origin event | [Base Sepolia transfer](https://sepolia.basescan.org/tx/0xcc7854a6749e5496bfa33a007cc781bf4921f25712d8791df50ebf68a43dfd01) |
| Reaction | [Lasna callback request](https://lasna.reactscan.net/tx/0x5827ecddf76b38ae2b5b38784b220a0aabc29575a81a34164de88fbc44c486c1) |
| Destination result | [Base Sepolia alert and completion](https://sepolia.basescan.org/tx/0x38ec8d114abd37d796b9c9085ab074bd0f149aacfd210cfa52b84c7701f53b82) |

The [release manifest](contracts/deployments/workflow-v1-release.json) records the shared execution ID, contract addresses, and additional Cron10 and prefunded Unichain Sepolia proofs. Verified routes include Base Sepolia → Base Sepolia, Base Sepolia → Unichain Sepolia, and Lasna Cron10 → Base Sepolia.

## On-chain template tests

| Template | Live test status |
| --- | --- |
| [Automatic Savings](docs/on-chain-tests/automatic-savings.md) | Passed. Verified a 0.001 test USDC vault deposit, workflow shutdown, and fee refunds. |
| [Large Transaction Monitor](docs/on-chain-tests/large-transaction-monitor.md) | Passed. Verified threshold, alert, cooldown, and cleanup. |
| [Cross-chain Payment](docs/on-chain-tests/cross-chain-payment.md) | Passed. A 0.001 test USDC receipt on Base Sepolia triggered a 0.002 test USDC payout on Unichain Sepolia. Verified cleanup and fee refunds. |
| [Approval Watchdog](docs/on-chain-tests/approval-watchdog.md) | Passed. Verified zero alerts at the threshold, one above it, allowance reset, and fee refunds. |

## Run locally

Use Node 26.3.0, pnpm 12.3.4, and Foundry 1.8.1.

```bash
pnpm install --frozen-lockfile
cp .env.example .env.local
pnpm dev
```

Open [localhost:3000](http://localhost:3000). The guest editor works without a wallet or RPC setup. Configure the server-only RPC URLs and `NEXT_PUBLIC_REOWN_PROJECT_ID` in `.env.local` for chain reads and wallet connection. See the [setup and operations guide](docs/operations.md) for endpoints, template requirements, withdrawals, and development checks.

When uses Next.js, TypeScript, Tailwind CSS, Wagmi, Viem, Dexie, Solidity, and Foundry. Drafts live in IndexedDB and a bounded server-side RPC proxy supports public reads and simulations. Wallets sign transactions.

## License

[MIT](LICENSE). Deployed contracts retain `UNLICENSED` SPDX headers to reproduce the pinned bytecode.
