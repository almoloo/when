# Cross-chain Payment on-chain test

The December 5–6, 2026 UTC run passed. A transfer at the exact Base Sepolia threshold triggered a fixed payout from prefunded Unichain Sepolia USDC. Cleanup paused the workflow, disabled the executor and refunded the unused fee reserves.

## Configuration

The draft was created through **Use Template** in When, cloned from `cross-chain-payment` at source commit `6c86820` using the pinned Workflow V1 release. The Safari preview reported **Workflow configuration validated**. The five template blocks watch incoming USDC, read the event amount, compare it with **At least**, and conditionally execute a fixed transfer.

| Item | Value |
| --- | --- |
| Owner and watched Base recipient | `0x4263F62504C5d70248f98dC2F6007839A2F6aaB3` |
| Base sender and Unichain payout recipient | `0xe2A48FF9A15A6C107538A00049260af6F60Ec6f9` |
| Origin asset on Base Sepolia (84532) | Test USDC `0x036CbD53842c5426634e7929541eC2318f3dCF7e`, 6 decimals |
| Destination asset on Unichain Sepolia (1301) | Test USDC `0x31d0220469e10c4E71834a79b1f276d740d3768F`, 6 decimals |
| Threshold | 1,000 Base USDC base units (0.001 USDC) |
| Prefund, fixed payout, per-run cap and total cap | 2,000 Unichain USDC base units each (0.002 USDC) |
| Factory on Reactive Lasna (5318007) | `0x0a017abe4CCA584A2474B73916DF5EEB67A67cf0` |
| Lasna workflow | `0x38898E5d937210F512939a06658245A39Cc712F7` |
| Unichain executor | `0x42BaA5c1fCa2BC3AcDD0211241A82bdA730e4E80` |
| Official Unichain callback proxy | `0x775c9B990ADe401060B78D0e98684eEf8d2466C1` |
| Config hash | `0xab3b84d9dccd94679e5964f16808aec5f0e59ec5c72e3ff003603063c4a2cb98` |
| Policy hash | `0xccad176618d5c46cf9227781a03781a84a805a600a3fdece566fd36e32271d2a` |

## How it ran

1. The owner sent 0.003 Base Sepolia ETH to the Reactive faucet with `request(address)`. Lasna credited the owner 0.3 lREACT. The Circle faucet sent 20 Unichain Sepolia test USDC to the owner.
2. In When the owner ran the deployment readiness check and signed **Create pending workflow** on Lasna with 0.06 lREACT in reaction reserves. The owner signed **Deploy dedicated executor** on Unichain Sepolia with 0.0001 ETH in callback reserves. Public reads matched the executor's owner, workflow, proxy, config hash and policy hash.
3. The owner signed **Prefund destination tokens** for exactly 2,000 Unichain USDC base units. At block 69,662,812 the executor held 2,000 base units and the owner-to-executor allowance was zero. The owner activated the workflow on Lasna. Public reads confirmed Active, one active native filter (`0x28706374ab72eefeaa9a70aeb0c26f4a`) and zero requests.
4. The second wallet approved sending exactly 1,000 Base USDC base units to the watched owner. The signed wallet operation was relayed. The token contract's `Transfer` log identifies the actual token sender, recipient and amount.

Safari stayed on **Awaiting wallet…** after MetaMask confirmed creation, executor deployment and activation. For each, the existing draft was reopened and the already-mined hash reconciled through its receipt check. Each operation was executed once.

## Result

The Base USDC `Transfer` at log 3 matched the threshold. The Lasna system delivered it to the workflow, which emitted one `CallbackRequested` at log 2 for that origin hash and log index. The official Unichain proxy delivered the callback. Unichain USDC emitted a 2,000-base-unit `Transfer` from the executor to the recipient at log 0, and the executor emitted a one-action `ExecutionCompleted` at log 1. The Lasna request and Unichain completion share execution ID `0x3f22ebbe4aeaf62e0ca01c480fc2e8a772e57fd0888d428c2f53f07f6814fd0d`, independently derived with `keccak256(abi.encode(5318007, workflow, 84532, originTxHash, 3))`.

| Unichain USDC balance | Block 69,663,209 | Block 69,663,210 | Change |
| --- | ---: | ---: | ---: |
| Executor | 2,000 | 0 | −2,000 |
| Recipient | 0 | 2,000 | +2,000 |

The workflow reported one callback request. The executor marked the execution ID processed and reported zero remaining policy budget.

## Cleanup

The owner used the local Foundry signer to call `pause()` on Lasna and `setEnabled(false)` on Unichain Sepolia, then called `withdrawNative(uint256)` on each contract. The withdrawal logs recorded refunds of **0.0335402 lREACT** and **0.00009969615415 Unichain Sepolia ETH** to the owner. Public readbacks after withdrawal confirmed Paused, no active native filter, a disabled executor and zero native balance on both contracts. The executor held zero USDC, the owner-to-executor allowance was zero, and the recipient retained all 2,000 payout base units. The request count remained one and the execution ID remained processed.

## Transaction inventory

All listed receipts returned success.

| Operation | Chain | Block | Relevant log index | Transaction hash |
| --- | --- | ---: | ---: | --- |
| Reactive faucet request | Base Sepolia | 67,950,109 | 9 | [`0xba6b9b73dd2d86387a9855ab8538fe9964cf678628c793f288b784e2ded2c458`](https://sepolia.basescan.org/tx/0xba6b9b73dd2d86387a9855ab8538fe9964cf678628c793f288b784e2ded2c458) |
| Faucet lREACT credit | Reactive Lasna | 10,048,056 | 5 | [`0x776ea7fa615b59f4f75893260e36549b7b251e327260bc274a01ae04c425e1f6`](https://lasna.reactscan.net/tx/0x776ea7fa615b59f4f75893260e36549b7b251e327260bc274a01ae04c425e1f6) |
| Circle faucet USDC credit | Unichain Sepolia | 69,659,795 | 0 | [`0x57764c49a82267fa558e1b67761abd167ae7e7df68565ec23b6e84c8a2f8c6f0`](https://sepolia.uniscan.xyz/tx/0x57764c49a82267fa558e1b67761abd167ae7e7df68565ec23b6e84c8a2f8c6f0) |
| Create pending workflow | Reactive Lasna | 10,050,556 | 1 | [`0x180683374147f2bc5d97be653ad4241cb6a1ca15dcca2815e251954c38c20642`](https://lasna.reactscan.net/tx/0x180683374147f2bc5d97be653ad4241cb6a1ca15dcca2815e251954c38c20642) |
| Deploy executor with fee reserves | Unichain Sepolia | 69,662,579 | | [`0x63cf9090206c94e56a0552573121bd440781397ad5a3a6350146cbcb0021348b`](https://sepolia.uniscan.xyz/tx/0x63cf9090206c94e56a0552573121bd440781397ad5a3a6350146cbcb0021348b) |
| Prefund 2,000 base units | Unichain Sepolia | 69,662,783 | 0 | [`0x6500099c436f3cdb40a9b6127f894aea6fdeef5315bc4290bfbbcd14a1cf0160`](https://sepolia.uniscan.xyz/tx/0x6500099c436f3cdb40a9b6127f894aea6fdeef5315bc4290bfbbcd14a1cf0160) |
| Activate and subscribe | Reactive Lasna | 10,051,296 | 1, 2 | [`0x33e0c78063950c4ef814a1e7b5d12009b7e14b9c4c124bbdcfab2754a9aab536`](https://lasna.reactscan.net/tx/0x33e0c78063950c4ef814a1e7b5d12009b7e14b9c4c124bbdcfab2754a9aab536) |
| Threshold transfer | Base Sepolia | 67,968,839 | 3 | [`0x29ae00f8f8cdf8bfb6b6e03dbc15294c46451480f36c88eb5d054180dc278161`](https://sepolia.basescan.org/tx/0x29ae00f8f8cdf8bfb6b6e03dbc15294c46451480f36c88eb5d054180dc278161) |
| Delivery and callback request | Reactive Lasna | 10,051,496 | 1, 2 | [`0x26762b21cd4182970ab5d4c08b9121bbd57fc6ccd7137aee86eade7379c1e8f9`](https://lasna.reactscan.net/tx/0x26762b21cd4182970ab5d4c08b9121bbd57fc6ccd7137aee86eade7379c1e8f9) |
| Proxy callback and payout | Unichain Sepolia | 69,663,210 | 0, 1 | [`0x5ca96d27f4f705b98b1757c06955bdfed423a1ea1ccfd018a7993e98f6d5b979`](https://sepolia.uniscan.xyz/tx/0x5ca96d27f4f705b98b1757c06955bdfed423a1ea1ccfd018a7993e98f6d5b979) |
| Pause and unsubscribe | Reactive Lasna | 10,055,796 | 1, 2 | [`0x804ace1e5ef545112b11fb14174fa1f332a8ceb5c5106427b7147adcb37d0fa0`](https://lasna.reactscan.net/tx/0x804ace1e5ef545112b11fb14174fa1f332a8ceb5c5106427b7147adcb37d0fa0) |
| Disable executor | Unichain Sepolia | 69,667,889 | 0 | [`0x54a4c65e93f8a27c64f29d6bbd9710d9f38269dee5a078a78fef0609ec9826e1`](https://sepolia.uniscan.xyz/tx/0x54a4c65e93f8a27c64f29d6bbd9710d9f38269dee5a078a78fef0609ec9826e1) |
| Refund reaction reserves | Reactive Lasna | 10,055,822 | 1 | [`0x1a959ea32659b39a811d07eb93f5b3331fed238d397e86381eb24878b21384a0`](https://lasna.reactscan.net/tx/0x1a959ea32659b39a811d07eb93f5b3331fed238d397e86381eb24878b21384a0) |
| Refund callback reserves | Unichain Sepolia | 69,667,917 | 3 | [`0x96a51c1686cfc3524ebd3be01fb462c138f1c27bca1ddeb462e3148164c88505`](https://sepolia.uniscan.xyz/tx/0x96a51c1686cfc3524ebd3be01fb462c138f1c27bca1ddeb462e3148164c88505) |

### Verify the receipts with Foundry

```bash
cast receipt --rpc-url https://sepolia.base.org \
  0x29ae00f8f8cdf8bfb6b6e03dbc15294c46451480f36c88eb5d054180dc278161
cast receipt --rpc-url https://lasna-rpc.rnk.dev \
  0x26762b21cd4182970ab5d4c08b9121bbd57fc6ccd7137aee86eade7379c1e8f9
cast receipt --rpc-url https://sepolia.unichain.org \
  0x5ca96d27f4f705b98b1757c06955bdfed423a1ea1ccfd018a7993e98f6d5b979
```
