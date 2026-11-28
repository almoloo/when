# Coding Standards — When

Conventions for the planned implementation. `project-overview.md` defines product scope; do not use this document to introduce new features. Follow the existing repo conventions where compatible. Flag disagreements instead of silently changing the architecture.

## Cross-cutting

### TypeScript

- `strict: true`; no explicit `any`, unchecked casts or blanket lint suppressions. Use `unknown` and runtime validation (Zod or the established schema library) at untrusted boundaries: drafts, imports, templates, env, RPC data, ABI/config decoding and form inputs.
- Use discriminated unions for blocks, typed ports and parameters; exhaustive switches and typed errors. One source of truth for block names/types and opcode mapping, with parity tests for Solidity.
- ESM throughout; single Next.js TypeScript project. Use import extensions compatible with the actual build configuration; do not copy old project-specific emit workarounds without a demonstrated need.
- Small, focused modules; avoid premature generic frameworks and duplicated business logic. Keep domain functions pure where possible.

### Amounts and identities

- Use `bigint` for integer blockchain values, token amounts, gas and timestamps in domain logic. Serialize bigint as validated decimal strings or ABI bytes, not JS numbers. Use Viem `parseUnits`/`formatUnits` at the UI boundary. Percentage arithmetic uses integer basis points (10,000 = 100%); define rounding and handle overflow, division by zero and underflow explicitly.
- Token identity = chain ID + contract address, never symbol alone. Read/verify decimals; never assume all stablecoins have six decimals. Normalize and validate addresses using Viem, reject invalid/zero addresses when inappropriate.
- Workflow identity = deployment chain ID + contract address; event identity includes chain ID, transaction hash and log index. Cross-chain run identity must include workflow and origin event identity or another verified unique scheduling event identifier; never use a timestamp alone.
- Use seconds for on-chain timestamps and explicitly convert JS milliseconds. Base Sepolia timers use elapsed timestamps, never block counts. Distinguish origin, reaction and destination timestamps.

### Config, errors and logs

- Central typed chain registry: chain ID, RPC, explorer, verified origin/destination capabilities, deployed factory/executor addresses and supported test tokens/vaults. Do not scatter constants or assume a custom chain is supported by a wallet SDK. Validate network and expected bytecode/address before writes.
- Typed public env configuration (e.g. Reown project ID and app URL) and `.env.example` without secrets. All `NEXT_PUBLIC_*` values are public; no private keys or private RPC credentials there. Testnet deployer keys only in a local secure signer/keystore or protected script environment; never log or commit them. Refuse accidental mainnet broadcasts.
- Distinguish user rejection, wrong network, simulation revert, RPC timeout, broadcast pending, reverted tx and unknown status. Present next steps; do not treat a timeout as a failed transaction or auto-resubmit spending transactions.
- Log structured operation context (chain, workflow, tx hash, phase); never secrets or sensitive draft contents. Comments explain invariants, ordering, authorization and protocol quirks, not obvious syntax.

## Workflow domain (`src/lib/workflow/`)

- Pure code: no React, wallet SDK, storage or RPC imports. Expose schema, block registry, validator, ABI codec and templates. A block definition describes input/output types, defaults, constraints and label; UI components render it separately.
- One trigger per workflow; validate ordered control flow, matching branches, maximum sizes/nesting/actions, forward references, branch scope, missing values, compatible units, address/network/asset constraints and terminal behavior. Unknown version/opcode fails closed. Never silently skip invalid executable blocks.
- Use stable IDs for editor references; encode deterministic numeric references or an equivalent documented format. Reordering never silently changes a variable's meaning. Removing a producer invalidates dependent references visibly.
- Version the draft and on-chain executable config separately if needed. ABI encoding must round-trip semantics and reconstruct an equivalent editor representation. Keep golden byte fixtures decoded identically by TS/Solidity; no JSON parser inside the contract. Never reuse old opcode meanings. Test defaults, every block, nested branches, malformed config and unsupported versions.
- Templates are ordinary schema objects, cloned (not mutated), with typed placeholders and validation. Every template must be constructible manually; no template-specific opcodes or execution code. Unfilled placeholders prevent deployment.
- Do not implement generic eval, arbitrary calldata, user Solidity, unbounded repeats, off-chain oracle services or unsupported extra blocks in MVP.

## Frontend

- Next.js App Router; server components for static/non-wallet UI where practical; client components for wallet, editor, IndexedDB and query hooks. No server-side wallet signer. Avoid hydration mismatch: initialize browser persistence and wallet state client-side.
- Tailwind + shadcn/ui theme tokens, light/dark compatible; semantic colors for block categories and statuses. Use the When wordmark and theme tokens; violet is a suggested accent. Do not scatter literal colors. Responsive layout; keyboard-accessible reorder controls and dialogs, meaningful labels, visible focus, reduced motion. Desktop-first editor; narrow screens remain usable without page-wide horizontal overflow.
- Zustand for editor interaction state; Dexie/IndexedDB for durable drafts. Keep ephemeral selection, drag state and persisted workflow state separate. Persist schema version; migrate or preserve incompatible drafts for recovery. Drafts are local to the browser, not a cloud account; never clear them on wallet disconnect or failed deployment.
- Use dnd-kit (or approved equivalent) for vertical sortable blocks and branch insertion; validate drop targets, stable keys and scope. Provide undo/redo if scheduled, not as a prerequisite for the core execution spike.
- Magic variables: display source block and output type; only show valid earlier outputs; invalid references highlighted. Numeric and address fields validate inline, and review shows human-readable amounts, token chain, source funds and recipient. Never convert a blank value to zero silently.
- TanStack Query/Wagmi for RPC data; cache keys include chain, address, version where relevant. Invalidate after confirmed writes; show loading, empty, partial failure, stale/unknown and wrong-network states. Public read clients target chain explicitly; reading does not depend on current wallet network. Multicall only if supported, fallback to individual batched reads.
- Deployment is a resumable, multi-chain state machine. Persist nonsecret deployment progress and transaction hashes. Simulate each write when supported; require correct wallet network; wait for receipt and read-back before moving on. Never double-broadcast after refresh, user rejection or RPC timeout. Handle partially created workflows explicitly; provide recovery instructions.
- Show real statuses, not optimistic activation. Provide per-chain explorer links and distinguish pending callback, success, failure and unknown. Query logs from deployment block with bounded ranges and pagination; correlate IDs, deduplicate and handle provider limits/reorgs. No mock production fallback.

## Server-only RPC (`src/app/api/rpc/[chainId]/route.ts`)

- Private `REACTIVE_RPC_URL`, `BASE_SEPOLIA_RPC_URL`, `UNICHAIN_SEPOLIA_RPC_URL` (only enabled verified routes) live in server-only config validated with Zod; `.env.example` contains placeholders. Public `NEXT_PUBLIC_REOWN_PROJECT_ID` and `NEXT_PUBLIC_APP_URL` are deliberately public; restrict Reown allowed origins. Keep server imports out of client bundles (`server-only` guard where appropriate).
- POST JSON-RPC only; fixed upstream map by supported chain ID, no caller URLs or headers, no forwarding cookies/auth. Validate envelope, ID, method and method-specific params; allow only necessary reads/simulations and explicitly approved signed-transaction relay if needed by wallet flow. Never allow unlocked account writes, signing, admin/debug methods or unrestricted forwarding. Wallet writes use the connected wallet; no server key. Support batches only if bounded and validated individually; reject invalid requests and oversized bodies before processing.
- Bound log ranges, addresses/topics where appropriate, batch size, response size, upstream timeouts and concurrency. Rate-limit using platform/provider controls where available; in-process limits are best effort and not distributed. No Redis or auth service. Public proxy remains abuseable; fail with useful sanitized errors and quotas, do not claim hidden keys equal access control. Strip secrets from errors/logs and avoid caching private or write responses. Use conservative caching for public immutable reads only.
- Test unknown chains/methods, malformed payloads, oversized/batched requests, huge logs, upstream timeout, secret leakage and normal Wagmi/Viem reads/simulation. Confirm provider supports required methods and public reads when wallet is disconnected.

## Shared renderer and parallel ownership

- `src/components/blocks/` renders the same domain model in `editor`, `preview`, and `deployed` modes. Read-only modes have no mutations or drag controls; template sheet scrolls with persistent Use Template action, fully accessible and dismissible; preview never persists a draft. Editor owns interactive controls, renderer preserves branches and typed variable chips. Reuse visuals on landing without fake live execution.
- Contracts owner: `contracts/`; schema owner: `src/lib/workflow/`; integration owner: `src/lib/blockchain/`, `src/lib/server/`, wallet and RPC route; UI owner: components, routes, features and stores. Coordinate overlap explicitly. ABI/opcode/golden-vector changes require one designated owner and coordinated integration; do not overwrite generated artifacts from another branch. No workspaces or duplicate domain schemas.

## Solidity contracts

### Runtime and factory

- Pin compiler, optimizer configuration and vetted dependencies; use explicit pragmas/config. Prefer OpenZeppelin safe primitives if compatible with Omni. No upgradeable proxy unless approved; versioned deployments are the default.
- Validate config and bounds on-chain; client validation is advisory. Reject invalid opcodes, branch targets, unsupported action or chain, incompatible payloads and unauthorized writes. No arbitrary external call/delegatecall, `tx.origin` auth or unbounded loops.
- Factory must explicitly assign user ownership (not `msg.sender` inside child's constructor if it is the factory). Owner registry needs paginated reads and deployment events; if ownership transfer is added later, registry consistency must be addressed. Verify child registration/subscriptions using real Omni transactions before committing to architecture.
- Only official authorized protocol entry points may trigger reaction where required. Validate event source chain, contract, topic and data length; match against stored subscription config. Bound per-run memory, stack, instructions, callback size and gas; reject out-of-budget workflows at deployment/review where possible.
- Pause/resume/fund/withdraw restricted to intended roles; pause stops future requests, but pending callbacks need destination-side policy enforcement. Revoke permission/disable executor independently as required; UI must explain chain-local revocation. Do not promise globally atomic pause.
- Define cooldown update, execution count and last-run semantics (requested vs completed). Scheduled trigger uses official supported event/tick mechanism plus timestamp checks; no sleeping or autonomous polling inside a contract. Use documented timestamp source.

### Destination executor and funds

- Callback authentication is **two layers**: verified official proxy/system caller plus verified authenticated origin identity bound to a registered workflow. Payload-provided IDs/owners are not authority. Confirm whether Omni exposes per-workflow identity; if insufficient, use isolated executors or documented secure alternative. Fail closed.
- Enforce per-workflow policy: owner, token, authorized recipient or permitted derivation, max per run and total budget/allowance as designed, destination chain and config version/hash. For event-derived recipients, explicitly constrain source event and policy. No open transfer function, no arbitrary calls or approvals.
- Require chain-local wallet authorization or prefunded escrow; never assume balance on origin is available on destination. Use `SafeERC20`, account for tokens with unusual behavior by excluding unsupported ones; checks-effects-interactions and reentrancy protection. Prevent one workflow from spending another's funds. Do not request unlimited allowances by default.
- Protect against replay and one-shot double execution even when callbacks arrive concurrently, retry or arrive after pause. A failed callback must not consume/release funds incorrectly; define retry behavior and idempotency before implementation. Keep storage changes atomic with spending where possible. Multiple transfers in one execution must respect total cap and documented atomicity.
- Vault deposits only through approved simple vault/adapter interface; define ownership of deposited funds and withdrawal path. Cross-chain payment is prefunded release, not bridging. No unsecured or indefinite custody.
- Events are part of the API: emit indexed workflow/owner/execution ID where feasible, outcome and relevant amount; no private data. Correlation must allow frontend to distinguish requested from actual destination completion. A reverted tx cannot leave emitted success events; use receipts or explicit failure handling rather than fabricate an event.

## Naming

Use existing naming if repo established. Otherwise `kebab-case.ts` modules/routes, `PascalCase.tsx` components, `use*` hooks, `PascalCase` TS types, Solidity `PascalCase.sol` contracts, `camelCase` functions/variables, `UPPER_SNAKE_CASE` constants. Use clear domain names (`workflow`, `block`, `executionId`, `originChainId`, `destinationChainId`). Avoid confusing wallet connection with backend authentication.

## Testing and review

- Vitest: schema validation and codec golden vectors; every block; reference scoping and reorder; bigint units/rounding; template preview and cloning; draft migration; deploy state recovery and log correlation. Mock RPC in unit tests only, clearly labeled.
- Solidity unit/fuzz/invariant tests: owner checks, wrong proxy/origin, forged payload, replay, concurrent one-shot, paused/stale config, unauthorized recipient, caps, insufficient allowance/funding, malicious token/reentrancy, invalid config/opcode, arithmetic, nested control flow, multi-action failure and isolated balances. Test negative paths as seriously as happy paths.
- Local integration: same executable config in TS and Solidity; factory/discovery and destination outcomes using local fixtures. A local mock proves internal logic only, not Omni support.
- Live testnet smoke: deploy and register via actual protocol, send origin event, observe reaction and callback, verify destination balance/alert plus explorer hashes; scheduling and cross-chain routes need real verification. Record network IDs, addresses, tx hashes, observed timing and any limits.
- Browser checks: blank/template creation, keyboard/drag reorder, magic variables, invalid workflow, draft reload, no wallet required until deploy, signature reject/wrong network/partial deploy, rediscovery in a fresh browser, pause/fund/revoke where supported, history. Check desktop and mobile/narrow layout.
- Run repo-defined typecheck, lint, test, build and contract gates for affected packages and dependants. Report unrun tests and why; do not declare verified if only compiled.
