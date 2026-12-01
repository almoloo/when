# Current Feature

## Status

FIX-01 and FIX-02 are complete. Q1.1 through Q1.4 are approved. Q1.5 video publication and DoraHacks submission remain open.

T2 is complete. The owner will handle Q1.5 publication and submission at the end.

DS1 is complete. The owner accepted the recorded verification gaps.

## Task DS1 — Shared Tailwind and shadcn theme

- **Type** Feature
- **Status** Completed with owner-accepted verification gaps
- **Dependencies** F1 app styling, U1 shared workflow renderer, T1b landing page, T2 template gallery
- **Owner / worktree** Codex after owner approval. Specification drafted from `main`.

### Goal

Make When’s palette, type, shape and control states reusable from one theme. Existing uses of semantic utilities inherit theme changes, and future shadcn components can use the same CSS variables. Give the landing page, builder and flow views a consistent visual foundation with a small, targeted styling migration.

### Scope and design reference

- Use the repository’s [When design system](design-system.md), based on the owner-supplied `when-design-system.md` v1.0, for reusable visual and interaction rules. The proposed token values are recorded below. Use the existing pages and browser captures to review adoption on existing surfaces.
- Tailwind CSS 4.3.3 currently compiles `src/app/globals.css` through the Turbopack loader. The shared stylesheet defines the dark palette regardless of OS preference. The owner selected a dark-only theme.
- T1b covered landing content and navigation. DS1 covers styling on the existing routes. The attachment’s ten-section homepage composition, copy, SEO, mobile navigation, illustrative flow content and component wishlist belong to any separately scoped homepage work. Leave the existing homepage brief under `docs/` in place.
- Adopt the theme in landing actions and cards, shared builder/flow navigation, template gallery and run-history sheets, the one shared workflow block renderer, and existing editor selection and validation styles. Keep route layouts, form and dialog behavior, wallet flows, persistence and on-chain execution outside the styling changes. Use separate roles for action blocks and successful outcomes, even when their colors coincide.

### Theme contract

Map direct CSS color values to Tailwind through `@theme inline`. Apply the dark palette from first paint regardless of OS preference and set `color-scheme: dark` for native controls. The listed shadcn and When role utilities use the same stylesheet. Slash opacity utilities must compile and render against the mapped variables.

| CSS token or pair | Dark value |
|---|---|
| `background` / `foreground` | `#09090B` / `#FAFAFA` |
| `surface-raised` / `surface-hover` | `#111113` / `#202024` |
| `card` and `popover` / their foregrounds | `#18181B` / `#FAFAFA` |
| `secondary` / `secondary-foreground` | `#27272A` / `#FAFAFA` |
| `muted` / `muted-foreground` / `subtle-foreground` | `#18181B` / `#A1A1AA` / `#8B8B95` |
| `primary` / `primary-foreground` | `#8B5CF6` / `#09090B` |
| `primary-hover` / `primary-active` | `#A78BFA` / `#A78BFA` |
| `accent` / `accent-foreground` / `ring` | `#8B5CF614` / `#C4B5FD` / `#A78BFA` |
| `border` / `border-strong` / `input` | `#27272A` / `#3F3F46` / `#71717A` |
| `trigger` / `trigger-tint` | `#A78BFA` / `#A78BFA1F` |
| `condition` or `warning` / matching tint | `#FBBF24` / `#FBBF241F` |
| `value` or `info` / matching tint | `#60A5FA` / `#60A5FA1F` |
| `action` or `success` / matching tint | `#34D399` / `#34D3991F` |
| `destructive` / `destructive-tint` / `destructive-foreground` | `#F87171` / `#F871711F` / `#09090B` |

The proposed dark input boundary is `#71717A`. The reference’s `#52525B` yields about 2.3:1 against a card. The proposed value yields about 3.7:1. The supplied primary fill and label yield about 4.7:1. Verify focus, text and boundaries on the actual composited backgrounds before accepting the tokens, including focus that abuts a button or input.

Expose Geist Sans and Mono as `font-sans` and `font-mono`, with system fallbacks, using the locally bundled `geist` package. Keep Tailwind’s 4px spacing scale and use the proposed radii of 6, 8, 12, 16 and 24px for `sm`, `md`, `lg`, `xl` and `2xl`. Keep focus feedback immediate and respect reduced motion for any new transitions.

### Build loop and acceptance criteria

Run `$implement` after owner approval and present each step with its diff and browser or command evidence. Run `$audit` after implementation and `$complete` after review. Record evidence in `context/handoff.md`. Verify registry and package compatibility before pinning the required dependencies. Keep approval for commit, merge and push explicit.

- [ ] **DS1.1 — Global theme.** Add semantic variables, Tailwind mappings, native color scheme, fonts and radii in `src/app/globals.css` and `src/app/layout.tsx`. Done when rendered app text and technical values resolve to the intended fonts and representative background, border, tint, radius and opacity utilities resolve regardless of OS color preference. Verify a production CSS build without a build-time Google Fonts request. Existing utility-based styling must still compile.
- [ ] **DS1.2 — shadcn setup and landing adoption.** Add `components.json` with CSS variables enabled, `src/app/globals.css` as the CSS entry and the existing `@/` alias convention. Bring in a compatible shadcn Button and its minimal supporting dependencies and `cn` helper. Use the Button variants for the existing landing CTAs, keeping them native links. Adopt semantic tokens in the landing preview frame, cards and shared builder header. Done when normal, hover, pressed, disabled and keyboard-focus Button states can be verified, the landing CTAs retain their destinations and a shadcn component resolves the theme without its own palette.
- [ ] **DS1.3 — Workflow, gallery and flow adoption.** Switch the shared renderer’s label and surface styles to semantic utilities and map Trigger → `trigger`, Logic → `condition`, Data → `value` and Action → `action`. Apply semantic styles to editor controls, errors and drop highlights and the existing gallery/run-history sheet surfaces. Done when editor, template/landing preview and deployed read-only rendering use the same category map with visible labels. Verify errors, long technical values, nested blocks and small-screen dialog focus and scrolling against existing behavior.
- [ ] **DS1.4 — Regression and release evidence.** Run lint, typecheck, tests and the normal production build. Take baseline screenshots before DS1.1 and compare them with the final UI in the dark theme on `/`, `/app`, an editor draft and a flow details view, using verified read-only data or an existing local fixture. Exercise focus, contrast and keyboard navigation at 320, 390, 768 and desktop widths, including 200% zoom and reduced motion. Done when production CSS loads and the guest journeys, My Flows wallet gate, read-only rendering and dialog focus/scroll checks pass in the dark theme. Record blocked checks as pending.

### Files, interfaces and verification

| Area | Work |
|---|---|
| `src/app/globals.css`, `src/app/layout.tsx`, `components.json`, pnpm manifest/lockfile | Theme and font wiring, CSS-first configuration and package pins |
| `src/components/ui/`, `src/lib/utils.ts`, `src/components/layout/BuilderHeader.tsx`, `src/app/page.tsx` | shadcn Button, minimal class merging and adoption on existing landing/shared surfaces |
| `src/components/blocks/WorkflowBlocks.tsx`, `src/features/{editor,templates,flows}/` | Shared category map and scoped styles for controls, errors and overlays |

The public interface is the CSS role and utility names plus the Button variants. Keep the existing server/client boundaries, DOM semantics, draft schema, block catalog and deploy/read interfaces. Use the installed Next.js docs before changing the layout or CSS pipeline. The repo’s prior Webpack build passed compilation without the normal Tailwind loader, so require a Turbopack build and a browser check of the actual served CSS. Reuse existing tests for behavior, including the shared renderer. Browser checks should include opening and dismissing a preview, cloning it to a draft, reloading the draft and checking that My Flows still gates on connection. No testnet writes are needed for this theme.

**Scoping evidence.** Inspected the main branch, existing CSS and route consumers, and the supplied design system. Checked the proposed key contrast substitutions with an sRGB calculation. Implementation and build/browser verification are pending approval. [shadcn theming](https://ui.shadcn.com/docs/theming) · [shadcn configuration](https://ui.shadcn.com/docs/components-json) · [Vercel Geist](https://github.com/vercel/geist-font)

## Task Q1 — Final security, QA, demo and submission

- **Type** Release chore
- **Status** In progress. Release package approved for merge and push. Q1.5 is pending.
- **Dependencies** T1 complete on `main`
- **Owner / worktree** Codex with the project owner. Release package prepared on `chore/q1-submission` from `769309c` for `main`.

### Goal

Give Set It and Forget It judges a reproducible testnet MVP and a demo under three minutes that shows When executing a real Reactive Omni workflow. Tie the release checks, deployed contract addresses and transaction evidence to the code the judges will see.

### Scope and decisions

- **In scope** Final regression and security review, read-only re-verification of live evidence, setup and architecture documentation, a verified deployment manifest, demo recording and review, and DoraHacks submission after owner authorization.
- **Release boundary** Freeze the 15-block Workflow V1 MVP and the three shipped templates. Extra templates, networks, adapters and UI features remain deferred. Give release-blocking fixes their own reviewed scope and rerun affected checks before advancing.
- **Evidence strategy** Use the I2 app-originated Base Sepolia → Lasna → Base Sepolia alert as the primary demo candidate. Confirm it against the release configuration and use the exact run in the video and README. Use C1 scheduled and Unichain proofs as supplemental evidence with their original deployment revisions identified. Consider a new live smoke only if the existing receipts cannot prove the candidate release or a blocking repair affects the execution path. Simulate first and obtain explicit authorization per network for writes and cleanup.
- **Submission requirements** The organizer confirms a public open-source repository, deployed addresses, full-loop transaction hashes and a demo under three minutes. The DoraHacks detail page returned HTTP 405 during scoping. The portal deadline timezone and any additional form requirements still need direct confirmation. [Reactive organizer brief](https://blog.reactive.network/reactive-omni-buildathon-thirty-days-to-find-out-what-one-second-buys/) · [DoraHacks event page](https://dorahacks.io/hackathon/reactive-omni-buildathon/detail)
- **Owner decisions** The owner selected MIT. Confirm any public demo hosting needed and the final public materials before publication. Keep the Dec 5 buffer while the exact portal cutoff is pending.

### Build loop

Review one step at a time. Record the candidate commit, verification results and open items in `context/handoff.md`. Resolve release blockers before publication and rerun affected checks after changes. Run `$audit` against the release candidate after implementation and before `$complete`. Obtain separate authorization for git, hosting, uploads, on-chain writes and submission as applicable.

### Build steps and acceptance criteria

- [x] **Q1.1 — Release baseline and local gates.** Record the candidate commit and tool versions. Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `forge build --root contracts --force`, `node contracts/script/export-web-artifacts.mjs --check`, and `pnpm build` with the default production bundler. Done when results include counts, skipped fork cases and exact blockers. If the CSS worker cannot bind locally, record Webpack diagnostics separately and verify a default build for the candidate in an environment that supports it.
- [x] **Q1.2 — Browser and security review.** Exercise desktop and 390 px guest entry, template preview and cloning, draft persistence, invalid references, wallet gating, rejection or wrong-chain handling, interrupted deployment recovery and disconnected history and permissions. Review all 15 blocks against editor, schema, runtime and test evidence. Review callback identity, replay, pending callbacks after pause, spending caps and revocation, gas bounds, RPC method and size limits, provider quotas and credential isolation. Done when each case has a result, evidence or named blocker and the owner-requested T1a follow-up has a recorded disposition. Use existing regression fixtures and authorized sessions or simulations for negative cases.
- [x] **Q1.3 — Live evidence and release manifest.** Check the configured Lasna factory and Base Sepolia vault against deployment receipts and pinned runtime hashes. Verify the I2 workflow, its executor, receipts, matched execution ID, destination alert and terminal cleanup readbacks. Verify supplemental C1 evidence before including it. Done when a judge can follow the three explorer links and independently confirm the destination outcome, and deployed address entries identify the chain, role, address, deployment receipt and artifact revision or runtime hash. Keep historical smoke manifests intact.
- [x] **Q1.4 — Judge-facing README and demo.** Document fresh-clone setup, server and wallet configuration, architecture, testnet-only scope, the three templates, verified routes and known limits. Include the approved license, release manifest and canonical proof links. Record or coordinate capture of a demo showing template-to-editor, the autonomous run and its correlated outcome. Open the recorded file or review link, confirm playback and duration under 3:00, and check that all visible addresses and claims match the verified evidence. Done when a signed-out reviewer can follow the setup and proof links, and the owner can review the finished video.
- [ ] **Q1.5 — Authorized publication and submission.** Check the portal deadline, timezone and required fields as soon as access is available so they can inform the demo and release package. After release review and explicit owner authorization, verify anonymous access to the repository and video, submit to Set It and Forget It and record the entry link or confirmation and submission time. If portal verification or account access requires the owner, provide the completed fields and track submission as pending until confirmed.

### Files and interfaces

| Area | Work |
|---|---|
| `README.md`, approved license file | Judge-facing setup, architecture, scope and proof links |
| `contracts/deployments/`, `src/config/workflow-release.ts` | Document verified release addresses and receipts. Check app config against pinned artifacts and retain historical smoke records. |
| `context/current-feature.md`, `context/handoff.md` | Candidate, check results, open issues, approval state and submission confirmation |
| `src/lib/workflow/`, `contracts/`, wallet, RPC, deployment and flows | Existing contracts and user journeys under verification. Shared interface changes require separate review. |

Workflow V1 ABI, opcodes, deployed config and draft version remain the compatibility baseline. Wallet signing stays client-side. Public read evidence comes from verified receipts and chain-specific reads. RPC credentials stay server-side. The primary evidence record needs the candidate commit, chain IDs, deployed addresses, origin/reaction/destination hashes, execution ID and observed outcome.

### Testing and evidence

- Use the repository test commands for TypeScript and Solidity plus the artifact parity check. Use targeted pinned fork checks where their coverage is needed and report skipped checks explicitly.
- Exercise the production browser routes against the candidate build. Preserve screenshots or a short trace where useful. Report wallet, history and provider limits as observed.
- Q1.1 verified the release baseline at `769309c`. Local lint, typecheck, 122 Vitest tests, 77 Foundry tests, forced Solidity build and Workflow V1 artifact parity passed. Thirteen opt-in forks skipped. GitHub Actions passed the default `pnpm build` on this exact commit. Local Webpack diagnostics and the Turbopack port restriction are recorded in [the handoff](handoff.md#december-1--q11-release-baseline). [GitHub Actions run](https://github.com/almoloo/when/actions/runs/46681980570)
- Q1.2 verified guest, wallet recovery and disconnected history journeys, reviewed all 15 blocks and reran the scoped regression suites and the pinned savings fork. The [Q1.2 handoff](handoff.md#december-1--q12-browser-and-security-review) records the cases, evidence and open public-host quota check.
- Q1.3 verified the configured release bytecode and the complete I2 alert, C1 Cron10 alert and C1 prefunded transfer through public RPC. The [deployment manifest](../contracts/deployments/workflow-v1-release.json) records the current release contracts and the older C1 deployments. The [Q1.3 handoff](handoff.md#december-1--q13-live-evidence-and-deployment-manifest) records explorer access limits and the public RPC fallback.
- Q1.4 prepared the [judge-facing README](../README.md), added the owner-approved [MIT license](../LICENSE) and verified the 67.5-second local demo. The [Q1.4 handoff](handoff.md#december-1--q14-readme-license-and-demo) records the file, playback and setup checks.
- Keep portal confirmation and any necessary access or approval visible as open items. Close Q1 with recorded release evidence and submission confirmation.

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
| Q1 | Final security/QA, demo and submission | T1 | Dec 4 | Release package approved. Video publication and submission pending. |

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

- **Q1 — Final security, QA, demo and submission** - Verify the release candidate, package authentic Omni evidence and submit after review (Current).

- **FIX-01 — Stop wallet telemetry errors on `/app`** - Trace and resolve the telemetry failure and possible unhandled rejection while preserving guest and wallet flows (Completed).

- **FIX-02 — Save guest drafts on plain-HTTP LAN** - Generate compatible draft IDs over LAN HTTP so blank and template drafts can be saved (Completed).

- **T2 — Expand the template gallery** - Add five editable Workflow V1 recipes to the builder, with deployment encoding, local execution and guest browser checks (Completed).

- **FIX-03 — Fix wallet hydration on My Flows** - Defer Wagmi hydration and reconnect until after mount so signed-out visitors can open My Flows without the React render warning (Completed).

- **DS1 — Shared Tailwind and shadcn theme** - Centralize When’s tokens and adopt them through shared controls and workflow surfaces (Completed).
