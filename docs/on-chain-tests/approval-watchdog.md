# Approval Watchdog on-chain test

**Passed on December 6, 2026 UTC.** The exact-threshold approval reached Lasna and produced no alert. The above-threshold approval produced one alert. The allowance stayed at 1,001 base units until the owner reset it. The owner shut down the workflow and executor and recovered the unused fee funds.

## Setup

| Input | Value |
| --- | --- |
| Template | `approval-watchdog` |
| Source checked | `849be666ae3430c8c886bfecdece2b4f0189e678` |
| Route | Base Sepolia (`84532`) → Reactive Lasna (`5318007`) → Base Sepolia |
| Test USDC | `0x036CbD53842c5426634e7929541eC2318f3dCF7e`, 6 decimals |
| Watched owner | `0x4263F62504C5d70248f98dC2F6007839A2F6aaB3` |
| Watched spender | `0xe2A48FF9A15A6C107538A00049260af6F60Ec6f9` |
| Threshold and control approval | 1,000 base units (0.001 test USDC) |
| Above-threshold approval | 1,001 base units (0.001001 test USDC) |

## Preflight

The public Base Sepolia reads began at head 68,002,194. The watched owner had 0.455777002885160335 test ETH and 19,996,997 test USDC base units. Its allowance to the watched spender was zero. Both `approve(address,uint256)` calls estimated 56,216 gas from the owner.

The public Lasna reads began at head 10,057,652. The owner had 0.188207799997076121 lREACT. The pinned factory bytecode matched the [release manifest](../../contracts/deployments/workflow-v1-release.json). The Base Sepolia callback proxy and Lasna system contract returned bytecode at the documented addresses. [Reactive testnet addresses](https://dev.reactive.network/origins-and-destinations)

In Safari, **Use Template** opened a new draft URL. The editor initially stalled on **Opening draft…** but loaded later. The configured draft passed readiness checks. The Lasna review quoted 0.06 lREACT in reaction funding and 0.291740848 lREACT in estimated gas. The owner signed creation in MetaMask on iOS and paid 0.28931392 lREACT in gas. Safari displayed the confirmed hash in **Receipt recovery**. Checking it advanced to **Pending activation** without another submission or page reload during receipt verification.

The Lasna factory emitted `WorkflowCreated` for `0x465975DcB54c0EB3D7f36691a1F667DCDd3C607E` with config hash `0x45a05a840b4bde57239ef5338a61a0ee3b7effee490db2a9240fb0837f15476f`. At creation block 10,058,147, the workflow was pending with 0.06 lREACT and no executor. The Base Sepolia executor review quoted 0.0001 test ETH in callback funding and 0.000008336616 test ETH in estimated gas.

The owner deployed Base Sepolia executor `0xda261100503b2004d848351251a6587c65254961`. At block 68,005,554, it was enabled and held 0.0001 test ETH. Readbacks matched the owner, workflow, config hash, official Base Sepolia proxy `0x476F44b11F5C942c58f4c8E3d0300E5710743585`, and policy hash `0x569e75fc77c1a856f6daaf9e69d8a9566ca34aa47f9133711ce065a571af0cfd`. Safari verified the prefilled receipt without reloading. The Lasna activation simulation estimated 59,951 gas. The review quoted zero native value and 0.006714512 lREACT in gas.

`pnpm exec vitest run src/features/templates/approval-watchdog.test.ts` passed three tests. `forge test --root contracts --match-test 'test.*Approval'` passed two tests, covering the owner and spender filters and the strict threshold comparison.

The owner activated the workflow with the verified executor. The activation receipt emitted the system subscription at log 1 and the Active lifecycle event at log 2. At Lasna block 10,058,346, the workflow was Active and its request count was zero. `rnk_getFilters` returned active filter `0x536174658281bd9ee451acc9740b07b5` for the Base Sepolia token, `Approval` topic, indexed owner and indexed spender in the setup table. Safari verified the prefilled activation hash without reloading.

## Live results

The owner sent each approval from the `when-testnet` Foundry account. The control was verified on Lasna before the owner sent the positive approval. Replace `AMOUNT` with `1000` for the control or `1001` for the positive case.

```bash
cast send 0x036CbD53842c5426634e7929541eC2318f3dCF7e \
  'approve(address,uint256)' 0xe2A48FF9A15A6C107538A00049260af6F60Ec6f9 AMOUNT \
  --rpc-url https://sepolia.base.org --account when-testnet
```

The owner's control approval emitted exactly 1,000 base units at Base Sepolia block 68,006,577, log 11. The owner-to-spender allowance read 1,000 at that block. The native Lasna delivery at block 10,058,443 matched the origin chain, token, owner, spender, transaction hash, log index and amount in its calldata. The delivery succeeded with no logs, the request count remained zero at the delivery block, and no `CallbackRequested` events appeared from activation block 10,058,346 through block 10,058,511.

The owner's positive approval emitted 1,001 base units at Base Sepolia block 68,007,355, log 1. Its Lasna reaction requested a callback to the dedicated executor at block 10,058,582, log 2, using the exact origin hash and log index. The official Base Sepolia proxy delivered the callback at block 68,007,358. The executor emitted `Alert` at log 25 with code 1, message `Large token approval` and amount detail 1,001. It emitted `ExecutionCompleted` at log 26 with one action. The request and the two executor logs share execution ID `0xdbe22dbb13f3e7ccc0af58342096a859eee3f2623e80dc9b49a8b063c317bd7c`, independently derived as `keccak256(abi.encode(5318007, workflow, 84532, originTxHash, 1))`. The workflow request count was one and the executor marked the ID processed.

The watched owner-to-spender USDC allowance still read exactly 1,001 base units at the callback block and in a subsequent public read.

## Cleanup

The owner paused the Lasna workflow, disabled the Base Sepolia executor, and reset the watched allowance to zero. Both `withdrawNative(uint256)` receipts succeeded and recorded refunds to the owner of **0.0157614 lREACT** and **0.0000991982716 Base Sepolia test ETH**. Public reads after both refunds confirmed zero native balances, Paused status, no native subscription, a disabled executor, and zero watched allowance. The request count remained one and the executor still marked the alert's execution ID as processed.

## Transaction receipts

The owner sent 0.003 test ETH to the official Base Sepolia faucet using `request(address)`. Public Lasna balance reads at blocks 10,057,907 and 10,057,908 increased from 0.188207799997076121 to 0.488207799997076121 lREACT. All listed receipts succeeded. [Reactive faucet instructions](https://dev.reactive.network/reactive-mainnet#get-testnet-react)

| Operation | Chain | Block | Relevant log index | Transaction hash |
| --- | --- | ---: | ---: | --- |
| Faucet request | Base Sepolia | 68,003,627 | 15 | [`0x4c26726d006ab6ccbd621dbfc617281dcc204e474023c206759061c534689443`](https://sepolia.basescan.org/tx/0x4c26726d006ab6ccbd621dbfc617281dcc204e474023c206759061c534689443) |
| Faucet credit | Reactive Lasna | 10,057,908 | 1 | [`0x7ec3c181508657f6a5256246ba4bc934639e5025495dd3a9e9e725eb33664d78`](https://lasna.reactscan.net/tx/0x7ec3c181508657f6a5256246ba4bc934639e5025495dd3a9e9e725eb33664d78) |
| Create pending workflow | Reactive Lasna | 10,058,147 | 1 | [`0x3e9c7e94dd18896b2602a979dd072997296ed9cf7679f4b86a7fd17fa614bbd6`](https://lasna.reactscan.net/tx/0x3e9c7e94dd18896b2602a979dd072997296ed9cf7679f4b86a7fd17fa614bbd6) |
| Deploy and fund dedicated executor | Base Sepolia | 68,005,554 | | [`0x27e38e781da84b754bc8adaa65b243f9e97802985696f47e1e8d52afd63a3857`](https://sepolia.basescan.org/tx/0x27e38e781da84b754bc8adaa65b243f9e97802985696f47e1e8d52afd63a3857) |
| Activate and subscribe | Reactive Lasna | 10,058,346 | 1, 2 | [`0xa9d3799bf04e1f6ec3540c3d05dca8b1406ed0e0b2be77efe9369ebf0623200a`](https://lasna.reactscan.net/tx/0xa9d3799bf04e1f6ec3540c3d05dca8b1406ed0e0b2be77efe9369ebf0623200a) |
| Approve exactly 1,000 base units | Base Sepolia | 68,006,577 | 11 | [`0x26ae8c2b40dbd6443386f1b8215623a2d89712bfdb8a8760e6b14a02ea140df5`](https://sepolia.basescan.org/tx/0x26ae8c2b40dbd6443386f1b8215623a2d89712bfdb8a8760e6b14a02ea140df5) |
| Deliver control approval | Reactive Lasna | 10,058,443 | | [`0xe99d0de725bd8facc01fce190998604132d973b7393c3629025628339fcec6c8`](https://lasna.reactscan.net/tx/0xe99d0de725bd8facc01fce190998604132d973b7393c3629025628339fcec6c8) |
| Approve 1,001 base units | Base Sepolia | 68,007,355 | 1 | [`0x98911a79a5233230f8a4488c2528dac86fe5f624db787b905f6bf0726115a341`](https://sepolia.basescan.org/tx/0x98911a79a5233230f8a4488c2528dac86fe5f624db787b905f6bf0726115a341) |
| Deliver positive approval and request callback | Reactive Lasna | 10,058,582 | 1, 2 | [`0xec48f0ddb5f99afd2716053d68f367710c91221ceafefa4fb0bbfb704b2b28d2`](https://lasna.reactscan.net/tx/0xec48f0ddb5f99afd2716053d68f367710c91221ceafefa4fb0bbfb704b2b28d2) |
| Record alert and complete action | Base Sepolia | 68,007,358 | 25, 26 | [`0xb25a6c522051b13f233ef44de89a028dabb26eb3ac8a94f84ae00735251aa26b`](https://sepolia.basescan.org/tx/0xb25a6c522051b13f233ef44de89a028dabb26eb3ac8a94f84ae00735251aa26b) |
| Pause and unsubscribe | Reactive Lasna | 10,058,764 | 1, 2 | [`0xab001014161d278456cc3cef6a04c373a5e27e2813f68111168dfb79fa06450a`](https://lasna.reactscan.net/tx/0xab001014161d278456cc3cef6a04c373a5e27e2813f68111168dfb79fa06450a) |
| Disable the executor | Base Sepolia | 68,008,463 | 15 | [`0xe0c9c348a280dff5d006a8381f6fdedb0b2256bfe80cc1dc56b001c353ab2fcf`](https://sepolia.basescan.org/tx/0xe0c9c348a280dff5d006a8381f6fdedb0b2256bfe80cc1dc56b001c353ab2fcf) |
| Reset the watched allowance | Base Sepolia | 68,008,562 | 0 | [`0x848c41bd938c259d41c3c576b0f19a2be8940ff106b79b670273064c3d65ccfc`](https://sepolia.basescan.org/tx/0x848c41bd938c259d41c3c576b0f19a2be8940ff106b79b670273064c3d65ccfc) |
| Refund workflow reserves | Reactive Lasna | 10,058,883 | 1 | [`0x1cdc220b51a18e2f8f21dd0c3196391a8d77283bbce5ebc3cabab29590f55de4`](https://lasna.reactscan.net/tx/0x1cdc220b51a18e2f8f21dd0c3196391a8d77283bbce5ebc3cabab29590f55de4) |
| Refund executor reserves | Base Sepolia | 68,009,105 | 3 | [`0x68e10eeae5b28d3f4131cde1dd26cb46fd43d1f3a98b7f594b359cd9ceefbd17`](https://sepolia.basescan.org/tx/0x68e10eeae5b28d3f4131cde1dd26cb46fd43d1f3a98b7f594b359cd9ceefbd17) |

Use the RPC URL for the receipt's chain when reproducing a check.

```bash
cast receipt 0xb25a6c522051b13f233ef44de89a028dabb26eb3ac8a94f84ae00735251aa26b \
  --rpc-url https://sepolia.base.org
cast receipt 0xec48f0ddb5f99afd2716053d68f367710c91221ceafefa4fb0bbfb704b2b28d2 \
  --rpc-url https://lasna-rpc.rnk.dev
```

Final review matched all 15 receipt hashes, statuses, blocks, and documented log indexes against public RPC. `pnpm test` passed 247 Vitest and 85 Foundry tests, with 13 optional fork tests skipped. `pnpm build` and the release artifact parity check passed.
