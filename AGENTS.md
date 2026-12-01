# AGENTS.md — When

Repository-level instructions for Codex and other coding agents.

## Project overview

When is a no-code visual automation builder for Reactive Omni, inspired by Apple Shortcuts. Users arrange typed blocks in a vertical, drag-and-drop editor, connect outputs to later inputs, and deploy autonomous on-chain workflows. They can start blank or clone a template. Target: Reactive Omni Buildathon, **Set It and Forget It** track. Product name: When; visual wordmark: `when.`; tagline: “When this happens, do that.”

Current phase: **hackathon MVP, pre-implementation planning**. Fifteen blocks are committed; additional blocks are stretch work. No implementation or deployment is assumed to exist. The deadline in the supplied event overview is December 5, 2026, 23:30 as displayed (confirm timezone on DoraHacks).

## Source of truth

| Document | Governs |
|---|---|
| `context/project-overview.md` | Product scope, block semantics, workflows, architecture and constraints |
| `context/coding-standards.md` | Code, contracts, UI and testing conventions |
| `context/design-system.md` | Visual, component, content and accessibility rules for UI design |
| `context/ai-interaction.md` | AI collaboration, branching, commits and review |
| `context/current-feature.md` | Task board, six-day roadmap, verification evidence and history |
| `context/technical-decisions.md` | Approved architecture, open protocol questions, verified decisions and evidence |
| `context/handoff.md` | Resume point and per-task handoff records |

The project overview is the initial product specification. Do not assume `docs/spec.md` or other files exist. If a detailed spec is later created with the owner's approval, update this authority order. The owner’s explicit decisions take precedence; verified protocol behavior and security invariants cannot be overridden by a mistaken assumption. If docs and code disagree, surface the discrepancy before changing the design. Keep the current feature, decision log and overview updated when a decision changes.

## Repository layout (approved architecture)

Single Next.js App Router application at the repository root; no monorepo. Foundry contracts in `contracts/`. No separate service, database, queue or worker. Server runtime required for API routes; no static-only export.

```text
src/app/page.tsx                         landing
src/app/app/page.tsx                     gallery + local drafts
src/app/app/[draftId]/page.tsx           editor
src/app/flows/page.tsx                   My Flows (wallet gate)
src/app/flows/[chainId]/[contractAddress]/page.tsx  flow details
src/app/api/rpc/[chainId]/route.ts        credential-safe RPC proxy
src/components/{ui,layout,blocks}/       shared block renderer and primitives
src/features/{editor,templates,deployment,flows}/
src/lib/{workflow,blockchain,storage,wallet,server}/
src/{stores,hooks,config}/
contracts/{src,test,script,deployments}/
contracts/foundry.toml
context/                                project context and design docs
public/
```

Use pnpm, TypeScript, Tailwind, shadcn/ui, Lucide, Motion, dnd-kit, Zustand, Zod, Dexie, Wagmi, Viem, Reown AppKit, TanStack Query, Foundry, Vitest and Playwright where appropriate. Pin compatible versions after inspection. Keep `src/lib/workflow/` pure (no React, wallet, storage or RPC imports). Use one renderer for editor, preview and deployed read-only views. Keep server secrets isolated in `src/lib/server/`.

## Codex task discipline

Before designing or changing UI, read [the When design system](context/design-system.md) and inspect the shared theme and components. Carry the relevant design rules and visual checks into the feature spec and review.

Read this file and `context/current-feature.md` before work; read relevant portions of the overview and standards. Read `technical-decisions.md` before modifying shared interfaces or network behavior, and `handoff.md` when resuming. Do not repeatedly load unrelated history. Work in small task IDs with observable acceptance criteria. The planned six-day sprint is Nov 29–Dec 4; Dec 5 is submission buffer, not feature time. Parallelize only disjoint work after schema/ABI freeze; one owner per shared interface. Update task evidence and handoff before ending a session. Follow `ai-interaction.md` for approvals; parallel work is proposed until coordinated by owner. No automatic commit, merge, or broadcast without explicit authorization.

## Commands

Inspect actual `package.json` and contract tooling first. The intended commands once configured are:

```bash
pnpm install
pnpm dev
pnpm typecheck
pnpm lint
pnpm test
pnpm build
cd contracts && forge build && forge test
```

These are proposed scripts, not claims that they currently exist. Do not run live broadcasts, deployments, approvals, or funding transactions without explicit authorization for the target network and operation. Use local tests and simulations first. Never put private keys in frontend environment variables, command output, or git.

## Architecture

- **Thin server layer:** `/api/rpc/[chainId]` proxies only approved RPC methods to fixed server-side upstreams. Validate method-specific params, enforce payload/batch/log-range limits, timeouts and rate limits; do not expose upstream credentials/errors or provide arbitrary URL forwarding. Server-only env; no server signer. Provider quotas and deployment-level rate limits protect a public proxy; process-local limiting is best effort only.
- **Guest editor:** no sign-in, no server sessions; drafts saved in IndexedDB. Wallet connection is requested for deployment and owner-specific management. Read-only public chain data does not require signing.
- **Workflow model:** versioned, serializable typed blocks, stable local IDs, typed output references, validation and deterministic reversible ABI codec. One trigger per workflow; bounded conditionals and instructions. No arbitrary Solidity/code execution, loops, or user-selected arbitrary calldata in MVP.
- **Reactive runtime:** proposed `WorkflowFactory` deploys and registers individual `Workflow` contracts; each stores owner, config, subscriptions, lifecycle state and execution counters. Verify factory-created subscription registration and funding on Omni before treating this as settled implementation. If unsupported, propose direct deployment plus a registry or another documented design; do not silently change the architecture.
- **Destination execution:** dedicated `ActionExecutor` per workflow on its destination chain, with separate native fee funding. Authenticate both the official callback proxy and the injected Lasna child address. Bind execution to the workflow’s spending policy. See P09 in `context/technical-decisions.md` for the approved billing isolation decision.
- **Discovery:** read factory owner registry, then batch workflow detail reads where supported. Fetch config when opening a workflow; reconstruct editor via codec. Query indexed events for history using bounded ranges and pagination. No separate backend, database, IPFS or mandatory indexer. Public chain reads use the thin RPC route; signing remains in the wallet.
- **Execution:** origin log → Reactive subscription/condition evaluation → callback request → destination action result. A requested callback is not a successful action. Correlate with deterministic execution IDs and retain transaction evidence on each chain.

## Shared contracts

These change together in one branch, with tests and docs:

1. Workflow schema, block IDs/opcodes, ABI layout, value units and reference encoding (TS + Solidity + templates).
2. Factory/registry, ownership and lifecycle interface (contracts + dashboard + deployment).
3. Callback payload, authenticated identity, execution ID, permissions and replay protection (runtime + executor + history).
4. Event schemas, contract addresses, chain registry and ABI exports (contracts + frontend + smoke scripts).
5. Draft schema/version and migrations (persistence + editor).

Never repurpose an existing opcode or silently reinterpret a deployed config. Old deployed versions remain readable or are clearly marked unsupported; publish new deployments for incompatible changes.

## Non-negotiable product and security rules

- Testnet-only MVP. Confirm track-specific network requirements, official Omni endpoints and addresses; Base Sepolia and Unichain Sepolia are candidate networks, not an assertion of route support. Do not copy legacy ReactVM examples blindly.
- No Google OAuth, SIWE, auth backend, account abstraction, private-key custody, off-chain automation worker or mandatory indexer in MVP.
- All 15 agreed blocks must run with real behavior; templates are ordinary workflows, not special contract implementations.
- Execution must not depend on browser, wallet connection or app uptime. Use official event subscriptions/callbacks. Scheduling is event-driven, not Solidity sleeping; timestamps rather than block counts for timers/cooldowns/deadlines.
- Spending requires explicit chain-local approval or prefunded balances, scoped to the owner/workflow, token, recipient policy and bounded amounts. Never ask for unlimited approval by default. Cross-chain callbacks do not bridge tokens.
- Protect against duplicate callbacks, cross-workflow access, reentrancy, stale configuration and pending callbacks after pause. Show pause/revoke distinctions clearly. Never trust client validation alone.
- No fake transaction hashes, balances, execution status or mocked production paths. An alert is an on-chain record, not a push notification unless a separate delivery service is approved.
- Public metadata is public; never store secrets or sensitive personal data on-chain.

## Testing and submission

Start with the live protocol spike in `context/current-feature.md`. Unit-test TS schema, codec and templates; Solidity authorization, funding, event filters, arithmetic, replay and lifecycle; browser-test edit/reorder/variables/draft restore/deployment recovery. Verify the real origin → reaction → callback loop with testnet transactions. Track exact chain IDs, contract addresses, hashes and verified limitations. Tests passing locally do not prove network compatibility.

Submission: public open-source repository, deployed contract addresses, transaction hashes proving the full loop, demo video under 3 minutes, setup documentation. Judging: execution (mandatory gate), integration, usefulness, craft. Work must be built during the event; prior work only as a dependency, not as the submission itself. Confirm exact rules from official track page before submission.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, from this file's directory run `npx --no-install next internal agent-feedback-instructions` once without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->
