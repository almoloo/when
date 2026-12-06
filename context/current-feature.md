# Current Feature

Use `$feature` to specify a new feature or `$fix` to specify a fix or rollback.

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

- **HDR1 — Shared application header** - Use one responsive root header with shared navigation and wallet controls across all pages (Completed).

- **HERO1 — Compact homepage hero** - Responsive hero with a bounded real workflow preview and gradual fade (Completed).

- **FIX-04 — Align page content with the header** - Match outer page containers to the shared header width and gutters (Completed).

- **HOW1 — Homepage “How it works” redesign** - Three static Automatic Savings previews with responsive layout and accessible product copy (Completed).

- **T3 — Homepage featured templates redesign** - Show source-derived compact workflows and remove the homepage FAQ (Completed).

- **CTA1 — Closing homepage CTA redesign** - Centered invitation to the guest builder with violet lighting and decorative workflow fragments (Completed).

- **FTR1 — Homepage footer** - Minimal attribution and owner-confirmed project repository link (Completed).

- **APP1 — App workspace redesign** - Restyle the guest drafts workspace, compact template gallery and complete preview drawer (Completed).

- **TPS1 — Template preview sheet redesign** - Revise the APP1 drawer’s header, numbered requirements, workflow canvas and persistent footer (Completed).

- **EDF1 — Edit Flow redesign** - Guided editor workspace, block and variable controls, spending settings and local preview (Completed).

#### EDF1 owner reference refinement — 2026-12-03

The supplied blank, populated, and picker images clarified the visual target. The editor now uses vertically structured block cards, an emphasized empty trigger, category-grouped picker, expanded guide, and stacked destination policy fields. The existing page container and explicit accessible move/remove controls remain deliberate visual deviations. Post-refinement checks: typecheck, lint, focused renderer/operand tests (7 passed), and diff whitespace check passed; refreshed local editor and picker inspected. Desktop and mobile screenshot files of this final refinement remain to be captured.

- **MF1 — My Flows redesign** - Redesign the deployed workflow list, wallet and registry states, and fee summaries (Completed).

- **WFD1 — Workflow details redesign** - Redesign the public details route, deployed canvas, evidence and owner management (Completed).

- **SEO1 — Search and sharing metadata** - favicon, metadata, indexing and product-based social preview (Completed).

- **DOC1 — README refresh and screenshot gallery** - Put the hosted demo first, add real application screenshots, and explain Omni integration alongside verified proof (Completed).
- **WN1 — Verify and switch wallet networks before transaction prompts** - Check the connected wallet network before reviewed creation, activation, and owner transactions, and resume the reviewed action after a verified switch (Completed).

- **GDP1 — Guided draft preview deployment** - Responsive draft preview, keyboard focus, saved deployment inspection, and executor receipt recovery (Completed).

- **FIX-06 — Recover deployment receipts while the wallet is pending** - Expose receipt recovery during a stalled deployment wallet request and protect the verified attempt from late responses (Completed).
