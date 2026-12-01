# When — project overview

*Initial product specification for developer/AI context. Product name: When. Wordmark: `when.`. Tagline: “When this happens, do that.” Decisions agreed in planning are separated from proposed implementation and protocol questions; no features are claimed complete.*

## Problem statement

Smart contract automation is inaccessible to people who cannot write Solidity or configure infrastructure. The builder makes personal on-chain automation feel like Apple Shortcuts: choose a trigger, configure readable blocks, connect values, and deploy a workflow that runs without an open browser or connected wallet.

## Objectives

1. **Real autonomous execution first:** Reactive Omni does the actual event-driven work and produces authenticated destination callbacks. The event-to-action loop is the critical milestone.
2. **No-code UX:** vertical, sentence-like draggable blocks, inline editable parameters, nested If/Otherwise and typed magic variables. No graph editor or general-purpose Solidity editor for MVP.
3. **Useful by default:** blank canvas or editable templates, predictable permissions, understandable errors, clear funding requirements and execution history.
4. **Trust:** explicit spending authority, testnet-only, bounded workflows, verified callbacks, replay protection, owner-controlled lifecycle.
5. **Lean delivery:** one Next.js app with thin stateless API routes plus smart contracts; no separate backend, worker, database or auth service.

## Hackathon constraints

Source: uploaded `Reactive Omni Buildathon | Hackathon | DoraHacks.pdf`, page 1. Track: Set It and Forget It (personal automations anyone can build, no contract experience needed). The PDF says Omni uses CometBFT, approximately 1-second blocks and instant finality; this is not an end-to-end callback latency guarantee. Deadline: December 5, 2026, 23:30 as displayed; verify timezone. Base Sepolia has 200ms blocks per event rules: use timestamps rather than block counts for timers, cooldowns and deadlines.

Execution, integration, usefulness and craft are equally weighted; a real reactive transaction and callback are required to be scored further. Submit a public open-source repository, deployed addresses, origin/reaction/callback hashes and a demo under 3 minutes. Build during the event; prior work may be a dependency, not the submission itself.

The organizer's November brief confirms that Set It and Forget It accepts any Reactive-supported chain, including Lasna for the Reactive leg. Reactive documents Base Sepolia and Unichain Sepolia as testnet origins and destinations. When's first probe uses Base Sepolia for both endpoints, with Unichain Sepolia as the second destination candidate. See `technical-decisions.md` for verified RPC and protocol details, the pending DoraHacks portal check and live acceptance gates. [Organizer brief](https://blog.reactive.network/reactive-omni-buildathon-thirty-days-to-find-out-what-one-second-buys/) · [Reactive chain table](https://dev.reactive.network/origins-and-destinations)

## Pages and navigation (approved)

| Route | Purpose | Access |
|---|---|---|
| `/` | Informative, eye-catching landing: hero with reusable workflow visuals, how it works, templates, capabilities, FAQ and CTA | Public |
| `/app` | Start blank, preview templates, resume local drafts | Public |
| `/app/[draftId]` | Full visual editor; activation wizard/dialog | Public until signing |
| `/flows` | My Flows: deployed workflow list, statuses and funding warnings | Prompt wallet connection first; no message signature for reads |
| `/flows/[chainId]/[contractAddress]` | Details, Run History, Workflow (read-only + clone), Permissions; run detail drawer | Public data; owner-only signed mutations |

Only three primary nav items: Home, App, My Flows. No login, profile, separate template gallery or admin pages. Use approachable copy (Flow, Block, Activate, Run History), clear testnet labels and honest transaction review. Violet `#8B5CF6` is a suggested accent, not an immutable requirement. Visual identity is minimal and friendly; prioritize the editor and flow details. No extra pages required for MVP.

## Product flows

### Create

Guest can browse templates, preview a complete flow in a modal sheet, start blank, edit, validate, save drafts locally, and reopen without wallet. A template click never creates a draft until Use Template is selected. The editor contains one trigger followed by bounded ordered blocks. Drag/reorder, insert, remove and configure blocks; nested If/Otherwise branches; select typed outputs from earlier in-scope blocks as magic variables. Invalid references, empty required fields, unsafe amounts and unsupported routes block deployment. A local preview explains what would happen without claiming to execute live.

### Connect and deploy

Connect wallet through Reown AppKit/Wagmi when deploying or managing. No Google login, user table, JWT, SIWE or session server. Review owner, origin/destination networks, trigger, actions, token allowance/prefunding, spending bounds, fees and callback funding. Switch to the correct network and sign only necessary transactions. Show deployment progress across chains and recover after reload or rejected/failed signatures. Never mark active until required subscriptions, funding and destination authorization are confirmed. No need for the wallet to remain connected once active.

### My automations

Separate local drafts (on `/app`) from deployed workflows (`/flows`). Prompt wallet connection on My Flows when disconnected. Wallet address selects owner-specific deployments; read public records without signatures. Discover addresses from factory registry, fetch details/status/funding through RPC, decode config for read-only inspection or clone to draft. Display network, workflow address, status, last trigger, counts and execution history. Pause/resume, fund, withdraw and permission revocation require signed operations where implemented; do not claim pause cancels in-flight callbacks or revokes allowances. MVP editing policy (proposed): clone/redeploy rather than mutate executable config; pause/revoke old workflow explicitly. Name/description can be public metadata or draft-only as specified; prefer enough on-chain metadata to reconstruct a useful editor view.

### History and alerts

Show origin event, condition outcome, callback request and destination result separately, with chain-specific explorer links and actual hashes. Use pending/unknown when evidence is missing, not success or failure guessed from timeouts. Alert block emits a destination-chain event and appears in flow run history. Email, Telegram and push delivery are out of scope.

## Committed MVP block library (15)

The count is fixed: five triggers, three conditions/logic, three data, four actions. Additional blocks require approval/extra time only. Stable numeric opcodes to be assigned in the schema feature; don't invent numbers independently in frontend/contracts.

| Category | Block | Semantics / parameters | Outputs or constraints |
|---|---|---|---|
| Trigger | Token Received | origin chain, ERC-20 address, recipient | from, to, amount; filter `Transfer` by indexed recipient |
| Trigger | Token Sent | origin chain, token, sender | from, to, amount; filter indexed sender |
| Trigger | Token Approval | origin chain, token, owner, optional spender | owner, spender, amount; approval event amount, not current allowance |
| Trigger | Scheduled Trigger | supported scheduling event, interval/start | timestamp or tick; check elapsed time; confirm Omni scheduling first |
| Trigger | Contract Event | chain, contract, event signature/ABI, supported topic filters | typed supported event fields; no unrestricted ABI interpreter |
| Logic | If / Otherwise | predicate, then branch, optional else branch | only selected branch runs; bounded nesting; end marker internal |
| Logic | Compare Values | typed operands, operator EQ/NE/GT/GTE/LT/LTE as applicable | boolean; same compatible units/type |
| Logic | Cooldown | interval in seconds | gate execution using defined timestamp semantics; update on documented event |
| Data | Get Event Data | selected event field | typed value; raw data never silently treated as a token amount |
| Data | Calculate | arithmetic or percentage, typed operands | checked integer result; define rounding and zero division |
| Data | Set Variable | name/ID and typed value | execution-local variable; not persistent state |
| Action | Transfer Token | destination chain, token, recipient, amount | authorized ERC-20 transfer, bounded policy |
| Action | Deposit to Vault | destination chain, approved vault/token, amount | authorized deposit via known adapter or simple savings vault |
| Action | Create Alert | destination chain, alert code/message and optional fields | actual on-chain alert event |
| Action | Pause Automation | current workflow | stop future triggers; destination replay/one-shot guards still required |

**Semantics to finalize during schema/spike:** precise supported custom event types, condition/branch encoding, cooldown timing (callback request vs completed action), multiple action ordering and failure policy, event timestamp source, supported scheduling cadence, bounds on blocks/actions/nesting and gas. Recommended MVP: all external actions in an execution share one destination chain, execute atomically through one callback where feasible; otherwise expose explicit per-action outcomes and do not imply atomicity. Keep conditions on Reactive and destination-specific balance/permission checks on the destination. Avoid false claims of cross-chain state reads.

Use bigint/uint256 for amounts, basis points for percentage, explicit token decimals, stable reference IDs and validated chain/address types. No floats for money. Magic variables are typed outputs exposed only after their producing block and within valid scope.

### Stretch blocks (not committed)

NFT Transferred, Price Updated, Swap Executed; Compare Address, Date & Time, Execution Count, Check Balance, Check Allowance; AND/OR/NOT, Stop Workflow, bounded Repeat; Current Timestamp, Save/Read State, Get Token Balance, Read Contract; Swap Tokens, Withdraw from Vault, Repay Loan, Revoke Approval, Call Contract, Bridge Tokens. Each needs separate feasibility/security validation. No arbitrary contract calls, live cross-chain state reads or unbounded loops by default.

## Template gallery

Templates are static, versioned JSON/TS using the same workflow schema and validation, no special runtime. Click opens a responsive modal sheet (right-side on desktop, full-screen on mobile). Show title, description, requirements, every block in order, parameters, nested branches and variable references using the same read-only block renderer as deployed views. Keep header/Use Template action accessible while body scrolls. Mark required inputs as placeholders. Closing makes no draft and no chain write. Use Template clones into a new local draft and navigates to `/app/[draftId]`, highlighting unfilled parameters. No separate template setup wizard in MVP. Do not ship hardcoded unsafe recipients or unsupported testnet token addresses. All templates must remain fully editable. Proposed gallery (prioritize first three; remaining five planned if core is stable):

| Template | Blocks / behavior | Requirements |
|---|---|---|
| Automatic Savings | Token Received → Get Event Data → Calculate percentage → Deposit to Vault | same-chain token authorization, approved savings vault |
| Large Transaction Monitor | Token Sent → Get Event Data → Compare Values / If → Cooldown → Create Alert | alert emitted on-chain |
| Cross-chain Payment | Token Received → Get Event Data → Compare Values / If → Transfer Token on another chain | prefunded destination funds, fixed/validated payout, no bridging |
| Recurring Payment | Scheduled Trigger → Transfer Token | verified timer support, bounded spending and schedule |
| Approval Watchdog | Token Approval → Get Event Data → Compare Values / If → Create Alert | monitors approval amount, not an automatic revocation |
| Automatic Donation | Token Received → Get Event Data → Compare Values / If → Calculate → Transfer Token | explicit recipient and limits |
| Revenue Splitter | Token Received → Get Event Data → Set Variable → Calculate → Transfer Token → Calculate → Transfer Token | rounding and total amount invariant, atomic same-chain action batch if supported |
| One-Time Reward | Contract Event → Transfer Token (fixed payout) → Pause Automation | prefunded destination tokens, fixed recipient and positive amount, one successful payout enforced at the destination |

Demo candidates: Automatic Savings (practical, variables, calculations), Cross-chain Payment (Reactive integration), Approval Watchdog (monitoring). Demonstrate at least one actual full loop, preferably a cross-chain one, with explorer evidence. Do not present mock data as live.

## Architecture and data ownership

The approved MVP uses one `WorkflowFactory` on Lasna, one `Workflow` per automation, and one dedicated `ActionExecutor` per workflow that has destination actions. P0 verified factory child subscriptions, discovery and per-child callback identity. The destination executor verifies the official proxy and its configured Lasna child. Each executor has a separate native fee balance. Action funds must already be available on the destination chain under the approved spending policy. The single Next.js server exposes stateless credential-protecting RPC routes. Workflow execution is independent of the app server.

| Data | Source of truth |
|---|---|
| Drafts and UI settings | IndexedDB (Dexie) / local preferences |
| Templates | static versioned schema objects |
| Deployed config, owner, name, version | on-chain workflow storage / registry |
| Lifecycle, subscription configuration | on-chain state plus verified network subscription status where available |
| Execution funds / destination allowances | relevant chain contracts |
| History / alerts | on-chain logs and receipts, correlated by execution ID |
| Chain configuration / public addresses | reviewed chain registry and deployment manifest |
| Private RPC provider credentials | server-only environment variables; never persisted client-side |

Versioned TS workflow schema → deterministic ABI config → deploy → read/decode → reconstruct. Store enough information to reconstruct block order and variable references; UI-only metadata can stay local but must not affect semantics. Treat config immutability as the MVP default pending approval.

## Technology stack

- Next.js App Router, strict TypeScript, Tailwind and shadcn/ui; responsive desktop-first editor with usable narrow layout; dnd-kit, Zustand, Dexie, Wagmi/Viem, Reown AppKit, TanStack Query.
- Solidity EVM contracts; Foundry for test/deploy, pnpm (single project), Vitest and Playwright for TS/browser tests. Verify package versions and exact APIs. Do not assume a repo exists or pick a hosting vendor without checking with the owner.
- RPC reads and simulations via `/api/rpc/[chainId]`; user-wallet writes remain client-side signed. Next.js server runtime required; hosting vendor not chosen. No private runtime secret in the browser. An authenticated backend, indexer, cloud sync, social login and push notifications are future possibilities only.

## Open decisions / verification gates

- Official track network limits, supported Omni origin/destination routes, scheduling API and timing, gas/fees/funding, callback identity and replay semantics, factory deployment compatibility, RPC log/multicall support.
- Exact package versions, verified testnet chain registry, hosting vendor and provider quotas. Product name, single-app layout and thin RPC layer are settled.
- Vault implementation, token allowlist, payout policy, per-workflow caps, callback failure/retry model and deployed config update policy. Document decisions before implementing them.
