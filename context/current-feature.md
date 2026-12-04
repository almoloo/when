# Current Feature

## Task DOC1 — README refresh and screenshot gallery

- **Status** Complete; gallery substitution and render verification gap recorded in handoff. **Owner** Codex. **Type** Documentation. **Base** `main`; branch `codex/readme-refresh`.
- **Goal** Give visitors and Buildathon judges a concise introduction to When, a direct link to the hosted demo in the opening, and a clear path from product screenshots to verified Reactive Omni execution.
- **Scope** Open with the [hosted demo](https://when.almoloo.com), the tagline, the Set It and Forget It track, and the testnet scope. Explain the guest builder, editable templates, and wallet activation in a short product section. Include a compact screenshot gallery, a code-backed Reactive Omni section, the existing three-receipt proof, and a short local setup. Preserve the deployment manifest and license. Keep longer operational guidance discoverable from the README through a linked guide if needed.
- **Relationship to prior work** Extends the completed Q1.4 README with the hosted link, screenshots, and a more explicit protocol explanation. The product overview and submission proof still apply.
- **Outside scope** Application UI, contracts, deployment, video production, and on-chain writes.

### Build loop and acceptance

- [ ] **DOC1.1 — Capture the gallery.** Use three actual application views showing the template workspace, a populated editor, and public run history for the recorded testnet workflow. Prefer a fresh capture where the current UI differs from archived evidence. If live history is unavailable, inspect and use the existing live-labeled WFD1 capture against the release manifest. Done when all three repository-relative assets have been visually inspected, use consistent sizing and readable crops, and expose only intentional public testnet data.
- [x] **DOC1.2 — Rewrite the README.** Lead with the demo link. Add the three images in a compact gallery using GitHub-compatible markup, with distinct alt text and short captions. Explain how each Lasna workflow uses Omni’s system contract to subscribe to origin logs, how the system invokes `react(LogRecord)` for block evaluation, how native Cron ticks drive scheduled checks against Lasna timestamps, and how `requestCallbackV_1_0` reaches a dedicated executor. Explain that the executor checks the official destination proxy and the injected Lasna workflow address, and that Run History matches the request to the destination result by execution ID. Keep the primary Base Sepolia → Lasna → Base Sepolia receipts inline. Link the manifest for the verified Cron10 and prefunded Unichain Sepolia proofs. Done when a visitor can see what to try, how it works, and how to verify it without reading the full setup.
- [ ] **DOC1.3 — Verify and prepare for audit.** Inspect the rendered README at desktop and narrow widths, validate repository-relative image paths and anchor links, match the three receipt URLs to the manifest, check Omni claims against the implementation, retry the demo link, and run `git diff --check`. Record any unreachable public link or unverified render in the handoff. Done when the gallery is readable and the claims and proof links have been checked. Use `$audit` for review.

### Files, interfaces and design

- Edit [README.md](../README.md) and add compressed screenshots under `docs/screenshots/`. Add a linked guide only if needed to preserve the detailed setup or operating instructions. The current [release manifest](../contracts/deployments/workflow-v1-release.json) is the evidence source, and [.env.example](../.env.example) is the setup reference.
- Match protocol terminology to the [Omni ABI](../contracts/src/omni/IOmniSystem.sol), [Workflow](../contracts/src/workflow/Workflow.sol), [WorkflowConfig](../contracts/src/workflow/WorkflowConfig.sol), and [ActionExecutor](../contracts/src/workflow/ActionExecutor.sol). Cross-chain payouts use funds already on the destination. A callback request and a completed action have separate evidence.
- Design reference: the real When application and its dark theme. The WFD1 acceptance archive recorded in [handoff.md](handoff.md) contains public detail and live run-history captures. Prefer a guest workspace and a clearly illustrative local editor draft for the other images.
- Data and verification: documentation and image assets only. Use browser and Markdown checks. No application test changes are expected. Separate commit and publication approval applies.

## Task SEO1 — Search and sharing metadata

- **Status** Complete; acceptance and audit passed. **Type** Feature. **Base** `main` at `420afa4`; branch `codex/seo-metadata`.
- **Goal** Give When a recognizable browser icon and accurate, attractive search and link previews for its testnet automation builder.
- **Scope** Brand favicon and platform icons, descriptive titles and descriptions, Open Graph and Twitter cards, a product-based sharing image, canonical URLs, crawler guidance and sitemap where appropriate. Follow the dark When design system and use an actual app screenshot or a branded composition grounded in the real UI. Label illustrative workflow content and avoid suggesting live execution or mainnet support.
- **Route policy for review** Index the public landing page and gallery. Keep browser-local draft URLs and wallet-specific My Flows out of search indexes. Public workflow detail pages are shareable but should use a generic, truthful title and noindex by default to avoid indexing arbitrary addresses and duplicate indexed URLs. No RPC calls or user-specific values in metadata. Confirm policy during review.
- **Origin policy** Use a validated configured public app origin for absolute canonical and image URLs. Do not invent a production domain, trust request host headers, or emit localhost links as production metadata. Document behavior when the public origin is absent or invalid and ensure local development continues to work. Review existing `NEXT_PUBLIC_APP_URL` usage before choosing a shared validation strategy.
- **Outside scope** Hosting, domain purchase, search-console submission, analytics, tracking, paid SEO services, new product pages, dynamic chain reads and changes to wallet, workflow or contract behavior. No claim that metadata guarantees search ranking or social platform cache refresh.

### Build loop and acceptance

- [x] **SEO1.1 — Icon and sharing artwork.** Branded favicon and Apple icon, and a 1200×630 product-based composition, inspected at full and reduced sizes. The artwork labels the example and testnet.
- [x] **SEO1.2 — Metadata and indexing.** Implemented the stated route and origin policies, social tags, icons, robots and sitemap.
- [x] **SEO1.3 — Verification and audit.** Inspect rendered HTML and icon/image HTTP responses for `/`, `/app`, a draft, `/flows`, and a public detail route. Verify robots, sitemap, absolute social image URLs when configured, page-specific index directives, canonical behavior with query strings and both valid and absent/invalid origin configuration. Inspect an actual social-card-sized rendering and browser favicon. Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` and `git diff --check`, with type generation and build sequential. Record actual evidence and any unavailable checks in the handoff, then use `$audit`.

### Files, interfaces and design

- Expected areas: `src/app/layout.tsx`, route layouts or pages, Next.js metadata files, `src/config/site.ts`, public assets and relevant environment documentation. Read the installed Next.js guides for metadata, icons, robots and sitemap before implementation.
- Preserve existing `NEXT_PUBLIC_APP_URL` and wallet metadata behavior unless a compatible validation change is explicitly reviewed. Do not put draft data, addresses, RPC credentials or user-specific content in static metadata or the social image.
- Design reference: [When design system](design-system.md), the existing landing page and shared theme. No external design was requested. Capture or compose the image during implementation and review the resulting artifact.
- Update `context/handoff.md` with review and verification evidence. Commit, push and publication require separate authorization under project instructions.

## Status

## Task FIX-05 — History retry and release records

- **Type** Fix. Owner authorized the audit fixes.
- Retry a thrown history refresh with a fresh refresh, while retrying partial scan errors from their saved cursors. Preserve verified history and recovery behavior.
- Reconcile the editor completion and template count with the recorded handoff. Verify lint, typecheck, tests and build, and record results.

FIX-01 and FIX-02 are complete. Q1.1 through Q1.4 are approved. Q1.5 video publication and DoraHacks submission remain open.

T2 is complete. The owner will handle Q1.5 publication and submission at the end.

DS1 is complete. The owner accepted the recorded verification gaps.

HDR1 is complete with owner-accepted verification gaps.

Use `$feature` to scope the next feature or `$fix` for a targeted change.

## Task WFD1 — Workflow details redesign

- **Status** WFD1 is complete. Acceptance and audit passed.
- **Owner and base** Codex on `codex/workflow-details-redesign` from `main` at `a8d307d`.
- **Related work** I2 shipped the existing details behavior. MF1 redesigned the list and links at `/flows`. EDF1 and TPS1 provide established block and sheet patterns. This is a separate presentation change to the detail route, within the existing product overview.

### Goal and design reference

Make the deployed workflow easy to identify, inspect and manage. The owner-supplied design and screenshot references were used for implementation and removed after review. Apply the [When design system](design-system.md), shared shell, wallet integration and existing primitives.

### Scope and decisions for approval

- Apply the overview, header actions, decorative violet period, helper copy and responsive composition in §§3–5. Use the existing shell width and gutters, 24px column gap, 360px operations column from 1024px and 400px from 1280px. Below 1024px use one column in document order with native section shortcuts and header scroll offsets. Put deployed configuration and history in the main column. Put permissions, network fees, policies and ownership in the operations column.
- Match the recessed canvas with the shared deployed renderer, including branches, exact values, reference labels and narrow wrapping. Scope any renderer styling to deployed mode. Keep the existing run dialog behavior in a 560px desktop side sheet and full-screen mobile view. Use a centered, scrollable review dialog around the existing owner form and recovery state. Include the optional budget bar when comparable values are verified, with an exact text value and a ratio derived by integer arithmetic.
- Keep registry, strict config integrity and receipt correlation authoritative. Distinguish invalid input, unverified membership, initial read error, unsupported decoded config, and a partial read. The current config transport failure and config hash mismatch both throw. For the proposed partial screen, preserve verified membership and summary on a config transport failure through a detail-only view state. Keep hash mismatch an explicit integrity error and prevent use of the config. Local execution can be shown when independently established by the summary, even if the sequence is unavailable. History unsupported by the version gets an explanation rather than a retry that cannot help.
- A manual refresh keeps the last verified snapshot for the same route identity while refreshing and labels it stale if refresh fails. An authoritative membership rejection clears it. Stale data must not authorize owner operations. Keep saved-operation recovery reachable through the existing verification path where applicable. Independent fee cells require best-effort display reads, as the current detail fee reader is all-or-nothing. Reuse existing fee calls and keep the strict reader for transaction preconditions. Request-specific checked bounds require returning the successfully scanned ranges from the existing lookup, which currently returns merged evidence. Preserve its query bounds, matching, pagination and provider behavior. Keep per-chain coverage distinct from targeted lookup coverage.
- Owner rows derive from current eligibility. Where strict preflight decides availability, display the actual reason when known and keep signing behind review and revalidation. The paused and pending images illustrate grouping. Preserve eligible native/token withdrawals, allowance revocation, and pending-only re-enable even when absent from a screenshot. Confirmation remains dependent on the existing verified receipt and readback. The confirmation view and saved recovery must survive overview refresh appropriately.
- Scope is this route and the minimum supporting read/view changes above. Keep contracts, deployment and registry interfaces, RPC allowlist, stored drafts and operations, shared theme/navigation, list, editor and template previews outside the redesign. Maintain existing testnet routes, no live signing or broadcasting during acceptance.

### Build loop and acceptance checklist

Follow the approved project build loop. Review each step as a small working diff and record checked evidence in the task and handoff.

- [x] **WFD1.1 Page shell and overview.** Public direct entry, older indexed links and malformed/repeated index paths preserve membership behavior. Verify header, overview, actual route and lifecycle, request count and UTC time, full address access, chain explorer and clipboard feedback. Cover skeleton, unknown membership, initial read failure and retry, partial config, unsupported config, stale refresh and recovery. Verify real local draft clone, save busy, storage failure, and duplicate prevention.
- [x] **WFD1.2 Deployed canvas.** Shared renderer displays complete supported configuration, actual IDs where meaningful, typed references and both branch states. Compare desktop and mobile references, including deep branches and long values. Verify read-only controls and absence of clone for unsupported or unverified config. Smoke-check editor and template rendering.
- [x] **WFD1.3 History and evidence.** Match request and completed rows, coverage card and three-stage sheet. Exercise scanning, empty checked range, no verified range, partial/unavailable, retry, refresh, load older blocks and local/version-specific empty states. Cover origin receipt verification and retry, matched completion and alerts, unobserved, lookup busy/error/no match and exact verified range. Verify chain links, keyboard close and focus return.
- [x] **WFD1.4 Permissions, funding and policies.** Verify lifecycle, subscription uncertainty, binding, enablement and one-shot separately. Compare fees with known zero, debt, and independent missing fields. Cover local/unbound and unavailable destination states. Verify known-empty and unavailable policies, both funding types, token decimals fallback, exact caps and remaining budget, and bar omission on missing or invalid inputs.
- [x] **WFD1.5 Owner operations and review.** Match grouped action rows and transaction dialog. Verify disconnected, connected non-owner, owner, wallet unavailable and switching states. Check every existing action remains reachable when eligible, including amount/token selection. Exercise ineligible pause/resume as applicable, wrong chain, quote refresh/expiry, signing, decline/cancel, submitted, reverted, uncertain outcome, persisted recovery, confirmed readback and refresh using controlled wallet/RPC data.
- [x] **WFD1.6 Acceptance and audit.** Run the full §14 state matrix and §17 checklist against the implemented app. Cover 320, 390, 640, 768, 1024, 1280 and 1440px, short modal viewports, keyboard focus/return, WCAG AA contrast and document overflow. The standing owner waiver in ai-interaction.md applies to 200% zoom and reduced-motion preference checks. Capture actual desktop/mobile app screenshots, including the loaded page and evidence overlay, and representative loading/error and transaction states. Record scenario, viewport, fixture or real public read, and differences from the references. Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` and `git diff --check`. Run type generation and build sequentially. Document any unrun checks and why, then use `$audit` for review.

### Files, interfaces and data

- Existing server route and Suspense shell in `src/app/flows/[chainId]/[contractAddress]/page.tsx`. Detail rendering, browser persistence and wallet behavior remain client-side in `src/features/flows/`. Read the installed Next.js guide before editing application code.
- Likely presentation changes in `PublicFlow.tsx`, `RunHistory.tsx`, `RunDetails.tsx`, `Permissions.tsx`, `Funding.tsx`, `OwnerControls.tsx`, `owner-controls.tsx` and deployed-only styles in `WorkflowBlocks.tsx`. Reuse Button, existing dialog patterns, chain markers and wallet UI.
- Preserve load-bearing route/index, registered workflow proof, canonical bytes and config hash, execution ID correlation, exact bigint units, client/RPC trust boundaries, owner preflight and saved-operation shape. Any additional detail read fields carry explicit unavailable states. History lookup ranges describe successfully queried blocks only. Keep owner action and receipt verifier inputs strict.
- Extend existing focused coverage for new partial/stale state presentation or lookup range behavior where it catches a regression. Use isolated browser fixtures for owner, storage and error scenarios. Record application screenshot paths and check results in the handoff. No screenshot fixture data in the shipped app.

## Task EDF1 — Edit Flow redesign

- **Status** Complete. The owner confirmed pointer dragging and sticky toolbar, waived remaining screenshot and browser evidence, and authorized completion. The unchecked original checklist below is retained as historical scope, not outstanding work. See the December 3 completion handoff.
- **Owner and base** Codex on `codex/edit-flow-redesign`, from `main` at `1939bb6`.
- **Related work** U1 shipped the original editor. EDF1 revises that editor’s presentation and interaction without reopening U1’s workflow semantics. APP1 and TPS1 govern separate gallery surfaces. HDR1 and DS1 provide the existing header and theme. The project overview already covers this experience.
- **Design reference** [Supplied edit flow design](../../../Downloads/when-edit-flow-design.md), especially the annotated desktop and block schematics, §§3–13 sizing and copy, §§15–17 scenarios and acceptance checklist, and Appendix A’s behavior inventory. Apply the [When design system](design-system.md) and live repository tokens. The attachment supplies layout schematics and dimensions. No rendered image or repository prototype was supplied, so visual comparison will use those schematics and dimensions.

### Goal and scope

Make `/app/[draftId]` a guided workspace. A guest can see what starts the automation, build and reorder the sequence, understand where values come from, and find destination and spending settings. An experienced user can edit every field inline and get to preview directly.

Scope is the editor and its local preview framing. Reuse shared navigation, wallet controls, semantic tokens, shadcn Button and existing dialog primitives. Preserve all 15 blocks, required and optional fields, typed scope, stable IDs, spending policies, storage and recovery, validation and signed deployment behavior. Gallery, template and deployed previews, My Flows, landing, global theme and header, wallet lifecycle, contracts, networks, schema and storage migrations are outside this task.

### Decisions for review

- Approve the supplied workspace composition, title and breadcrumb, sticky toolbar with constrained viewport fallback, responsive settings shortcut, stage labels and end marker, guide variants, contextual copy, informative output strips, and step picker search and category filters. Use §7 descriptions and §11 copy where verified against current behavior. Diagnostic-to-field navigation, interactive output strips and collapsible blocks are deferred.
- Current picker and trigger controls are inline selects. Use the existing Radix dialog dependency for the proposed picker presentation and preserve existing insertion and trigger replacement operations. Keep type and unit compatibility in the existing operand logic.
- The attachment asks to prevent invalid Pause placement during editing. Current draft structure allows it and validation requires Pause to be the final top-level block. Preserve that draft behavior and its existing repair message. Expose actual structural rejections for unavailable positions and depth. Do not invent a stricter editing rule.
- The supplied checklist explicitly requests zoom and reduced-motion checks. Include both for this feature. Use safe isolated browser fixtures for error and transaction UI verification. Leave real signing and broadcasting approval-gated.

### Build loop and acceptance checklist

After owner approval, implement in order with small reviewable diffs. Read applicable installed Next.js guidance before code changes. Audit the result after implementation and follow project approvals for completion.

- [ ] **EDF1.1 — Toolbar and workspace composition.** Align the separate toolbar with the shared header and gutters. Show `All drafts / Edit flow`, the editable flow name and fallback, real save status, and a 44px `Preview flow` action. Offset sticky positioning by the real header height. Use normal scrolling when space is constrained. Frame the workflow at 16px radius with a real recursive block count from 0 to 24 and a 24px column gap. Use a 360px rail from 1280px, a 320px rail from 1024px to 1279px, and one column below 1024px. Keep one instance of the settings form and make the narrow layout shortcut focus and scroll to its heading. Done when guest title edits persist after reload and the toolbar and settings are reachable at every size.
- [ ] **EDF1.2 — Workflow shells and branches.** Use editor-specific shared-renderer slots or styling. Add stage labels, neutral cards, tinted 40px category tiles, stable mono block IDs, inline fields, informative typed output strips and the end marker. Preserve visible labels, required/optional distinctions, error associations and wrapping. Keep Then and Otherwise as vertical ordered regions with compact nesting and explicit empty states. Done when all 15 cards show their actual fields and outputs, a three-level conditional remains usable at 320px, both empty branches remain editable, and external preview consumers retain their presentation.
- [ ] **EDF1.3 — Insertion, pickers and moving.** Use centered plus controls between blocks and labeled end insertion, with position-specific accessible names and 44px targets. Show a roughly 520–560px desktop step dialog and mobile full-width treatment with safe areas, source-derived titles/descriptions, search, All/Logic/Data/Action filters and no-results copy. Use a separate trigger dialog with five choices and no step categories. Keep Add, Replace, Remove, pointer drag and explicit keyboard Move/Move here/Cancel move on existing handlers. Done when nested insertions land in the selected branch, dismissal leaves the draft unchanged and restores focus, and valid, invalid and stale move targets follow existing structure and validation.
- [ ] **EDF1.4 — Magic variables and exact values.** Distinguish unset, earlier output, literal, incompatible and unavailable value states. Show a selected output with source, output name, stable block ID, type and asset context where available. Keep grouped choices and literal fields accessible, with compatible outputs only, clear repair text and wrapping. Done when repeated blocks are distinguishable, branch scope is preserved after moving or removing blocks, and token network/address/decimals and exact amount handling still determine compatibility.
- [ ] **EDF1.5 — Settings and guidance.** Style the rail’s guide, destination and spending controls, and compact testnet workspace note. Show the blank/populated guide variants, contextual hints, empty policy copy and shortcut from missing-policy guidance. Retain all destination and policy values, funding choices, token/recipient/vault fields, caps, vault verification, route diagnostics and the cross-chain prefunding explanation from the attachment. Done when a guest can configure or remove either policy type, destination changes still clear network-bound addresses, all four policies remain usable on mobile, and a cross-chain flow accurately describes where funds are held.
- [ ] **EDF1.6 — Recovery and local preview.** Apply the proposed opening and open-error layouts, real saved/saving status, and save recovery banners. Preserve retry, copy and conflict reload actions, retained edits, disabled/busy states and copy failure feedback. Frame preview with `Back to editing`, real title, Testnet only, local status and diagnostics, complete shared read-only workflow and existing deployment review. Done when valid/invalid configs, vault warning, missing/disconnected wallet, review, fee, preflight, pending/unknown receipt and recovery paths remain reachable under existing conditions. Retain the deployment components and their real evidence and signing guards.
- [ ] **EDF1.7 — Browser evidence.** Exercise blank and real template drafts for Savings, Large Transaction Monitor and Cross-chain Payment. Cover Scheduled Trigger, Contract Event with ordered/indexed fields and filters, other trigger/action types, nested branches, repeated outputs, invalid references, limits, destination changes, preview and storage recovery. Verify keyboard picker and move paths, focus and announcements, touch targets, contrast, long values, short viewports, 200% zoom and reduced motion. Check 320, 390, 640, 768, 1024, 1280 and 1440px. Save desktop and mobile screenshots covering blank, conditional, cross-chain, move and save conflict states. Check shared template and deployed renderers for regressions. Use labeled fixtures where browser states require them, and record any paths requiring wallet or network evidence separately.
- [ ] **EDF1.8 — Repository gates and audit.** Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` and `git diff --check`. Run type generation and production build sequentially. Review the diff against the design, editor behavior and scope. Record actual results, screenshot paths, deviations and limitations in the handoff. Leave checkboxes open where evidence is missing.

### Files, interfaces and data

- Keep route composition at `src/app/app/[draftId]/page.tsx` and editor UI under `src/features/editor/`. The server route continues to resolve the draft ID. The editor keeps browser storage, interaction, preview state and wallet review in their existing client boundaries. Keep any layout adjustments scoped to the editor route.
- Reuse `DraftEditor`, `EditorStructure`, `DestinationFields`, `TriggerFields`, `StepFields`, `ActionFields`, `OperandField` and `PointerSorting`. Use existing shadcn Button, Radix Dialog, semantic color/tint roles, Geist and compatible installed Lucide exports. Inspect the active sizing and contrast of the shared primitives.
- `WorkflowBlocks` retains editor and preview rendering. Any new slots or presentation options are opt-in for the editor or its local preview. Preserve ordering, branch labels and scope registration. Use the shared catalog, compiler, structural operations, draft-policy operations and configured testnets as the sources of truth.
- `DraftContent`, `DraftRecord`, revision-aware storage, value and reference formats, validation, routes, ABI and deployment inputs are load-bearing. Preserve the existing `DeploymentReview` and connected recovery components. No new dependencies, runtime data, network calls or production mock paths.

## Task TPS1 — Template preview sheet redesign

- **Status** Completed; owner accepted the remaining verification gaps and reported a successful Turbopack build.
- **Owner and base** Codex on `codex/template-preview-sheet` from `main` at `0687be2`.
- **Related work** Revises the completed APP1.3 drawer presentation. The approved product overview still covers this guest flow.
- **Design reference** [Supplied preview sheet design](../../../Downloads/when-template-preview-sheet-design.md), particularly §§3–11 and §16, and the [When design system](design-system.md). The attachment supplies an annotated layout schematic, dimensions and copy. Its referenced inline concept was not included as a separate rendered image.

### Goal and scope

Help a guest understand a template’s purpose, networks, setup requirements and complete workflow before using it. Update only the modal opened from the `/app` gallery. Preserve the gallery cards and entry points, editor, workspace drafts, shared header, wallet integration, global theme, shared renderer, catalog content, release data and draft behavior.

### Build loop and acceptance checklist

After owner approval, use `$implement` in the order below and review the result with `$audit` before completion. Read applicable installed Next.js guidance before editing.

- [ ] **TPS1.1 — Sheet and header.** Keep the native dialog and accessible title/summary. Use a 560px full-height right sheet from 640px, full-screen below, 60% scrim with subtle blur, a muted 11px `TEMPLATE PREVIEW` eyebrow and a separate visible `Close` button with an X and a 44px minimum target. Reuse the gallery icon/tone for the 48px desktop and 40px mobile tiles. Use the specified 26px/22px title, 14px summary and wrapping 12px network row with `Testnet`. Deduplicate same-network names and expose trigger/action roles for distinct networks. Use the configured `Reactive Lasna` label. Done when the long title wraps clear of Close and both cross-network routes are correct and accessible.
- [ ] **TPS1.2 — Requirements and workflow.** Under `What you’ll need`, show complete verbatim requirements in a semantic ordered list, with muted mono `01`, `02`, `03` markers, 12px row padding and quiet internal dividers. Group release-backed Savings setup under `Setup addresses` only when entries exist, preserving read-only access and selection of complete wrapping values. Add the proposed Cross-chain Payment clarification `The callback requests a destination action. It does not bridge tokens.` and workflow helper `Required parameters are configured in the editor.` as part of this reviewable copy. Separate `Workflow` with a divider and frame the unchanged `WorkflowBlocks mode="preview"` in a recessed 12px-radius canvas, with 16px desktop padding and 12px or less on mobile. Omit the optional `End of workflow` label. Done when no copy, field, branch, reference or meaningful missing/optional state is clipped, collapsed or substituted, including at 320px.
- [ ] **TPS1.3 — Footer, scrolling and state.** Put the full-width 48px shared primary `Use Template` action above the centered helper `Creates an editable draft in your browser.` Use a decorative trailing arrow when idle, a disabled `Creating draft…` button with a reduced-motion-safe spinner when busy, and the exact `The draft could not be saved. Try again.` alert above the action on failure. Preserve the save guard, disabled dismissal while creating, and keyboard retry with selection and scroll intact. Keep header/footer persistent in the flex layout while the body scrolls. Use responsive 24px/16px gutters, mobile safe-area padding, viewport-height fallback, and whole-dialog scrolling when the header/footer leave too little body space. Done when Close and the action are reachable in normal, short and zoomed layouts, including the error state.
- [ ] **TPS1.4 — Browser evidence.** Verify all eight named openers, fresh scroll on reopening the same or another template, no draft on open/close, idle Close and Escape, inert backdrop without dismissal, keyboard focus trap and return to the exact opener. Verify signed-out Use Template saves a distinct editable draft and navigates to its editor. In an isolated browser, exercise delayed/rejected saving, duplicate submission prevention, busy dismissal guards, a single announced failure, preserved scroll/selection and successful in-place retry. Follow the design’s §16 data matrix, including Savings setup present/absent, both distinct network pairs, the monitor’s empty branch and the splitter’s two transfers. Review 320, 390, 640, 768, 1024, 1280 and 1440px, short heights, 200% zoom, reduced motion, safe areas, accessible names, touch targets, wrapping, focus and rendered AA contrast. Save desktop/mobile screenshots plus cross-chain, scrolled long flow, busy and save-error views. Record any simulated states and any checks or deviations still open.
- [ ] **TPS1.5 — Repository validation and audit.** Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` and `git diff --check`, with type generation and build sequential. Record actual results, screenshot paths and deviations in the handoff. Review the diff against the design and confirm the sheet-only scope before requesting any completion authorization.

### Files, interfaces and data

- Keep runtime work within the preview in `src/features/templates/TemplateGallery.tsx` and small sheet-local files if needed. Keep the existing client boundary, native dialog, opener and scroll refs, selection and save handling. Use the existing shadcn Button, semantic theme tokens and installed Lucide. No new dependency or parallel modal implementation.
- `templateCatalog` and existing presentation metadata govern identity, networks, content and drafts. `WorkflowBlocks` receives the original selected draft in `preview` mode. Existing `createDraft` and `/app/[draftId]` navigation are load-bearing. Persisted shapes, routes, APIs and contracts stay outside this task.
- The design’s JSX and CSS are examples. Use the repository’s actual APIs and tokens. Test with local browser data and isolated fixtures. This sheet changes no on-chain behavior.

## Task APP1 — App workspace redesign

- **Status** Completed; owner accepted the remaining verification limits.
- **Owner / base** Codex after approval, from `main` at `4b19031`. Proposed branch `codex/app-workspace-redesign`.
- **Design reference** [Supplied app-page design, with annotated desktop, card and drawer schematics](../../../Downloads/when-app-page-design.md) and [When design system](design-system.md). Use the supplied measurements and copy tables as the visual target. The original handoff supplies schematics and measurements without a rendered mockup. Illustrative JSX is guidance. Live catalog and current behavior govern data and interactions.

### Goal and scope

Make `/app` easier to scan and use as a guest. Add the workspace intro, visually organize Drafts and Templates, show compact template summaries, and reserve complete requirements and workflow details for the preview drawer. This fits the existing project overview. U1 and T2 shipped the guest gallery and catalog, T3 redesigned the homepage feature, and HDR1 delivered the header. APP1 covers the distinct workspace presentation and uses those existing implementations.

Keep the shared header and wallet integration, guest draft creation and opening, existing statuses and error copy, routes, and template cloning. Editor, My Flows, homepage, shared theme and renderer, contracts, workflow defaults, catalog semantics, release config, and browser storage schema are outside the change. Search, filters, delete actions and extra workflow metadata remain outside scope.

### Build loop and acceptance checklist

Review this spec and its proposed copy first. After approval, implement in order with small reviewable diffs, then audit and obtain authorization for completion steps as required by the project.

- [x] **APP1.1 — Workspace and drafts.** Keep one shared header, active App link, mobile navigation and real wallet control. Add a single workspace h1 (“Let's make it happen.”), violet period, “YOUR WORKSPACE” eyebrow and supplied supporting copy. Place Drafts then Templates as h2s. Preserve `/app#templates-title` and offset it for the sticky header. Match shared gutters, 24/40px top spacing and the supplied responsive type scale. Render the compact dashed empty panel, real draft links with file icons, wrapping titles and preserved fallback/order. Shared 44px Start Blank and Retry controls preserve blank creation, loading, empty, open error and retry, busy/failure, and unreadable-retained behavior. Guest creates, opens and restores real local drafts after reload.
- [x] **APP1.2 — Compact template gallery.** Use the exact source titles, summaries and order for all eight templates, live catalog count, supplied subtitle, Testnet only label and guest footnote. Use 1/2/3 columns at base/`sm`/`lg`, 12px card radius, 16–20px body padding, semantic raised surfaces, 40px tinted category tile with 20px Lucide icon, 18px title and full 14px description. Apply the eight category/icon mappings in §9 of the supplied design. Show an inset two-row When/Does summary and wrapping real networks. Preserve declared conditional language, show Base Sepolia → Unichain Sepolia and Reactive Lasna → Base Sepolia, and represent Revenue Splitter’s two transfers and One-Time Reward’s pause. Cards stretch within each row with aligned footers and one named 44px Preview template button each. No truncation or full workflow thumbnail. Test the mapping against real catalog drafts, including nested branches and both network pairs.
- [x] **APP1.3 — Preview drawer.** Restyle the existing native dialog as a full-height right drawer (520px target desktop, full width mobile), with ~60% scrim, visible Close, fixed header/footer within the drawer, independently scrolling body, mobile safe-area spacing and short-viewport fallback. Use the supplied eyebrow, exact title/summary, network/Testnet row, What you’ll need panel, release-backed setup fields where present, and Workflow heading with the complete existing `WorkflowBlocks` preview. Show all parameters, required indicators and branches. The footer has the supplied helper and one full-width Use Template button. For all eight cards confirm correct preview and fresh scroll position, Close and Escape when idle, focus trap and return to the exact opener. Preserve current backdrop behavior (outside clicks leave the native dialog open), all busy dismissal guards, single submission, failure announcement and in-place retry. Using a template as a guest creates a distinct editable draft and navigates to its editor. Opening or closing without Use Template creates nothing.
- [x] **APP1.4 — Verification and handoff.** Exercise the normal guest journey, long content, keyboard and visible focus, announcements, 44px targets, WCAG AA contrast, modal breakpoint/short viewport behavior and guest-safe error recovery. Check shared wallet loading/unavailable/connect/connected/disconnect and network menu behavior with available wallet configuration, and record any paths requiring live wallet interaction that could not be exercised. Inspect 320, 390, 640, 768, 1024, 1280 and 1440px with attention to wrapping and horizontal overflow. Capture saved mobile, tablet and desktop screenshots for representative empty, populated, error and preview states, using isolated browser profiles and labeled test fixtures where needed. Verify 200% zoom and reduced-motion behavior because this feature’s supplied checklist calls for them despite the general standing waiver. Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` and `git diff --check`. Run type generation and the production build sequentially so they do not contend for Next output. Record command results, screenshots, deviations, blockers and any unchecked acceptance criteria in the handoff, then audit the diff against the design and scope.

### Files, interfaces and data

- Page composition and spacing live in `src/app/app/page.tsx` and, if needed, `src/app/app/layout.tsx`. Draft styling and state display stay in `src/features/editor/DraftList.tsx`. Gallery, optional page-local presentation helpers, cards and drawer live under `src/features/templates/`. Keep page composition server-rendered where it already is and browser storage, interaction and modal handling in the existing client boundaries.
- Reuse the shared shadcn Button, semantic color and tint roles, Geist and installed Lucide. Use installed Next.js docs before editing Next code. Keep reduced-motion overrides local and maintain keyboard focus, semantics and the existing status/alert roles. Review actual contrast against composed surfaces.
- `templateCatalog` remains the source of order, titles, summaries, requirements and actual draft payloads. Scope new stable-ID metadata to category/icon and any supported condensed action wording. Get real block and network labels from the existing catalogs/config where practical, including the scheduled origin. Keep the existing storage and clone handlers and `WorkflowBlocks mode="preview"`. No persisted fields, new network calls, schema, ABI, permissions, routes, or renderer contract changes.
- The spec preserves the actual native dialog interaction and uses the configured “Reactive Lasna” label from the network registry. Those two details take precedence over ambiguous backdrop wording and the short “Lasna” example in the attachment. No visual or behavior verification has run at this planning gate.

## Task FTR1 — Homepage footer

- **Status** Completed; verification limits recorded below.
- **Owner / base** Codex after approval, from `main`.
- **Design reference** [Supplied footer handoff and layout schematics](../../../Downloads/when-footer-design.md) and [When design system](design-system.md). This is an original design specified by the supplied schematic and measurements.

### Goal and scope

Add a minimal semantic footer immediately after the homepage CTA. Show “Developed by” with only `almoloo` linked to `https://github.com/almoloo`, and link GitHub to the owner-confirmed repository `https://github.com/almoloo/when`. Keep the existing CTA, other sections, shared theme and navigation unchanged.

### Build loop

After review, use `$implement` in small steps and read the installed Next.js guidance before editing. Review the rendered result and record evidence before `$audit`.

- [x] **FTR1.1 — Footer and links.** Added the homepage-only semantic footer and owner-confirmed links with GitHub-first DOM order and desktop row reversal. The installed Lucide version does not export a GitHub mark, so a decorative inline SVG replaces that icon; the external arrow is Lucide.
- [x] **FTR1.2 — Acceptance evidence.** Inspected desktop and 320px screenshots, confirmed no overflow at either width, correct ordering, 44px-high links, author keyboard focus, link destinations and decorative icon semantics. Rendered text colors against the background calculate to 7.76:1 muted and 19.06:1 foreground; hover and focus token contrast is 7.31:1. Actual 200% zoom, reduced-motion emulation, repository link focus and saved screenshots were not verified; screenshots were inspected in the browser. Reduced-motion CSS and matching focus styles are present.
- [x] **FTR1.3 — Validation.** `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build` passed; 152 Vitest and 85 Foundry tests passed, with 13 optional fork tests skipped. Typecheck and build ran sequentially. `git diff --check` passed.

**Audit:** Reviewed the current feature against `main` merge base `8492edcc47a611c113467ce300f20a671a35850f`, including the homepage, theme tokens, design system, spec and verification evidence. No actionable findings. The browser verification limits above remain.

### Files, interfaces and data

Mount in `src/app/page.tsx`, with a small component in `src/components/layout/` if helpful. Use existing Geist Sans, `border`, `background`, `foreground`, `muted-foreground`, `primary-hover` and focus tokens. Keep desktop minimum height 80px, 16px/24px gutters, 14px type, and 20px mobile / 16px desktop vertical padding. There is no state, storage, API, contract or dependency change.

### Scope and notes

No additional navigation, branding, social links, wallet controls or copyright. Honor reduced motion and preserve natural keyboard order, visible focus, adequate contrast and practical 44px targets. The current owner preference waives 200% zoom and reduced-motion *verification*, but the supplied footer checklist explicitly requests zoom verification for this task, so attempt it. Do not commit or merge without explicit authorization.

## Task CTA1 — Closing homepage CTA redesign

- **Status** Completed with owner-accepted verification limits.
- **Owner / base** Codex after approval, from the approved homepage baseline.
- **Related work** Revises the closing panel from T1b. T3 addresses the preceding featured templates section. This revision fits the existing product overview.
- **Design reference** [Supplied design handoff and composition schematic](../../../Downloads/when-final-cta-design.md), especially §§3–10 and 13, and the [When design system](design-system.md). The schematic and CSS targets are the visual reference supplied for this original design.

### Goal and scope

Give visitors one clear invitation to open the builder after the featured templates. Preserve the existing homepage container, gutters, position and `build-your-flow` heading ID. Limit runtime changes to the closing panel and section-local files. Preserve the shared theme and primitives, neighboring sections, navigation, templates, wallet and deployment behavior.

### Build loop

Use the approved spec with `$implement`, one reviewable step at a time. Read the relevant installed Next.js guide before editing. Inspect the result in the running app and record acceptance evidence and deviations before audit.

- [x] **CTA1.1 — Content and link.** Render centered `when.`, “Ready when you are.”, “Start with a template or turn your own idea into an on-chain automation.”, “Open builder” with an aria-hidden Lucide ArrowRight, and “No wallet needed to start · Testnet only”. Reuse the established wordmark styling as static text and the shared primary Button with Next.js Link. Done when the section has one named link to `/app`, signed-out activation reaches the builder, and the H2 reads as one sentence with a violet period and the wide-screen split “Ready when” / “you are.”
- [x] **CTA1.2 — Panel and lighting.** Align to the existing shell. Use a dark raised surface, subtle top border highlight, stronger upper and softer lower radial lighting, and an 18px dotted canvas masked away from the copy. Match the brief’s nominal desktop/mobile dimensions (420px desktop minimum, approximately 340px content-driven mobile, 24/16px radii, 80/48px preceding gap). Use Geist Sans, 72px desktop and approximately 44px mobile heading, 420px maximum description measure, and a 48px primary link. Count surrounding spacing once. Done when the panel reflows naturally and decorative clipping leaves content and focus visible.
- [x] **CTA1.3 — Workflow fragments.** Verify labels against the catalog and reuse category styling and icons where practical. Show Token Received → Get Event Data → Calculate → Deposit to Vault on the left and Scheduled Trigger → Transfer Token on the right, with vertical connectors. Use static compact markup, category tints and neutral cards. Rotate whole stacks at the periphery and fade toward the center. Reduce or offset decorations at tablet widths and hide below 768px or if masking is unavailable. Done when no decoration intersects the content, shows invented run data or exposes any pointer, focus or accessibility targets.
- [x] **CTA1.4 — Acceptance evidence.** Inspect the final page at 320px, representative mobile, tablet and desktop widths. Capture desktop and mobile screenshots. Check heading and reading order, visible unclipped focus, keyboard navigation to the guest builder, rendered AA contrast including button states and muted text, link target size and absence of overlap or horizontal overflow. Compare the diff against the CTA boundary and record any departures from the handoff or unavailable checks.

**Evidence.** The owner ran the default Turbopack production build successfully. The resulting production page rendered the CTA at 1280px and 390px without horizontal overflow, and its link reached `/app` signed out. The owner waived 200% zoom and reduced-motion verification. Desktop and mobile captures were inspected in the browser but are not saved as files. See [handoff](handoff.md#december-2--cta1-production-build-verified) for the full verification record.

### Files, interfaces and data

Replace the existing section mount in `src/app/page.tsx`. If useful, colocate a server component and CSS module in `src/components/landing/`. Existing Button, catalog, icons and semantic tokens are inputs. Preserve the public route `/app` and section ID. The decorations carry no runtime data, and there are no client state, persistence, dependency, API or contract changes.

### Validation and implementation notes

Run `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build` as configured. Sequence generated Next.js types and build to avoid competing writes. Capture screenshots from the actual rendered app and report commands, results, viewport sizes and deviations. Favor a static, quieter layout if effects impair legibility. Keep visual adjustments local and use the paired primary foreground token.

## Task T3 — Homepage featured templates redesign

- **Status** Completed with owner-accepted verification gaps.
- **Owner / base** Codex after approval, from `main`.
- **Related work** Revises the featured cards within completed T1b. HOW1 and HERO1 remain separate. Existing product architecture and catalog scope cover this revision.
- **Design reference** [Owner-supplied design brief and desktop schematic](../../../Downloads/when-template-section-design.md), especially sections 4–12 and 15, interpreted through the [When design system](design-system.md).

### Goal and scope

Show three real, configurable starting points in a curated template library on `/`. Keep its divider, gutters and `landing-templates` heading ID. The section follows How it works and leads into the existing closing CTA. Remove the homepage FAQ and its private copy as directly requested. That removal supersedes the attached brief's FAQ placement and preservation instructions. On approval, remove only `FAQ and CTA` in the landing route description in [project overview](project-overview.md), replacing it with `and CTA` and adjusting the list punctuation.

Change `src/app/page.tsx` and, if useful, add a section-local server component and CSS module under `src/components/landing/`. Preserve header, hero, How it works, closing CTA, shared theme, gallery and template definitions. No dependencies, client state, API, schema, persistence, wallet or contract changes.

### Decisions for approval

- Use the exact proposed section heading, eyebrow, supporting copy, card summaries, category labels and footer notes from brief §4. Use **Customize your flow before activation** and **No wallet needed to explore**, which describe the guest experience without implying every template parameter is editable.
- Use the shared outline `Button` composed with a Next.js link to `/app#templates-title`. The current shared UI folder exposes Button. Compose cards, labels and separators locally with semantic tokens. Use the existing Lucide outlined icon family.
- Read titles and order from `priorityTemplates`. Key any section-only summaries and category metadata by stable template ID. Resolve networks from the actual drafts via the chain registry. Keep both names for the cross-chain route, visible Testnet labels and the approved caveats.
- Derive the compact preview from real draft nodes and `blockCatalog`. The shared renderer has full preview mode, so use a section-local thumbnail projection for the three-block design. View models stay private to the section.
- Savings shows Token Received → Calculate → Deposit to Vault, marking the omitted Get Event Data and the direct final connection. Monitor shows Token Sent → Compare Values → Create Alert. Payment shows Token Received → Compare Values → Transfer Token. Mark omitted steps and explicitly label the monitor and payment actions as conditional. Show no invented values or execution state.

### Build and verification

- [x] **Shell and FAQ removal.** Read the relevant installed Next.js guide first. Put the approved heading and outline CTA above the three cards, with a violet period and CTA on the right at desktop. Remove the homepage FAQ markup and unused copy. Verify section placement, anchor and guest gallery navigation.
- [x] **Cards and previews.** Build the brief's three zones: category icon and description, subtle dotted inset with three readable blocks, and network footer. Use green, violet and blue card accents respectively and preserve independent block category colors. Keep cards noninteractive, align insets and footers on desktop, and allow content to grow. Verify real labels, omission markers, conditional notes, full network names and footer caveats against the templates.
- [x] **Visual and browser review (owner accepted gaps).** Follow the sizing and typography targets in brief §6. Check one column below 1024px and three at sufficient desktop width. Inspect 320, 375, 640, 768, 1024, 1280 and 1440px and actual 200% zoom. Verify no overflow or clipping, readable contrast, logical reading order, visible focus, meaningful preview labels and reduced motion. Capture desktop and mobile screenshots. Exercise signed-out CTA, gallery preview, dismissal and local draft creation, and review existing save-error behavior.
- [x] **Repository checks and audit (owner accepted gaps).** Run `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build`, keeping type generation and build sequential. Audit the scoped diff against all brief §15 acceptance criteria with the approved FAQ exception. Record actual results, screenshots, deviations and verification gaps in the handoff. Follow project approval gates for completion, commit and merge.

## Task HOW1 — Homepage “How it works” redesign

- **Status** Completed with owner-accepted verification gaps.
- **Owner / base** Codex after spec approval, from `main`.
- **Dependencies** T1b landing layout, DS1 design tokens and the Automatic Savings template. This is a new revision to one section of the completed T1b page. HERO1, FIX-04 and the outstanding Q1 submission work retain their scope.

### Goal and design reference

Replace the three text steps with a product walkthrough for one Automatic Savings example. Follow the [supplied design brief and inline composition schematic](../../../Downloads/when-how-it-works-design.md), especially sections 3–10 and the acceptance checklist in section 16. Use the [When design system](design-system.md) and actual product UI to resolve component details. This is a new composition using the supplied schematic, with no separate pixel reference supplied.

The brief calls the existing page container `max-w-6xl`. The current page uses `max-w-7xl`. Preserve the current container and gutters per FIX-04 and the owner's section-only requirement.

### Scope, files and interfaces

Replace only the existing section and its private step copy in `src/app/page.tsx`. Colocate section-specific components and CSS if helpful. Preserve the `how-it-works` anchor and its position between hero and templates. Keep the hero, header, neighboring sections, global theme, template defaults, wallet integration and shared product behavior outside the change.

Render on the server with static HTML and CSS. Reuse semantic tokens, existing shadcn styles where suitable, Geist and Lucide. Use the block catalog and original Automatic Savings template as read-only sources. The shared renderer exposes preview mode but no compact mode. Prefer it if all four blocks fit legibly, or use a section-local compact projection derived from the same draft and catalog. Use illustrative 10% text only in this section. No changes to draft shape, contracts, routing or persisted data, and no wallet, network or transaction side effects.

### Build loop and acceptance checklist

Implement in order and review each diff before moving on. Use the brief's exact copy and keep the acceptance items open until verified.

- [x] **Section shell and copy.** Preserve placement and anchor, add the centered eyebrow, H2 with only “automation.” accented, subtitle and ordered three-card layout with H3 step titles. Add the exact Reactive Omni panel and visible 10% disclosure. Target 48px mobile and 80px desktop section padding, 16px gaps and card radii, 20px mobile and 24px desktop copy padding, and typography per the brief. Verify neighboring layout remains intact.
- [x] **Trigger selection and activation review.** Match a coherent product window style. Show static search and a visibly selected Token Received row alongside Token Sent and Scheduled Trigger. Show the Automatic Savings activation preview with Base Sepolia, Testnet, token permissions, funding review and the labelled illustrative control. Verify keyboard focus skips the preview UI and the content reports review requirements without fabricated results.
- [x] **Automatic Savings workflow.** Show Token Received → Get Event Data → Calculate → Deposit to Vault with readable labels, category colors and vertical connectors. Confirm the illustrative value is disclosed and template defaults are unchanged. Provide accessible text for meaningful preview details and record the renderer choice.
- [ ] **Visual and accessibility review.** Align preview dividers and equal desktop card heights. Target 280px preview height and let content grow if needed. Add subtle masked dots and violet/blue/violet glows locally. Static effects satisfy the motion brief. Check 320, 375, 768, 1024 and 1440px plus actual 200% zoom, reduced motion, WCAG AA text contrast, reading order and tab order. Capture representative mobile and desktop screenshots. Verify all four workflow blocks remain visible and no page-wide overflow occurs. Use one column below desktop if needed for legibility.
- [ ] **Repository gates and scope review.** Run `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build`, keeping type generation and build sequential. Inspect the final diff and record actual results, skipped checks, screenshots, deviations and renderer choice in the handoff.

## Task FIX-04 — Align page content with the header

- **Type** Fix
- **Status** Completed with loaded nested-route verification outstanding.
- **Owner / worktree** Codex after owner approval.

### Problem

The shared header uses a centered `max-w-7xl` container with `px-4 md:px-6`. The homepage uses `max-w-6xl` with different gutters, and the `/app` and `/flows` layouts use `max-w-4xl`. Their outer content edges therefore do not align with the header across viewport widths.

### Fix and scope

Use the header's existing centered width and responsive horizontal padding for the outer main containers in `src/app/page.tsx`, `src/app/app/layout.tsx`, and `src/app/flows/layout.tsx`. This covers Home, the gallery, draft editor, My Flows and flow details. Keep the header itself and each page's vertical spacing, content, functionality and intentionally narrower inner text or controls unchanged. Preserve responsive stacking and the compact hero's bounded workflow fade. No shared theme, data, wallet or contract changes.

### Build and verification

- [ ] **Align outer containers.** Apply `mx-auto w-full max-w-7xl px-4 md:px-6` to the three existing main containers while retaining their vertical padding. Done when their content edges match the header container's padded edges at mobile, tablet and desktop widths, including pages nested under both layouts.
- [ ] **Verify and review.** Inspect the five routes at 320, 768 and 1440px where route data is available, comparing left and right container edges with the header and checking no horizontal overflow, overlap, clipped controls or hero fade regression. Exercise guest builder navigation and relevant wallet-gated or public read-only states without signing. Record inaccessible data-dependent states as gaps. Run `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build` sequentially where generated files may conflict. Record actual results and representative screenshots in the handoff.

## Task HERO1 — Compact homepage hero

- **Status** Completed with owner-accepted verification gaps recorded below.
- **Owner / worktree** Codex after spec approval. Scoped from `main`.
- **Dependencies** T1b public landing page and the existing When design system. This revises only the hero within the completed T1b landing page. Q1 and HDR1 retain their existing scope.

### Goal and design reference

Introduce When and its guest builder in a compact, dark hero that shows the start of the actual Large Transaction Monitor workflow. Use the owner-supplied [Compact Flow design brief and desktop schematic](../../../Downloads/when-hero-design.md) and the [When design system](design-system.md). The schematic supplies the composition and the actual renderer governs block dimensions and fields. The overview's existing public landing scope covers this revision.

### Scope, files and interfaces

- Edit the hero in `src/app/page.tsx` and add a colocated hero CSS module if needed for masking and fallback styles. Keep the existing centered container and preserve the spacing of subsequent sections when accounting for its existing top padding.
- Keep the existing `siteConfig.tagline`, shared Button and Link to `/app`, `largeTransactionMonitor` title, summary and draft, and `WorkflowBlocks mode="preview"`. Keep metadata, root header, shared components, global theme, template definitions, wallet integration and remaining homepage sections out of the diff. No stored data, API or contract changes. Keep the hero server-rendered.
- Use semantic dark theme tokens, Geist, the existing right arrow and a decorative Lucide activity icon. Use a restrained primary-token radial glow. Omit the optional dots so the preview remains the visual focus.

### Build loop and acceptance checklist

Implement in order, review each small diff, and record measured evidence in this task and the handoff.

- [x] **Composition and copy.** Place copy first in a stack below 1024px and vertically center it in a roughly 48:52 grid with a 64px gap at desktop. Target 32/40/48px vertical padding at mobile/tablet/desktop, counting existing wrapper spacing once. Measure roughly 480–520px at wide desktop excluding the header, with room for wrapping and zoom. Derive the exact headline from `siteConfig.tagline`, keeping accessible spacing, a violet final phrase, and the three intended wide-screen lines. Allow natural wraps on narrow screens and for a changed tagline. Preserve supporting copy and testnet disclosure, add “ON-CHAIN AUTOMATION / TESTNET” and “No wallet needed to start building.” Keep one 48px hero CTA, and verify keyboard activation opens `/app` as a guest.
- [x] **Preview and fade.** Add a raised card, strong neutral border, 16px mobile and roughly 20px desktop corners, the real template title and summary, and the “Example flow” label. Show the real preview at native scale in a 300/360/420px clipped viewport at mobile/tablet/desktop. Mask the viewport so the border, blocks and connectors fade to transparent without a scrollbar, abrupt edge or visible bottom border. Keep the glow outside the mask. Verify the heading, summary and trigger remain legible, with truthful Required indicators on visible fields. Tune the opaque stop against the rendered preview. Provide a hero-local page-background gradient fallback if masking is unavailable. Use no animated fade or live status.
- [ ] **Accessibility.** Verify one logical H1, a visible keyboard focus state on the CTA, and zero focus stops in the clipped renderer. Give assistive technology the full Token Sent → Get Event Data → Compare Values → If/Otherwise sequence, including Cooldown and Create Alert in Then, the empty Otherwise branch, and the template’s required parameters. Keep the visual-only workflow subtree out of the accessibility tree and expose the preview heading and summary once. Check actual composited contrast, reading order, reduced motion and 200% zoom.
- [ ] **Rendered review and repository gates.** Capture representative desktop/mobile evidence and check 320, 375, 768, 1024 and 1440px for overflow, overlap, height and fade. Check current Chromium, Firefox and Safari where available and record browser gaps. Run `pnpm lint`, `pnpm typecheck`, `pnpm test` (Vitest and Foundry), and `pnpm build`, with type generation and build sequential to avoid shared output conflicts. Review the diff for scope and report actual results, deviations and blockers.

### Review notes

The owner supplied a successful Turbopack production build. Lint, typecheck and tests passed in the implementation session. Firefox and Safari desktop rendering and Firefox at 200% zoom were inspected. The CTA focus ring and text contrast were checked. Reduced-motion preference emulation and a full cross-browser breakpoint matrix remain unverified.

The complete accessible sequence is an explicit requirement because the mask intentionally conceals lower steps. Height checks distinguish the main wrapper's existing top spacing from hero padding, and visual checks take precedence over forcing a fixed count of visible blocks.

## Task HDR1 — Shared application header

- **Type** Feature
- **Status** Completed with owner-accepted verification gaps. Implementation and review evidence are recorded in the handoff.
- **Dependencies** T1b landing navigation, I1 wallet integration, FIX-03 wallet hydration and DS1 dark theme
- **Owner / worktree** Codex after owner approval. Scoped from `main` at `1eefd6a`.

### Goal and scope

Render one persistent header from the Next.js root layout on Home, App, draft editor, My Flows, and flow details. Keep Home and the draft builder accessible without a wallet, and preserve the existing My Flows wallet gate. Remove the landing header and the two nested header mounts while retaining each route’s main content wrapper, spacing, CTAs and footer. Scope wallet changes to the header control and its existing session integration. Route handlers, draft storage, deployment, RPC, contracts, and public flow discovery keep their existing behavior.

T1b introduced the landing navigation and DS1 styled the existing headers. HDR1 covers the shared layout and its interactions. The handoff mentions an HDR1 draft, but the current task board, history and available branches contain no earlier HDR1 spec. This feature fits the existing route and wallet architecture.

### Design reference

Use the supplied `when-header-design.md` wireframes and acceptance checklist with the [When design system](design-system.md). The desktop reference puts `when.` at left and groups Home, App, My Flows, separator and wallet at right. The mobile reference puts `when.` at left and groups wallet and hamburger at right. The connected menu contains the account identity, current network and disconnect action, in that order. Use the existing Geist fonts and shared semantic tokens, including the dark foreground paired with violet primary fill. Keep any header-specific styling local.

### Layout and wallet contracts

| Area | Behavior |
|---|---|
| Root layout | Mount the header once alongside the existing wallet bootstrap. Use Next.js links and one route list for both navigation surfaces. Match `/` exactly and match `/app` and `/flows` on segment boundaries. Set `aria-current="page"` for the active section. |
| Responsive shell | Sticky top placement, solid near-black background and thin bottom border. Use a 1280px maximum content width, 72px total height and 24px side padding on desktop, with 24px gaps between nav, decorative separator and wallet. Use 64px height, 16px side padding, 8px control gap and 44px touch targets on mobile. Start the desktop layout at 768px and verify it fits. Use a right-side shadcn Sheet that closes on navigation, including selection of the current route. |
| Wallet source | Continue using the client-only Reown AppKit/Wagmi session and the single root hydration path. Read the actual address and connected chain from the provider. Use the existing registry and chain configuration for support and testnet classification. For unverified metadata, show the available chain name or ID with an explicit unsupported or unknown status. Show a Testnet badge only for known testnet metadata. |
| Connect and restore | Keep the control footprint stable during client load and reconnect. Missing project configuration shows an unavailable state. Connect opens the existing picker on user action. The button reads “Connect wallet” on desktop and “Connect” on mobile with the full accessible name. Suppress duplicate picker opens and connector requests, show real pending status, and allow retry after cancellation, rejection or failure. Use the established inline status pattern without changing header height. |
| Connected menu | Show the actual shortened address in an outline button with status indicator and chevron. Expose the full address, network and support status to assistive technology. Open the menu on request, align it to the trigger’s right edge with 8px offset and viewport collision padding, and cap the 280px menu width to the viewport. Let long network names wrap. Show a stable wallet icon fallback, account connection status, actual network and textual warnings. Keep informational rows outside the menu’s action sequence. |
| Network switch and disconnect | For an unsupported network, offer the current Wagmi switching path using an explicit choice from configured testnets. Preserve the observed provider state during pending or failed actions and surface errors. Await the existing disconnect action and close the menu on success. Return focus to Connect when disconnect replaces the focused trigger. Disconnect is a wallet-session action and requires no transaction. |

### Build loop and acceptance checklist

Use `$implement` after owner approval. Read the installed Next.js layout and routing guides before editing. Review each step with its diff and acceptance evidence. Use `$audit` for the implementation review and `$complete` after review. Record command and browser evidence in the handoff.

- [ ] **HDR1.1 — Shared desktop header.** Mount the header at the root and retire the page-specific headers. Reuse the shadcn Button and existing tokens. Done when all five page types display the same sticky dark header, the desktop cluster is grouped at the right edge, active paths use a neutral fill, and the existing landing, builder and flow content remain intact. Navigation stays usable during wallet actions.
- [ ] **HDR1.2 — Mobile navigation and overlays.** Add only the missing shadcn Sheet and necessary compatible primitives. Use the shared routes and place the wallet and hamburger at right. Done when at 320px and 390px the wallet stays visible, the Sheet is titled and dismissible, Tab stays inside it while open, and Escape, close, and link selection each dismiss it with appropriate focus behavior. Verify 64px height, no overflow and stacking with AppKit and existing page dialogs.
- [ ] **HDR1.3 — Wallet control and menu.** Add the missing shadcn DropdownMenu primitive and adapt the existing header wallet control. Done when configured disconnected, restoring, connecting, connected closed/open, disconnecting, error, unavailable and unsupported/unknown states follow actual provider signals. Verify menu alignment and viewport padding, keyboard selection and Escape/outside dismissal, status text, account and chain updates, rejection and retry, optional supported-network switching through the existing API, and focus after disconnect. A local draft still reopens after disconnect. The control issues no transactions and includes no example wallet data.
- [ ] **HDR1.4 — Acceptance and validation.** Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, and the default `pnpm build`. Check the spec’s full acceptance list in a browser on desktop, at the breakpoint, at 390px and 320px, and at 200% zoom. Capture representative screenshots and verify accessible names, keyboard and focus order, target sizes, reduced motion, rendered AA contrast and no horizontal overflow with the menu open. Check direct load and client navigation to both nested route types, an existing template preview, and the signed-out My Flows gate. Use the existing read-only injected-wallet approach where available and distinguish fixture results from real wallet verification. Record specific failures or unavailable checks.

### Files, interfaces and non-goals

| Area | Planned work |
|---|---|
| `src/app/layout.tsx`, landing header markup and the `/app` and `/flows` layouts | Single root mount and removal of duplicate headers. Preserve route wrappers. |
| `src/components/layout/`, `src/components/ui/` | Shared header and navigation, reuse Button, supply shadcn Sheet and DropdownMenu. Reuse existing icon patterns or add compatible Lucide icons, with supporting package pins limited to the requested controls. |
| `src/lib/wallet/WalletControl.tsx`, `src/lib/wallet/wallet-session.tsx` | Header presentation and provider-derived actions. Preserve the exported session providers used by route content, cache cleanup and existing wallet configuration. |

No persisted data shape, public route, network allowlist, server interface or contract change is needed. Balances, copy-address, account management and changes to other overlays are outside this feature. Use existing browser and wallet fixtures for integration checks. If path matching or wallet-state logic is extracted into a pure helper with an otherwise untested branch, add focused Vitest coverage for that branch.

**Scoping evidence.** Inspected the landing and nested layouts, Button, theme, wallet module, chain registry and prior handoff. The repository has no Sheet, DropdownMenu or toast primitive. Scope review added missing-config handling, stable reconnect behavior, focus return after trigger replacement and explicit checks for nested routes. Implementation and acceptance evidence are pending owner approval.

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
- **Release boundary** Freeze the 15-block Workflow V1 MVP and eight shipped templates, including the five subsequently approved and completed in T2. Extra templates, networks, adapters and UI features remain deferred. Give release-blocking fixes their own reviewed scope and rerun affected checks before advancing.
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
