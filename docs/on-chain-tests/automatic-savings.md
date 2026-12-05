# Automatic Savings on Base Sepolia

**Status — Passed.** The live test saved 0.001 test USDC and the owner recovered both unused fee balances. The workflow is paused and its executor is disabled.

## Test configuration

The owner cloned **Automatic Savings** in the When editor and configured the owner's incoming Base Sepolia test USDC as the trigger. A separate test wallet sent **0.010001 USDC** (10,001 base units). The template calculates **10%** (1,000 basis points) in integer base units, so the expected deposit was **0.001 USDC** (1,000 base units). Both spending caps and the dedicated executor allowance were set to 0.001 USDC.

The passing run must show the incoming `Transfer` on Base Sepolia, the matching `CallbackRequested` on Lasna, and a Base Sepolia callback with `ExecutionCompleted` and the pinned vault's `Deposited` log. The owner's vault credit must rise by exactly 1,000 base units.

## Preflight on 2026-12-05 UTC

| Item | Observed |
| --- | --- |
| Source | `e295ded`, Workflow V1 |
| Test owner candidate | `0x4263F62504C5d70248f98dC2F6007839A2F6aaB3` |
| Base Sepolia (84532) | Head 67,742,471 sampled during preflight. Candidate wallet held 0.465899393382707280 ETH, zero test USDC and zero USDC vault credit. |
| Lasna (5318007) | Head 10,009,770 sampled during preflight. Candidate wallet held 0.160505660000000000 lREACT. |
| Lasna factory | `0x0a017abe4CCA584A2474B73916DF5EEB67A67cf0`. Runtime hash matched the release manifest. |
| Base Sepolia vault | `0xBc93D7302967fF55CE66fBEB4F01dC7e6Fd90A8a`. Runtime hash matched the release manifest. |
| Base Sepolia test USDC | `0x036CbD53842c5426634e7929541eC2318f3dCF7e`. `decimals()` returned 6. |
| Base Sepolia callback proxy | Code was present at the pinned address `0x476F44b11F5C942c58f4c8E3d0300E5710743585`. |
| Lasna creation | A read-only estimate with a simulated signer balance returned 2,546,902 gas. At the sampled gas price of 112 gwei, creation needed about **0.345253024 lREACT** including the 0.06 lREACT workflow funding. Activation and cleanup are additional. |
| Base Sepolia executor | Planned callback funding is 0.0001 ETH, plus deployment and other gas. The live app quote remains pending. |

The locally compiled candidate has config hash `0x9248b650a9abdbd0717d4a03a94630aa0ce2e486860cca03044eabb4dfb07ada` and policy hash `0xa082613eb75332341e930a54e881dc509415d0a580eaafae02f9f6e4e3d300f4`. Public contract pins and deployment receipts are recorded in the [release manifest](../../contracts/deployments/workflow-v1-release.json).

After the owner reported receiving USDC, a second public RPC read still showed zero at the recorded address with the Base Sepolia head at 67,743,253. The Lasna balance was unchanged with the head at 10,009,915. The funded address or transfer hash is needed to reconcile the top-up.

The subsequent Circle faucet credit is confirmed. The recorded owner holds **20 Base Sepolia test USDC**. The successful credit emitted a `Transfer` of 20,000,000 base units at block 67,745,137, log index 3. The faucet showed a two-hour limit on the attempted repeat. [Funding receipt](https://sepolia.basescan.org/tx/0x2ead4d3e9a99393fa230bc6f9435903bbb9c4fdcc3d8e604db336e0ea0eb2fd0)

The owner submitted the Reactive faucet top-up. The Base Sepolia receipt succeeded and the Lasna balance read back as **0.56050566 lREACT**. The designated origin sender is `0xe2A48FF9A15A6C107538A00049260af6F60Ec6f9`, which held zero test USDC and zero Base Sepolia ETH at this check. [Reactive faucet receipt](https://sepolia.basescan.org/tx/0xdd115b56fa05a6e0f9c8988ffa93f862eaf4b06983c54671d547a33b5dbd0c07)

The owner funded the sender with 10,001 USDC base units at block 67,748,457 (transfer log 7) and 0.0001 Base Sepolia ETH at block 67,748,539. Both receipts succeeded and both balances read back exactly. An unsigned simulation of returning the 10,001 base units to the owner succeeded at an estimated 45,632 gas. [Sender USDC funding](https://sepolia.basescan.org/tx/0xa516304cf028b5e8a2293632a881f625ddae2d2639b0fb6f91a988ee84986585) · [Sender ETH funding](https://sepolia.basescan.org/tx/0xba1df846806d6f4b94ff3fbe34f2168a04f7a810445b2ea0478d4662c11dd2c7)

The app's deployment-readiness logic passed against the public RPCs with the funded owner. The Lasna creation quote was 2,546,902 gas plus 0.06 lREACT of workflow funding. The Base Sepolia executor quote was 1,508,312 gas plus 0.0001 ETH of callback funding. The allowance is capped at 1,000 USDC base units.

## Deployment and approval readback

- Lasna factory creation registered workflow `0x63692Fe48Ecf85904f4264c23EBc10c769710aF0` at block 10,012,037, log 1. Before activation the child held 0.06 lREACT with zero debt. [Creation receipt](https://lasna.reactscan.net/tx/0x81524bf76b6a43215c208b9d77b2bcac73cfffe0c26bb51365f360af6f780be8)
- Base Sepolia executor `0xbbf68cf32f99acdbb44688cab6b02f0cab3eb0ee` was deployed with 0.0001 ETH at block 67,755,920. It is bound to the workflow, pinned vault and official callback proxy. The owner and config and policy hashes matched on both chains. [Executor deployment receipt](https://sepolia.basescan.org/tx/0x93011e36795f7a1d70d93dbcef5ce4712a5b58aea0d96ceb59902b7aad9bb871)
- The successful Base Sepolia receipt emits the owner's USDC `Approval` of exactly 1,000 base units for this executor at block 67,756,502, log index 2. `allowance(owner, executor)` independently returns 1,000. The relayer submitted the outer transaction to a wrapper, so the app's recovery check for a direct, owner-sent transaction rejected that hash. [Allowance receipt](https://sepolia.basescan.org/tx/0x6c2d65e3d5bb9a471e671f4dee4ddeddfdd2e9489f9450a044ca21055aba4b50)
- Read-only simulation of owner-sent `activate(executor)` succeeded on the verified child with zero native value and an estimate of 59,973 gas at 112 gwei. The owner can sign the same reviewed activation locally. Verify its receipt and subscription before sending the trigger transfer.
- The owner signed activation through Foundry. The Lasna receipt succeeded at block 10,013,137 with `Subscribe` at log 1 and `LifecycleChanged` at log 2. Public readbacks showed Active, the exact Base Sepolia executor, and zero prior callback requests. The native filter `0x28706374ab72eefeaa9a70aeb0c26f4a` is active for this child and matches Base Sepolia test USDC `Transfer` logs to the owner. [Activation receipt](https://lasna.reactscan.net/tx/0x52d28bd8864466cd6a725c6ebdd2031cd50d7f3e4869e30aec81b2a43f395012)

## Checks run

- `pnpm test` passed 199 Vitest and 85 Foundry tests. The default run skipped 13 opt-in fork cases.
- `WHEN_BASE_SEPOLIA_FORK_URL=https://sepolia.base.org forge test --root contracts --match-contract SavingsUsdcForkTest -vv` passed at Base Sepolia block 65,775,544. It exercised the test USDC allowance, the deployed vault deposit and the withdrawal on the fork.
- `node contracts/script/export-web-artifacts.mjs --check` passed.

## Live execution

| Leg | Receipt and event evidence |
| --- | --- |
| Base Sepolia origin (84532) | At block 67,763,316, USDC `Transfer` log 1 records 10,001 base units from the designated sender to the owner. The transaction was relayed from MetaMask. [Origin receipt](https://sepolia.basescan.org/tx/0x3c10c85653f0473074d285398d11fc4f23a1607e282c0e6fdb896e96efea45a6) |
| Lasna reaction (5318007) | At block 10,013,615, `CallbackRequested` log 2 names the origin transaction and log 1. The released execution ID formula reproduces `0x7caf29632a0295e996f0b3423c6749c4faa69aca14fbb819fc1b4bbd5ad89bd1`. [Reaction receipt](https://lasna.reactscan.net/tx/0xa5d20074aa67f47d8f2ff712256dd1242cf9d8cf6f31259fe6483a0d932453e2) |
| Base Sepolia deposit (84532) | At block 67,763,323, the official callback proxy delivered the request. The USDC transfers in logs 1 and 3 moved 1,000 base units from the owner through the executor into the vault. The `Deposited` log at index 4 credits that exact amount to the owner, and `ExecutionCompleted` at index 6 records one action with the matching execution ID. [Destination receipt](https://sepolia.basescan.org/tx/0x87ca9b6f512f8824b6a02ad63a0e1815b8be91b31e3f4bcc692636a00639db9b) |

All three receipts succeeded. The vault returned an owner credit of zero at block 67,763,322 and 1,000 base units at block 67,763,323. The executor marked the execution ID processed, and the 1,000-unit allowance was fully used. Lasna recorded one request.

```sh
cast receipt --rpc-url https://sepolia.base.org 0x3c10c85653f0473074d285398d11fc4f23a1607e282c0e6fdb896e96efea45a6
cast receipt --rpc-url https://lasna-rpc.rnk.dev 0xa5d20074aa67f47d8f2ff712256dd1242cf9d8cf6f31259fe6483a0d932453e2
cast receipt --rpc-url https://sepolia.base.org 0x87ca9b6f512f8824b6a02ad63a0e1815b8be91b31e3f4bcc692636a00639db9b
```

## Cleanup

The owner used the `when-testnet` signer to pause the Lasna child, call `setEnabled(false)` on Base Sepolia, and call `withdrawNative(uint256)` on each contract for its remaining fee balance. All four receipts succeeded.

| Operation | Block and receipt evidence |
| --- | --- |
| Pause on Lasna | Block 10,014,364. The system emitted `Unsubscribe` at log 1, and the workflow emitted `LifecycleChanged` to Paused at log 2. [Pause receipt](https://lasna.reactscan.net/tx/0x26dddc00154c71a5c7f9f3237f450ce854156de5d81df7db01ada396f6f40299) |
| Disable on Base Sepolia | Block 67,767,474. The executor emitted `PermissionChanged(false)` at log 0. [Disable receipt](https://sepolia.basescan.org/tx/0xe33d6295788fb7bfd185dde4ad0e772dab641d209c7b5bea9f5fc6e7ed86095b) |
| Return unused Lasna funds | Block 10,014,404. The workflow's `NativeWithdrawn` at log 1 records **0.0347046 lREACT** withdrawn to the owner. [Lasna withdrawal](https://lasna.reactscan.net/tx/0x6fe0d9909248e66e3bdaccd9f42a5ef13e8b4d6d6a145c47cbfea37031cd61ea) |
| Return unused Base Sepolia funds | Block 67,767,714. The executor's `NativeWithdrawn` at log 30 records **0.0000980641408 test ETH** withdrawn to the owner. [Base Sepolia withdrawal](https://sepolia.basescan.org/tx/0x28716f11a0f15e33e7cdb60013b752c0ae53279b7b26692763af7869356c9806) |

Final reads confirmed the workflow is Paused, the native Lasna filter is inactive, the executor is disabled, both contracts have zero native balance, and the USDC allowance is zero. The test still has exactly one callback request and one processed execution. The owner's **0.001 test USDC** remains credited in the vault.
