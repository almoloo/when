# Current Feature

## Status

No active feature specification. Use `$feature` to scope the next feature or `$fix` for a bug fix or rollback. The project task board and history are below.

## Verified — P0. Reactive Omni feasibility spike

- **Type** Technical spike
- **Branch** `feature/omni-spike`
- **Owner** Codex, with owner authorization required for live transactions
- **Touches** Disposable contracts and Foundry tests, read-only RPC checks, project evidence

### Goal

Prove the actual origin event → Reactive contract → authenticated destination callback path on supported Omni testnets before building the full engine. Confirm the Set It and Forget It track network rules, then validate the proposed factory and shared executor design. This is the execution gate for the entire project.

### Scope and acceptance criteria

- [x] Read the organizer brief and current Omni docs, and record links, network details, scheduling, gas and funding rules. The deadline still needs direct confirmation on the DoraHacks submission portal.
- [x] Inspect the toolchain and public test wallet balances. Check eligible routes and simulate the Base Sepolia faucet request. The wallet needs lREACT for the first live loop.
- [x] Implement a disposable emitter, factory-created reactive subscription and authenticated destination outcome recorder.
- [x] Exercise expected caller and identity, forged and duplicate callback rejection, and sibling state isolation locally. Live proxy injection remains covered by the live-loop criterion.
- [x] Verify factory child ownership, discovery, active subscription, autonomous reaction and fee payment. Confirmed on Lasna with the Base Sepolia loop.
- [x] Verify scheduling events, minimum cadence, timestamp source and funding with a real scheduled reaction. One-shot Cron10 delivery and unsubscribe verified. Pre-threshold suppression tested locally. Production cooldown semantics remain for F2.
- [x] Verify public reads, bounded logs and multicall capability or fallback.
- [ ] Exercise in-app wallet switching during I1 after the wallet connector is added. Foundry already signed transactions on all three networks.
- [x] Obtain explicit permission before broadcasts. Record actual origin event, reaction, callback transaction hashes and destination result with chain-specific explorer links. Test same-chain and cross-chain paths where eligible and feasible; do not claim an untested route.
- [x] Record gas, timing, remaining risks and architecture decision. Dedicated destination executors approved in P09. Browser connector switching remains an I1 check.

**Non-goals:** polished editor, full block library, production deployments, auth/separate backend, arbitrary calldata, real-value assets. A minimal spike is disposable; don't grow it into production architecture accidentally.

**Verification evidence:**

| Item | Evidence / result |
|---|---|
| Track requirements and docs | Organizer brief confirms track eligibility and execution gate. DoraHacks human-verification challenge blocks direct deadline confirmation. See `technical-decisions.md`. |
| Origin and destination chain IDs | Base Sepolia `84532` → Lasna `5318007` → Base Sepolia or Unichain Sepolia `1301` verified. Native Lasna Cron10 → Base Sepolia also verified. |
| Factory / workflow / destination addresses | Origin and destination are deployed on Base Sepolia and factory is deployed on Lasna. Address and receipt evidence in `handoff.md`. Factory child was funded, discoverable and actively subscribed during both runs. Shutdown verified. |
| Origin event tx | Two distinct Base Sepolia Signal(42) logs verified and linked in technical-decisions.md. |
| Reactive tx / callback request | Both signals triggered autonomous Lasna reactions and system callback requests attributed to the factory child. |
| Destination callback tx / outcome | Four matching destination outcomes verified through official Base Sepolia and Unichain Sepolia proxies. All execution IDs persisted. |
| Scheduling and permissions | Live one-shot Cron10 reaction and auto-unsubscribe verified. All three children are inactive and their destination permissions are revoked. |
| Read access | Bounded `eth_getLogs` on all three testnets. Multicall3 read succeeded on Base and Unichain. Lasna needs individual reads. Wallet switching pending. |
| Tests and build | Six local Foundry tests and one live-state fork simulation passed. See `handoff.md` for F1 gates and build environment details. |

## Six-day task board — Nov 29 to Dec 4, 2026

Dec 5 is emergency/submission buffer. Parallel work is conditional on owner coordination and frozen shared interfaces. One designated integration owner reconciles task status. Keep all 15 blocks committed and escalate blockers early. Prioritize three demo templates, then the remaining five. Start stretch work after the core is working.

| ID | Task | Dependencies | Target | Status |
|---|---|---|---|---|
| P0 | Real Omni loop + protocol feasibility | — | Nov 29 | Verified. Four live callbacks and cleanup confirmed. Owner approved fee isolation. Browser wallet switching remains for I1. |
| F1 | Single Next app + Foundry foundation | — | Nov 29 | Verified locally. Default Turbopack production build passed on owner’s Mac. |
| F2 | Freeze schema/opcodes/ABI/golden vectors | P0, F1 | Nov 29 | Verified. Workflow V1 schema, Solidity ABI and shared golden vectors pass local checks. |
| C1 | Contract runtime + actions + security | F2 | Nov 30–Dec 1 | Complete on main. Both live runs, cleanup and audit fixes verified. |
| U1 | Editor, renderer, drafts + gallery | F2 | Nov 30–Dec 1 | Complete. Guest editor, drafts and template gallery verified. |
| I1 | Wallet, RPC proxy, deployment + discovery | F2, C1, U1 | Nov 30–Dec 2 | Complete. Live deployment and lifecycle verified. Recovery repairs passed local regression checks. |
| I2 | Integrate real runtime, history, permissions | C1, U1, I1 | Dec 2 | Complete. Live callback, cleanup, and audit repairs verified. |
| T1 | Templates + E2E + landing | I2 (landing may start earlier) | Dec 3 | Complete. Priority templates, guest journeys, and the public landing page verified. |
| Q1 | Final security/QA, demo and submission | T1 | Dec 4 | Not started |

### Day 1 — P0, F1, F2

- P0: complete feasibility checklist above; secure actual origin → reaction → callback evidence; record scheduling, factory, identity, gas/funding, supported routes in `technical-decisions.md`. If blocked, make it the priority.
- F1: initialize single Next.js App Router project, pnpm scripts, Foundry directory, typed config and `.env.example`, basic tests and CI; no workspaces. Agree on module ownership and create task branches/worktrees as needed.
- F2: versioned 15-block schema, deterministic ABI codec, typed outputs and references, bounds, condition semantics, scheduling/cooldown and action failure policy. Freeze interfaces with golden vectors; approve exact protocol-dependent decisions before dependent work.

### Days 2–3 — C1, U1, I1 (parallel where safe)

- C1 (`contracts/`): registry/deployment, owner lifecycle/config, subscription engine (5 triggers), bounded logic/data interpreter (6 blocks), authenticated executor and 4 actions; caps, vault withdrawal, replay, one-shot, pause/revoke, funding, event correlation. Unit/fuzz/negative tests and authorized live smoke. Verify actual route and scheduling.
- U1 (`src/components/blocks/`, editor/templates/features, local storage): `/app` blank/templates/drafts, `/app/[draftId]` vertical DnD editor, all 15 block inputs, typed variables and branches, validation, autosave, shared renderer (editor/preview/deployed), responsive template modal sheet showing entire flow. Use Template alone creates draft; no wizard. Keyboard controls and narrow screens; undo/redo if time. Validate template objects against frozen schema.
- I1 (`src/lib/blockchain/`, wallet/server, API and deployment/flows features): Reown/Wagmi/Viem, server-only RPC proxy with chain/method/parameter limits and quota controls, wallet-local signing, resumable activation wizard, chain reads, registry and config decode, My Flows wallet gate, funding and owner actions. Handle errors, wrong chain, partial deploy and receipt recovery; no DB or separate service. Test RPC limits and secret isolation.

### Day 4 — I2

- Connect UI to actual runtime, run real workflow from editor; restore via fresh browser/wallet; flow details route with History, Workflow and Permissions; correlated run drawer and explorer links. Distinguish skipped, pending, requested, completed, reverted and unknown; no fake data.
- Test callback auth and actual permissions/revocation, funding and one-shot behavior. Resolve integration interface drift with designated owner; record evidence.

### Day 5 — T1

- Ship Automatic Savings, Large Transaction Monitor and Cross-chain Payment first; then Recurring Payment, Approval Watchdog, Automatic Donation, Revenue Splitter and One-Time Reward as core permits. All previews use actual complete block sequences; no hidden special runtime. Verify shipped templates and actual eligible routes.
- Landing `/`: informative hero with reusable read-only block visuals, templates, how it works, Reactive explanation, FAQ and CTA. Three navigation items. UI polish and responsive checks, no new pages. Freeze features after core test matrix and submission evidence are ready.

### Day 6 — Q1

- Run TS typecheck/lint/test/build, Solidity build/test, browser checks and live testnet verification. Review replay, identity, allowances, bounds, RPC abuse/secret isolation, partial deployments and misleading status. Record unrun checks and limitations; no audit claim.
- Public open-source repo, README, setup and architecture, deployment manifest, actual origin/reaction/callback transaction links, testnet-only notice; verify official track rules and submit demo under 3 minutes. Prefer submission before Dec 5 buffer.

## Committed block checklist

Mark each only when UI, schema, runtime and relevant tests are complete. Record live verification separately where needed.

- [ ] Token Received
- [ ] Token Sent
- [ ] Token Approval
- [ ] Scheduled Trigger
- [ ] Contract Event
- [ ] If / Otherwise
- [ ] Compare Values
- [ ] Cooldown
- [ ] Get Event Data
- [ ] Calculate
- [ ] Set Variable
- [ ] Transfer Token
- [ ] Deposit to Vault
- [ ] Create Alert
- [ ] Pause Automation

## Deferred / stretch

Remaining block library from `project-overview.md`, social login/embedded wallets, SIWE, cloud sync, indexer, account abstraction, external notifications, extra chains and DeFi/bridge adapters. Not MVP obligations. Start only after agreed blocks, execution evidence and submission essentials are secure; each extension needs its own approved feature.

## Feature template

Copy this section into the active task, preserving roadmap and history.

```markdown
## Task <ID> — <title>
- Owner / worktree: <agent or developer>
- Dependencies: <task IDs>
- Type: feature | fix | chore | rollback
- Status: proposed | approved | in progress | blocked | verified | completed
- Branch: <name>
- Touches: <apps/packages/contracts/docs>
- Goal: <user-facing or technical result>
- Scope / non-goals: <what will and won't change>
- Decisions / questions: <approved decisions, open issues, sources>
- Acceptance criteria:
  - [ ] <observable outcome>
- Test plan: <unit, contract, browser, live chain where relevant>
- Evidence: <commands/results, addresses/tx hashes/links, screenshots if useful>
- Blockers / remaining checks: <explicit, not assumed done>
- Commit/merge: <only after user approval>
```

## History

- 2026-11-25 — Planning baseline: committed 15 blocks; wallet-only deployment without traditional auth; guest local drafts; on-chain workflow discovery; proposed factory/runtime/executor and template gallery. Context files initialized. No implementation claimed complete.

- 2026-11-29 — Revised plan: When brand; single Next.js project with stateless RPC API routes; five page types; template preview sheet before draft creation; six-day task board and Codex handoffs. No implementation evidence supplied.

- 2026-11-29 — Implemented the disposable P0 probe and independent F1 scaffolding. Verified chain RPCs, protocol bytecode, live Cron encoding, and the factory path on a Lasna fork. Captured the live transaction approval and funding prerequisites in `handoff.md`.

- 2026-11-29 — Four live callback loops confirmed, including scheduled Lasna → Base Sepolia and Base Sepolia → Lasna → Unichain Sepolia. Subscription and destination permission cleanup verified for all three factory children.

- 2026-11-29 — Owner ran the default Turbopack production build on macOS. Next.js 16.4.6 compiled, typechecked, prerendered the starter routes and finalized successfully. F1 local gates verified.

- 2026-11-29 — Owner approved P09. F2 froze Workflow V1. Vitest and Foundry verified canonical config, config hash, policy hash, execution ID and callback calldata from the same fixture. P0–F2 passed the default Turbopack production build on the owner’s Mac at `19f006b` and were squash-merged into local `main` with owner approval. C1 is next.

- **C1 — Workflow contract runtime** - Production factory, autonomous execution, dedicated executor and bounded actions behind Workflow V1 (Completed).

- **U1 — Guest workflow builder** - Vertical editor for all 15 blocks, shared renderer, local drafts and template gallery (Completed).

- **I1 — Wallet, RPC, deployment and discovery** - Resumable wallet activation and on-chain My Flows from the C1 release (Completed).

- **I2 — Runtime evidence, run history and permissions** - Correlated on-chain execution evidence, permissions and an app-originated live callback proof (Completed).

- **T1a — Priority templates and end-to-end checks** - Automatic Savings and Cross-chain Payment alongside the existing monitor, with guest journey verification (Completed).

- **T1b — Public landing page** - Introduce When and guide signed-out visitors into the builder, template gallery and My Flows (Completed).
