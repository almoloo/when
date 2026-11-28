# Technical Decisions — When

Maintain this as the durable record of decisions, not a second roadmap. Statuses: **approved** (owner decision), **proposed** (implementation recommendation), **verified** (supported by dated evidence), **blocked** (requires resolution). An approved architecture is not proof of protocol compatibility. Never mark a network capability verified without recording the source or test result. Owner approval is required for architecture/scope changes; security invariants cannot be relaxed to meet the deadline.

## Approved product and architecture

| ID | Decision | Rationale |
|---|---|---|
| D01 | When; wordmark `when.`; tagline “When this happens, do that.” | Approachable, event-driven identity. Violet accent and package namespace are suggestions, not hard requirements. |
| D02 | Single Next.js App Router project, pnpm, Solidity/Foundry in `contracts/`; no monorepo | One web deployment, fewer moving parts. |
| D03 | Stateless Next.js API routes to protect private credentials; initially `/api/rpc/[chainId]` | Provider URLs stay server-side; server runtime required. |
| D04 | No conventional auth, database, worker, queue or required indexer | Wallet ownership and on-chain execution; guest editor. |
| D05 | Wallet signs on-chain writes; server never signs for users | Explicit authorization and no private-key custody. |
| D06 | IndexedDB local drafts; on-chain deployed configs/ownership; chain logs for run history | Deployed flows discoverable from another device; drafts stay local. |
| D07 | 15 committed blocks, stretch only after core is stable | Fixed hackathon scope. See project overview. |
| D08 | Five page types; three nav links: Home, App, My Flows | Minimal navigation; deployed flow details separate. |
| D09 | Full read-only template preview modal sheet before creating draft | See complete block sequence; only Use Template creates a draft. No setup wizard for MVP. |
| D10 | Testnet-only; genuine Reactive reactions and destination callbacks | Hackathon execution gate; no fake execution. |
| D11 | Six-day sprint Nov 29–Dec 4, Dec 5 buffer | Early proof, parallel work only after shared interfaces freeze. |

## Proposed implementation — do not mistake for verified protocol support

| ID | Proposal | Gate / fallback |
|---|---|---|
| P01 | WorkflowFactory on Omni, one Workflow per automation | Confirm child subscriptions, funding, actual owner and discovery. If unsupported, propose direct deploy + registry. |
| P02 | Shared ActionExecutor per destination | Superseded by owner-approved P09 after the destination fee model was verified. |
| P03 | Immutable versioned ABI config, clone-and-redeploy editing | Confirm semantics and config readback; document pause/revoke of old flow. |
| P04 | One trigger, bounded instructions and nesting; one external destination per run, atomic destination batch when feasible | Finalize concrete bounds and failure policy after gas/ABI tests; do not imply cross-chain atomicity. |
| P05 | Typed custom event fields, fixed event schema subset | Specify allowed ABI types and topic/data decoding; no unrestricted interpreter. |
| P06 | Simple authorized savings vault; token spending limits and explicit revocation | Test withdrawal ownership, balances, caps and replay; no real-value funds. |
| P07 | Timestamp-based scheduling and cooldown; terminal Pause Automation | Verify tick mechanism and cadence; define update on request vs completion, pending callback behavior, one-shot destination guards. |
| P08 | Private RPC proxy with fixed upstreams, Zod, bounded method/params, provider/platform limits | Validate real RPC needs, quotas and errors; local rate limit alone is not distributed. No arbitrary URL/headers or server signer. |

## P0 protocol verification — November 29, 2026 (Tehran)

### Track and networks

- **Organizer confirmed.** Set It and Forget It is for personal automations on any Reactive-supported chain. The Reactive leg may run on Lasna or mainnet. When remains testnet-only per D10. Execution is the judging gate before integration, usefulness and craft. The submission requires a public open-source repository, deployed addresses, full-loop transaction hashes and a demo under three minutes. Build during the event. [Organizer brief](https://blog.reactive.network/reactive-omni-buildathon-thirty-days-to-find-out-what-one-second-buys/)
- **Portal check pending.** The [DoraHacks event page](https://dorahacks.io/hackathon/reactive-omni-buildathon/detail) returned HTTP 405 and a human-verification challenge. The supplied overview shows December 5 at 23:30. A [secondary listing](https://vvotzs.github.io/en/d/reactive-omni-buildathon/) reports 20:00 UTC, which converts to 23:30 Tehran on December 5. Plan against that time provisionally and confirm the portal deadline before submission.
- **Documented routes.** Reactive lists Lasna, Base Sepolia, Unichain Sepolia and Ethereum Sepolia (11155111) as origin and destination testnets. P0 targets Base Sepolia as both origin and destination first, then Base Sepolia to Unichain Sepolia as the cross-chain case. [Reactive chain table](https://dev.reactive.network/origins-and-destinations)

| Testnet | ID | Public RPC | Explorer | System contract or callback proxy |
|---|---:|---|---|---|
| Reactive Lasna | 5318007 | `https://lasna-rpc.rnk.dev` | [Reactscan](https://lasna.reactscan.net/) | `0x8888888888888888888888888888888888888888` |
| Base Sepolia | 84532 | `https://sepolia.base.org` | [Basescan](https://sepolia.basescan.org/) | `0x476F44b11F5C942c58f4c8E3d0300E5710743585` |
| Unichain Sepolia | 1301 | `https://sepolia.unichain.org` | [Uniscan](https://sepolia.uniscan.xyz/) | `0x775c9B990ADe401060B78D0e98684eEf8d2466C1` |

**Read-only observations.** `eth_chainId` matched each ID and `eth_getCode` returned code at each service address. Bounded 120-block `eth_getLogs` requests succeeded on all three endpoints. `Multicall3.getChainId()` at `0xcA11bde05977b3631167028862bE2a173976CA11` returned the expected IDs on Base Sepolia and Unichain Sepolia. Lasna returned empty bytecode and call data at that address. Plan individual reads on Lasna until an approved Multicall deployment is confirmed. Provider maximum log range, batch quotas and connector network switching remain to be tested. [Lasna configuration](https://dev.reactive.network/reactive-mainnet) · [Base configuration](https://docs.base.org/base-chain/api-reference/ethereum-json-rpc-api/eth_chainId)

### Subscriptions, factory and destination identity

- **Documented and source-checked.** Omni uses one EVM environment and `react(LogRecord)` from the Omni system contract. `subscribe`/`unsubscribe` take chain, emitting contract and four topics. Filters use equality. Chain `0`, address zero and the `REACTIVE_IGNORE` constant are wildcards for their respective positions. Use the same filter tuple for unsubscribe. The system emits `Subscribe` with `msg.sender` as the subscriber. The node maintains active filters, and `rnk_getFilters`/Reactscan can inspect them. `LogRecord` carries source chain, log fields and transaction/log identity, with no origin timestamp field. [Reactive contracts](https://dev.reactive.network/reactive-contracts) · [Omni ABI v0.1.0](https://github.com/Reactive-Network/reactive-lib-omni/tree/3ade0dcf1d27e67e5783ef807e73a1b9e0c0cce8/src/interfaces) · [Omni system source](https://github.com/Reactive-Network/system-smart-contracts/blob/main/src/omni/SystemContract.sol) · [Reactive RPC](https://dev.reactive.network/rnk-rpc-methods)
- **P01 has fork evidence.** The Foundry test forked Lasna at block `9485975`. The real system bytecode emitted `Subscribe` for the factory-created child, accepted `depositTo(child)` and returned the credited reserve. The child stored the caller as owner and appeared in the factory's owner registry. Calling the actual system `trigger` from its node-injection identity in simulation invoked the child, emitted a system `CallbackRequest` carrying the child's address, and deducted the execution fee from its reserve. The live traces below subsequently verified native filter ingestion, autonomous delivery, fee debit and destination outcomes.
- **P02 protocol identity.** `requestCallbackV_1_0((uint256,address,uint64,bytes))` takes the destination chain, recipient, gas limit and calldata. Reserve the first ABI argument as `address(0)`. Omni documents that the relay replaces that argument with the requesting contract address. Require the official destination proxy as `msg.sender` and scope authorization, spending and replay by the injected address. The test rejects direct calls, unregistered sibling identities and duplicates, and proves sibling state isolation locally. Treat legacy RVM identities separately. [Callback authorization](https://dev.reactive.network/callback-contracts) · [Omni proxy source](https://github.com/Reactive-Network/system-smart-contracts/blob/main/src/omni/CallbackProxy.sol)
- **Shared-fee risk.** The public system API can issue requests from any contract, and the destination proxy can charge the recipient even when its authorization check reverts. This creates a shared fee-balance availability risk independent of token permissions. Resolve billing isolation, exposure and monitoring before approving the production executor architecture. [Callback billing](https://dev.reactive.network/callback-contracts#paying-for-callbacks) · [Omni proxy source](https://github.com/Reactive-Network/system-smart-contracts/blob/main/src/omni/CallbackProxy.sol)
- **Completion and retry.** Correlate source log identity with the reaction request and the actual destination execution ID and result. Reactscan reports relay submission retries and later attestation. Verify recipient state or outcome logs because a confirmed proxy transaction can contain a failed inner call. A queued request can still arrive after origin-side unsubscribe, which makes destination-side revocation and replay protection necessary. [Reactscan callback lifecycle](https://dev.reactive.network/reactscan#callback-lifecycle)

### Scheduling and funding

- **Observed Lasna scheduling.** The legacy address `0x0000000000000000000000000000000000fffFfF` emits the ticks. Subscribe through the Omni system on Lasna. The range `9485856`–`9485975` contained 120 `Cron1` logs and 12 `Cron10` logs over 132 seconds between its endpoints. `Cron10` topic 0 is `0x04463f7c1651e6b9774d7f85c85bb94654e3c46ca79b0c16fb16d4183307b687`. The live logs have two topics, with the tick block number in topic 1 and `data` equal to `0x`. The docs describe an unindexed number. A public native Lasna reaction from another project's subscription references the exact sampled tick. Its `trigger` calldata contains `opCode=2`, `topic1=9485970` and empty `data`, confirming the shape P0 consumes. [Sample Cron10 transaction](https://lasna.reactscan.net/tx/0x352415cb73737d145ee8e41078478c43c521df168f368a094df4a38f8241e4e5) · [Native scheduled reaction](https://lasna.reactscan.net/tx/0x990905a08d272aeddf18a6f758b8657aab1ef73948c57630743f18a084cb857f) · [Reactive Cron docs](https://dev.reactive.network/reactive-contracts#subscribing-to-cron-events)
- **Time semantics.** `Cron1` is the shortest documented cadence at one block. Use the Lasna reaction's `block.timestamp` for the spike's elapsed-time gate. The sampled block rate and chosen tick interval govern check frequency. The tick count itself is unsuitable as a seconds clock. Each delivered tick costs fees, including ticks before the time gate. P0 uses `Cron10` and unsubscribes on its first due request. The live scheduled proof below confirms delivery. The precise cooldown update policy remains open.
- **Funding and gas.** A reactive child pays in lREACT. The destination recipient pays separately in destination ETH. Use provider `depositTo(target)` for reserves or fund the probe's payable constructor and fee payment hook. Debt suspends delivery and failed execution can still incur fees. The official Lasna faucet converts supported Sepolia ETH at 100 lREACT per ETH. Base faucet `0x2afaFD298b23b62760711756088F75B7409f5967` and Ethereum Sepolia faucet `0x9b9BB25f1A81078C544C829c5EB7822d747Cf434` are transfers requiring separate approval. [Lasna faucet](https://dev.reactive.network/reactive-mainnet#get-testnet-react) · [Economy](https://dev.reactive.network/economy)
- **Gas parameters.** Docs cap a reaction at 900,000 gas and specify a 100,000 callback minimum. Read-only service calls returned surcharge/payment cap/coefficient of `100000/50000/1000` on Lasna and `80000/50000/1100` on both destination proxies. The probe requests 300,000 callback gas to allow for overhead. Local measurements cover application code only. The live evidence below records measured gas, fee deductions and block-timestamp latency. [Gas rules](https://dev.reactive.network/economy#gas-limits)

### When live proof on Base Sepolia and Lasna

Two Base Sepolia `Signal(42)` logs triggered native Lasna reactions, then successful callbacks through the official Base Sepolia proxy. Both destination `Outcome` logs contain the matching `Requested` execution ID and authenticated child address. Both `processed(child, executionId)` calls returned true. This verifies factory subscription, funding, autonomous delivery and per-child identity on this path.

| Run | Base Sepolia origin | Lasna reaction | Base Sepolia callback | Origin → destination block time |
|---|---|---|---|---|
| 1 | [Signal](https://sepolia.basescan.org/tx/0x361c55b854a331418dad8afe2f7a29135acb85214253f0f180a5a00f8fb909f7) | [Request](https://lasna.reactscan.net/tx/0xefe14be84c70564887850319a5623e18f6cae9d71101b67f4ab7c1bad6488687) | [Outcome](https://sepolia.basescan.org/tx/0xb930295370a5aef38c6084c36cfcfa92d3a781e9a4fba782553638916c2973be) | 1 second |
| 2 | [Signal](https://sepolia.basescan.org/tx/0x8529a50a9e2fec233f953c32c689e9edf422313dc2e5d7fb95e2ed0d35b23c4a) | [Request](https://lasna.reactscan.net/tx/0xafa92c9b551f4a849e9a2f03780f9b35df31064e6175985e5a24c7951848041c) | [Outcome](https://sepolia.basescan.org/tx/0x543b507acbfe3c1b836f0433d24bab3798787d871bd2e82473cc8c7f852d43d0) | 2 seconds |

Origin receipts used 22,591 gas each. Lasna reactions used 86,553 and 86,541 gas. Callback proxy transactions used 96,320 gas each. Across both runs the child balance fell by 0.0254754 lREACT and the destination balance by 0.0000014561844 Base Sepolia ETH. Public Base Sepolia RPC rejected log windows above 200 with HTTP 413 and JSON-RPC `-32614`. See the separate Unichain route evidence below. Production fee design remains open.

### When live scheduled callback

Factory child `0x45fE4f8a87eF41D6d53a94fe77Bb017E3Af9BB8E` was funded with 0.06 lREACT and authorized on Base. Lasna `Cron10` at height 9489350 triggered exactly one request. The reaction emitted `Unsubscribe` and `CallbackRequest` in the same receipt, and `active()` returned false. The official Base proxy delivered the callback, the recipient recorded the matching execution ID `0x585ed58d08c3c519c0b9ebd7caa2f816d217c01e7628bf483ccfb8a80cb56ce8`, and `processed` returned true. The reaction used 92,224 gas, the proxy receipt used 96,344 gas and the child paid 0.0136395 lREACT. Its configured threshold was 1795905028. The creation block arrived at 1795905073 after local signing, and the reaction ran at 1795905081. This proves automatic delivery on the first eligible tick. Pre-threshold suppression was exercised locally and remains unobserved in this live run. [Allowlist](https://sepolia.basescan.org/tx/0xf7519ff03770a2245f2d158a0fd2720833b4b21a6028fad8571e9c9832d992ed) · [Creation](https://lasna.reactscan.net/tx/0xc3341c9c12cde79c07aec756b8725470446d33c01fc1074856cf50229913cbcf) · [Cron event](https://lasna.reactscan.net/tx/0xe660cc5a615cadedbc1ac9cfa57bcd7d1f02cbdff6ff0548c0132e62639981a6) · [Reaction](https://lasna.reactscan.net/tx/0x179378df022380b4cc36f62335efda2612f00f4bf29232f7bf8deb06e18ee499) · [Base outcome](https://sepolia.basescan.org/tx/0xfd8a07f1aea481d245ad064292cac132efe2b179bf542886b9fc71a4cec39114)

### When live cross-chain callback

Base Sepolia `Signal(43)` at block 64920603 triggered Lasna factory child `0xaf6d3dc7Fd3995567776B69fba4Bb5B2a0382624`. The system request identified chain 1301 and the child as requester. The official Unichain Sepolia proxy delivered the callback to `0xE1a964D435EE7aD901759b18aA11bA727Bcfde10` on chain 1301. Destination `Outcome` and `processed(child, executionId) = true` confirmed the matching execution ID `0x894af5afd7b35c7daaa2a6f7928fcf8493444f0785f0c4e610ab9cce972de6b5` and injected child address. Block timestamps were 1795905989 on Base, 1795905989 on Lasna, and 1795905992 on Unichain. Receipt gas used was 22,591, 86,541 and 96,308 in that order. The child paid 0.0127377 lREACT and the destination paid 0.00000018202305 Unichain Sepolia ETH. [Base signal](https://sepolia.basescan.org/tx/0x9a4b173bf9cc355e6af048829c00f49423072b2e6b92e46f3cb3d2809b636ef6) · [Lasna reaction](https://lasna.reactscan.net/tx/0x97110a5101d8bb2718e53d0913e6b6fcf8bb8129f32244d55555de0d030e9562) · [Unichain outcome](https://sepolia.uniscan.xyz/tx/0x79b05a209293df6b48b9e16b5e7b5a204021a3358f71d1bed7aec6fabc2e6d37)

## P09 — Destination fee isolation for the testnet MVP

**Approved by the owner on November 29, 2026. Supersedes P02.** Deploy a dedicated destination executor per workflow, using the same implementation. Bind its official proxy and authenticated source child, enforce the workflow's spending policy, and fund that executor's native fee balance. This confines recipient-billed fee depletion to that workflow. The workflow can still be interrupted if its own fee balance runs out. Keep action funds and fee funding separate. Preserve the verified Lasna factory design. F2 records the dedicated destination address and fee state in activation and discovery.

## F2 — Workflow wire format V1

`schema.ts` validates executable configs. A draft has a separately versioned `{draftVersion: 1, content: JSON}` envelope and may be incomplete. An executable has one trigger, at most 24 total blocks, up to three nested conditions, up to four destination actions per selected path and up to four spending policies. IDs are nonzero uint16, stable on reorder, globally unique within a workflow and present in the wire. The ABI cap is 16,384 bytes. C1 must enforce bounds independently and verify worst-case execution gas before allowing deployments. Public names in the spike are separate from executable metadata.

### Config and operands

Canonical bytes are `abi.encode(WorkflowV1.Config)`, one dynamic tuple of version, destination chain ID, instructions and policies. Destination ID zero means no external actions. The first instruction is the trigger, and the rest are ordered pre-order steps. Each instruction is `(uint16 id,uint8 opcode,bytes32[] args)`. Numeric values and addresses in args are right-aligned ABI words. A decoder rejects unknown versions, unused words, noncanonical ABI and unrecognized flags.

Each operand uses six words. Outputs are `[1, blockId, port, 0, 0, 0]`. Literals are `[0, type, value, assetChain, assetToken, assetDecimals]`, with the asset words zero for scalar types. Type codes are `1 uint256, 2 address, 3 bool, 4 bytes32, 5 timestamp seconds, 6 basis points, 7 token amount`. Token unit identity includes chain, address and decimals. A quoted cross-chain payout uses a destination-denominated amount and a fixed policy target. An origin amount cannot become a destination amount through implicit conversion.

| Opcode | Block | Argument words, in order |
|---:|---|---|
| 1 | Token Received | origin chain, token, decimals, recipient |
| 2 | Token Sent | origin chain, token, decimals, sender |
| 3 | Token Approval | origin chain, token, decimals, owner, spender or zero |
| 4 | Scheduled Trigger | start timestamp, positive interval seconds (minimum 10), Cron stride 10/100/1000 |
| 5 | Contract Event | origin chain, emitter, topic0, three-bit filter mask, three filter words, up to eight field descriptor words |
| 6 | If / Otherwise | boolean operand, then span, else span |
| 7 | Compare Values | operator (EQ, NE, GT, GTE, LT, LTE from 0), left operand, right operand |
| 8 | Cooldown | positive seconds |
| 9 | Get Event Data | trigger port |
| 10 | Calculate | operator (add, subtract, multiply, divide, basis-point scale from 0), left operand, right operand |
| 11 | Set Variable | bytes32 label, operand |
| 12 | Transfer Token | policy index, amount operand |
| 13 | Deposit to Vault | policy index, amount operand |
| 14 | Create Alert | uint32 code, bytes32 message, optional operand |
| 15 | Pause Automation | empty |

Token trigger ports are `from/to/amount` or `owner/spender/amount`. Schedule ports are Lasna reaction timestamp and indexed tick block number. Contract event ports follow static event ABI declaration order. Each field descriptor stores its kind (1–4) and adds bit 4 when indexed. There are at most three indexed parameters. Filter masks distinguish zero from absent. C1 must verify source chain, emitter, topic count, data length and canonical ABI words, and apply any criteria locally that the native subscription widens. Data and compare blocks yield one output at port zero. An If consumes one boolean and its two spans count all flattened child instructions. Branch-local outputs leave scope at branch exit. Pause is the final top-level step.

Arithmetic uses checked uint256 operations. Addition and subtraction require the same units. Multiply and divide scale a uint or token amount by a uint. Percent uses basis points and floors the result with full-width or equivalent overflow-safe multiplication. Dynamic division by zero, overflow or underflow aborts the run before a callback. A schedule uses the authenticated Cron tick and Lasna `block.timestamp`, advances past missed intervals in one step, and rejects early ticks. A cooldown uses reaction time and checkpoints only when a callback request or terminal local pause is committed. A blocked cooldown discards the current run's queued actions.

### Activation, funds and outcomes

A spending policy tuple stores action kind (1 transfer, 2 vault deposit), funding (1 allowance, 2 prefunded), destination token and decimals, fixed target, max per run and lifetime max. The destination executor enforces the aggregate cap for each policy index, takes allowance only from its owner, and can spend prefunded tokens only through authorized policies. The only deposit target is the configured approved vault. Reuse minimal owner-controlled ERC-20 escrow with an owner withdrawal path. Keep native callback billing funds separate. A zero resolved spend omits that action. Abort failures atomically on the destination and only write the processed flag or success outcome for a successful batch. P09 requires one executor per workflow, including alert-only workflows.

`configHash = keccak256(configBytes)` and `policyHash = keccak256(abi.encode(policies))`. Create the Lasna child pending, without a subscription. Deploy the dedicated destination executor with its proxy, owner, expected child address, exact config hash, policies and whether the config has terminal pause. Check readback and fee funding on both chains. The owner activates the Lasna child with the immutable destination executor address, or zero for a local-only pause. The executor accepts calls only from its official proxy and the injected child address, with matching config hash, enabled permission and an unused execution ID. An executor configured for terminal pause enforces one successful destination execution for the workflow. Revocation and Lasna pause are separate operations. A queued callback may still arrive after Lasna pause.

The ID is `keccak256(abi.encode(uint256(5318007), workflowAddress, uint256(originChain), bytes32(originTxHash), uint256(originLogIndex)))`. Callback calldata is the `IActionExecutorV1.execute` function with its first address zero for Omni injection, execution ID, config hash, one-shot flag, and one to four resolved actions. The action struct is defined in `WorkflowV1.sol`. Amount and policy index are populated for spend actions and alert fields are zero. Alert actions use zero amount and policy, with detail kind zero for no detail. The executor checks these shapes. Terminal Pause without destination actions unsubscribes locally. If it accompanies a batch, it ends the Lasna workflow when the request commits. A destination failure may therefore require clone/redeploy to try again. User-facing history distinguishes callback requests, destination success and failure.

The named Solidity interfaces govern factory discovery, activation, callback and events. Destination fee balance, reserves and debt come from the chain-native balance and official proxy. Discovery queries stored config plus exact destination chain/address and on-chain fee state. `src/config/chains.ts` lists public endpoints, proxy addresses and routes proven in P0. Deployment preflight must gate routes using that evidence. No production factory/executor addresses have been assigned. The disposable P0 addresses remain in the handoff.

The shared fixture in `contracts/test/fixtures/workflow-v1.json` records canonical config bytes, config hash, policy hash, execution ID and callback calldata. Both Vitest and Foundry verify the fixture. F2 interface owner is the current integration session; record the freeze commit only after the owner authorizes a commit.

## Record a decision

Use one entry per material change: ID/date, status, question, chosen approach, rejected alternatives, rationale, affected files/interfaces, source URL or test command/result, owner approval if needed, follow-up task. If superseding a decision, retain the old record and link to the new one. Record secrets nowhere.
