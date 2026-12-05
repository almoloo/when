# Large Transaction Monitor on Base Sepolia

**Status — Passed.** The exact-threshold transfer produced no alert. The above-threshold transfer produced one alert. The next above-threshold transfer was suppressed during cooldown. The workflow and executor were shut down and both fee balances were recovered.

## Test configuration

The draft was created from **Large Transaction Monitor** in the When gallery and passed the configuration check in Safari. It keeps the template’s six blocks and its on-chain “Large transfer” alert. It watches outgoing Base Sepolia test USDC from owner `0x4263F62504C5d70248f98dC2F6007839A2F6aaB3`, using Circle test USDC `0x036CbD53842c5426634e7929541eC2318f3dCF7e` with six decimals. The threshold is **0.001 USDC** (1,000 base units) and the cooldown is **900 seconds**. The executor targets Base Sepolia and has no token allowance or prefunding.

| Case | Transfer to `0xe2A48FF9A15A6C107538A00049260af6F60Ec6f9` | Expected result |
| --- | --- | --- |
| Threshold control | 1,000 base units | Lasna handles the matching transfer without requesting a callback. |
| Above threshold | 1,001 base units | One callback and one on-chain alert with detail 1,001. |
| Cooldown control | 1,002 base units | Lasna handles the matching transfer before the positive reaction's timestamp plus 900 seconds, with no second callback request. |

Wait for the threshold control's Lasna delivery before sending the positive transfer. Send the cooldown control immediately after confirming the positive Lasna request. Match all three origin hashes and log indexes to their native Lasna deliveries, and verify request counts and logs over the observed block range. Correlate the positive callback by execution ID and verify `Alert` and `ExecutionCompleted` on Base Sepolia. [Reactive transaction tracing](https://dev.reactive.network/reactscan#tracing-reactions)

## Preflight on 2026-12-05 UTC

- Source `e295ded`, Workflow V1. Local compilation produced config hash `0xe3cf36238ec3ee1d96c0178adff80dbce1d3ad3d83f1a8f5e4a507806768429e` and empty policy hash `0x569e75fc77c1a856f6daaf9e69d8a9566ca34aa47f9133711ce065a571af0cfd`.
- `pnpm exec vitest run src/features/templates/large-transaction-monitor.test.ts` passed both tests.
- Public RPC readbacks showed 19.999 test USDC and 0.461787520580453571 Base Sepolia ETH at the owner. The owner held 0.239107279999867743 lREACT on Lasna.
- The app's deployment review ran against public RPCs with a simulated Lasna owner balance. Factory creation on Lasna estimated 2,607,956 gas at 112 gwei, or 0.292091072 lREACT plus 0.06 lREACT of workflow funding. That exceeds the actual owner balance before activation or cleanup. The Base Sepolia executor estimated 1,389,436 gas at 0.000008336616 ETH plus 0.0001 ETH of callback funding.
- Proposed funding is one official Base Sepolia faucet request of 0.003 test ETH plus gas for the existing owner, expected to credit 0.3 lREACT. The unsigned estimate returned 25,926 gas. Refresh the actual balance and quote before signing the workflow deployment. [Reactive faucet documentation](https://dev.reactive.network/reactive-mainnet#get-testnet-react)
- The owner submitted the Base Sepolia faucet request. The receipt succeeded at block 67,770,498, and the Lasna wallet read back 0.539107279999867743 lREACT, an exact increase of 0.3 lREACT. [Faucet receipt](https://sepolia.basescan.org/tx/0x2dca7137df22433a9b75bcbbb79cf66add40416917da00285a40dff4428ff0ba)

## Deployment

The Safari wallet submission did not return a hash. After public RPC confirmed nonce 30 was unused, the owner signed the exact saved factory call with the local `when-testnet` signer. Lasna block 10,015,563 contains the successful receipt and `WorkflowCreated` at log 1. The created child is `0xaa02112803ccff554018caa5d0eae1ab6b75a1fb`, exactly as predicted by preflight, with 0.06 lREACT in creation funding. [Lasna creation receipt](https://lasna.reactscan.net/tx/0x23310bf5bb11a1963d6cead84eabab87c3f02a874fb4bf31b8b696a5ac63f617)

The owner deployed Base Sepolia executor `0x3dd4c104462d9ff872ff99db55d874fa4a8581bf` at block 67,774,607 with 0.0001 test ETH. Public readbacks confirmed the owner, bound Lasna workflow, official proxy, expected configuration hashes, and enabled state. The Lasna child was Pending. The owner-sent `activate(executor)` simulation succeeded at an estimated 59,973 gas with zero native value. [Executor deployment receipt](https://sepolia.basescan.org/tx/0x4bb6bdaf1705dfe8d458eca186ddda70f8c2e94be61020cb33a634ab39f35643)

The owner activated the monitor through Foundry. The Lasna receipt succeeded at block 10,015,886 with `Subscribe` at log 1 and `LifecycleChanged` to Active at log 2. Public readbacks matched the Base Sepolia executor and reported zero callback requests. The native filter `0xea2f3f51e412c9ea333fc4de496d1ef4` is active for Circle test USDC `Transfer` events with the exact indexed owner as sender. [Activation receipt](https://lasna.reactscan.net/tx/0xf2e4d34ab915dc05b16e8ef374e4b589a3b3f1e5a895650146be1a94ebd22df5)

## Live execution

The threshold control sent exactly 1,000 USDC base units at Base Sepolia block 67,776,070, log 12. The public Lasna transaction at block 10,015,964 includes the same origin hash, log index and monitor address in its native delivery calldata. The Lasna receipt succeeded without logs. The request count and debt both read zero after the delivery. [Threshold transfer](https://sepolia.basescan.org/tx/0x164df91207b47f1d26eac83759f0e4295b8638db7d970361475a0a1bddd364aa) · [Threshold delivery](https://lasna.reactscan.net/tx/0x5a48c865795a022cfa5c8c2431eb116ea990f0cea9434eaf453a83c9812b1d26)

The positive transfer sent 1,001 USDC base units at Base Sepolia block 67,777,268, log 1. Its Lasna reaction at block 10,016,186 emitted `CallbackRequested` at log 2, matching the origin hash and log index. The official Base Sepolia proxy delivered the callback at block 67,777,275. The executor emitted alert code 1, “Large transfer”, amount 1,001 at log 0, and a one-action `ExecutionCompleted` at log 1. The request and completion share execution ID `0xb355b1eed05d607406c000266d311d667af6ecc4b30e5e8511aef28868908532`. The Lasna reaction timestamp was 1,796,477,322, so the 900-second cooldown ends at 1,796,478,222. [Positive transfer](https://sepolia.basescan.org/tx/0xa241bb638ab3d658ee770cfb145628f79e08f9b6ae62be619faeee970e144832) · [Lasna request](https://lasna.reactscan.net/tx/0x8e30f21889c89bb7c04a319613326cfbfd45d775e934f376d88933e083a634b5) · [Completed alert](https://sepolia.basescan.org/tx/0x248f0707f430111b8763494599e3c168cfdd9fd29e2cd57345b42829f893e7aa)

The cooldown control sent 1,002 USDC base units at Base Sepolia block 67,777,732, log 3. Native Lasna delivery at block 10,016,272 matched that origin hash and log index and the exact monitor address. Delivery succeeded at timestamp 1,796,477,415, 93 seconds after the positive request and 807 seconds before the cutoff. The receipt contains two system-contract logs and no `CallbackRequested`. A Lasna scan from activation block 10,015,886 through 10,016,305 located only the positive request, and the monitor's request counter remained 1. [Cooldown transfer](https://sepolia.basescan.org/tx/0x2def7729a312730365e05b3de33a7ee222faedd6210562246ab7058a7b039785) · [Cooldown delivery](https://lasna.reactscan.net/tx/0x2ea1a4bd3d835de244a31f9494200db24eb5a4ac033be460b2250e00bb2ae34c)

Read any receipt independently with `cast receipt --rpc-url <public-rpc> <transaction-hash>`. The Base Sepolia RPC is `https://sepolia.base.org` and the Lasna RPC is `https://lasna-rpc.rnk.dev`.

## Cleanup

The owner used the `when-testnet` signer to pause the Lasna workflow, disable the Base Sepolia executor, and withdraw each remaining native fee balance. All four receipts succeeded.

| Operation | Block and receipt evidence |
| --- | --- |
| Pause on Lasna | Block 10,016,394, `Unsubscribe` at log 1 and `LifecycleChanged` to Paused at log 2. [Pause receipt](https://lasna.reactscan.net/tx/0x2a3fa72c98b473fe16b8c93a0a3bf73c70544d606b39e124ce0bc7169599a155) |
| Disable on Base Sepolia | Block 67,778,496, `PermissionChanged(false)` at log 0. [Disable receipt](https://sepolia.basescan.org/tx/0xc8e682b2cc591d3c10131373ad69709c88741e4d70cdb1df2d5bc39b53dfe83f) |
| Return unused Lasna funds | Block 10,016,431, `NativeWithdrawn` at log 1 for **0.013417 lREACT**. [Lasna withdrawal](https://lasna.reactscan.net/tx/0x1b21b71abc495992c6ddf81e5beaff15e5a93cb0be6fd1fa4a555ecde97f862f) |
| Return unused Base Sepolia funds | Block 67,778,748, `NativeWithdrawn` at log 9 for **0.0000991982716 test ETH**. [Base Sepolia withdrawal](https://sepolia.basescan.org/tx/0xf31ba5c858e641b7a18ca574a3b4d028a89e605439b455a946aeca4f06205696) |

Final public reads confirmed Paused, no active native filter for the child, a disabled executor, and zero native balance on both contracts. The workflow still recorded one callback request, and the executor still marked its matching execution ID processed. This alert recipe had no token allowance to clear.
