# Handoff — When

## December 6 — FIX-06 deployment receipt recovery

- While the wallet is pending, paste a mined hash into the receipt form and check it on the reviewed network. A reopened preview observes wallet responses, and **Use wallet hash** selects a returned hash after manual entry.
- Local Chromium fixtures verified stalled creation and funding, same-page recovery, late responses, reopened previews and wallet hash selection. `pnpm lint`, `pnpm typecheck`, `pnpm test` (247 Vitest and 85 Foundry tests) and the default `pnpm build` passed. Thirteen optional fork tests were skipped. Live Safari and MetaMask verification remains pending.

## December 5 — GDP1 guided draft preview

- Open a saved draft in App and choose Preview flow. The deployment panel appears above the workflow on narrow screens and beside it on desktop. For a saved attempt, open Saved deployment configuration to inspect its read-only blocks.
- Draft preview browser fixtures covered readiness, creation review, receipt replacement and both activation outcomes. Executor receipt tests cover historical binding and a later permission change. Connected-wallet creation through activation and live receipt reconciliation remain open verification tasks.

## December 4 — DOC1 completion

- Owner requested completion, merge and push after the gallery substitution and render gap were disclosed. Final `pnpm test` passed 199 Vitest and 85 Foundry tests, with 13 optional fork tests skipped. Final `pnpm build` passed. The demo URL remained unverified from this environment. See the DOC1 implementation record for screenshot and Markdown rendering limitations.

## December 4 — DOC1 implementation and review

- On `codex/readme-refresh`, rewrote the README with the requested demo link, Omni implementation, three proof receipts and a screenshot gallery. Preserved detailed setup, templates and withdrawal guidance in `docs/operations.md`.
- Gallery uses archived current-design landing, deployed workflow and live run-history captures. Workspace and populated editor screenshots remain missing from DOC1.1. The browser displayed current workspace but its existing profile had drafts and a connected wallet, and a clean saved capture was unavailable. The gallery choice is a deviation from the approved spec.
- `pnpm test` passed 199 Vitest and 85 Foundry tests, with 13 optional fork tests skipped. `pnpm build` and `git diff --check` passed. Relative Markdown targets exist, and the three receipt hashes match the manifest. Source review checked subscription, Cron, callback and identity claims. The current-scope audit found the gallery deviation and no other actionable issue. Rendered GitHub Markdown at desktop and mobile remains unverified. Demo URL DNS resolution failed in this environment.
- DOC1.1 and DOC1.3 remain unchecked for the missing screenshots and render verification. No commit, merge, or publication.

## December 4 — DOC1 gallery in progress

- On `codex/readme-refresh`, added `docs/screenshots/run-history.jpg` from the WFD1 live-evidence capture. Its displayed execution ID matches the release manifest. The workspace and editor captures in the older Q1.4 archive predate the current design and should not be used.
- The existing development server on port 3000 served the current workspace in the in-app browser. That browser session exposed pre-existing drafts and a connected wallet, and the available screenshot interface did not provide a saved file. Capture clean guest workspace and populated editor screenshots before reviewing DOC1.1. No test or build has run for this incomplete step. README remains unchanged.
- Next: obtain saved current screenshots using an isolated browser profile, visually inspect all three, and run the step's build and test gates. Preserve the unrelated untracked `DEMO-VIDEO-HANDOFF.md`.

## December 4 — DOC1 README specification

- Drafted DOC1 on `main` for owner review. Changed the task board and handoff only. The scope adds a hosted-demo link, three actual screenshots, and a source-backed Reactive Omni explanation while preserving the original Q1.4 proof and setup.
- Inspected the README, shipped contract code and release manifest. The WFD1 acceptance archive contains live public history captures. The web preview could not open the demo URL, and a local HEAD request could not resolve the host. Demo reachability, gallery capture, render checks and implementation are pending.
- Next: after owner approval, start `$implement` at DOC1.1. No branch, commit, deployment, or transaction was made.

## December 4 — SEO1 completion

- Owner authorized commit, merge and push. The browser opened `/favicon.ico` and rendered the When icon at 48 × 48. Prior production HTTP, test and build evidence is recorded below. Configure `NEXT_PUBLIC_APP_URL` to the real HTTPS origin at build time for canonical and social image URLs. Q1.5 submission remains with the owner.

## December 4 — SEO1 implementation and audit

- On `codex/seo-metadata`, added branded icons and a 1200×630 illustrative social image, route metadata, public-origin validation, robots and sitemap. Public origin must be configured at build time with `NEXT_PUBLIC_APP_URL`; missing or invalid values omit absolute URLs and produce an empty sitemap. The existing wallet uses the replaced favicon.
- `pnpm lint`, `pnpm typecheck`, `pnpm test` (199 Vitest, 85 Foundry, 13 optional fork skips), `pnpm build` with sandbox escalation, and `git diff --check` passed. A second build using a temporary example HTTPS origin verified canonical URLs, social image tags, robots and sitemap. Production HTTP checks verified all five route types, query handling, noindex, and icon/image responses. The default local-origin build omitted canonical and image URLs as intended. Invalid inputs are covered by unit tests. Full and half-size artwork and the favicon asset were inspected. Browser favicon display was not separately checked.
- Read-only audit covered SEO1's source, assets, configuration and route metadata against `main` at `420afa4`; no additional actionable findings. No commit, push or deployment. Next: review the completed change and run `$complete` when authorized.

## December 4 — SEO1 artwork review

- On `codex/seo-metadata`, created a branded favicon, Apple icon and 1200×630 sharing image based on the landing page. The artwork is a composition, labeled example flow and testnet, with no wallet data. Asset dimensions and full-size image were inspected. `pnpm test` passed 186 Vitest and 85 Foundry tests, with 13 optional fork skips. `pnpm build` stalled during compilation in the sandbox and was interrupted. Browser favicon and thumbnail-scale inspection remain outstanding. SEO1.1 remains open for review and verification; metadata work has not started.

## December 4 — SEO1 specification

- Drafted SEO1 in `current-feature.md` on `main` for owner review. It covers icons, metadata, indexing, origin configuration and product-based sharing artwork. No implementation or verification has run. Next: review the route and origin policies, then implement the approved spec.

## December 4 — FIX-05 audit fixes

- History retry now repeats a thrown refresh and resumes partial scan failures from their saved cursors. The release board records EDF1 completion and eight shipped templates.
- Lint, typecheck, 186 Vitest tests, 85 Foundry tests and diff whitespace check passed. Thirteen optional fork tests skipped. The default production build stalled during compilation in the sandbox and was interrupted. Browser fault-injection verification remains outstanding.

Last updated December 2, 2026. P0 through T1 and T2 are complete. DS1 is complete with owner-accepted verification gaps. Q1.5 remains open with the project owner.

## December 4 — WFD1 completion

- Owner approved completion, removal of temporary reference files, merge and push. Final lint, typecheck, test and production build checks were run. The acceptance report and screenshots remain available in `/tmp/when-workflow-details-acceptance.zip`.
- Open a verified workflow from My Flows or use its public details link to inspect the redesign. Q1.5 submission remains with the project owner.

## December 4 — WFD1.6 acceptance and audit ready for final review

- Owner approved WFD1.5 by requesting Continue. Current branch `codex/workflow-details-redesign`, base and HEAD `a8d307d`. Acceptance found a transient ownership read was treated as a membership rejection. Fixed the details reader so an unavailable owner read or inconclusive bounded creation-log lookup keeps the last verified snapshot. Exact registry rejections still clear the page, and the stricter owner preflight retains its previous behavior.
- Passed `pnpm typecheck`, `pnpm lint`, `pnpm test` (186 Vitest, 85 Foundry, 13 optional fork skips), `pnpm build`, and `git diff --check`. Chromium verified the seven responsive widths, short modal viewport, keyboard and focus return, rendered contrast samples, actual clipboard writes, wallet-disabled public inspection, and the final initial/partial/unsupported/stale/error paths. Published run evidence was read live with the scan heads pinned to known blocks. Prior step evidence covers transaction, clone and owner state matrices. Actual 200% zoom and reduced-motion preference checks were owner-waived under the standing project instructions. No live signing or broadcast.
- Read-only audit covered the active spec, full tracked and untracked application delta from `main` and adjacent registry, RPC, wallet and deployment callers. No additional actionable findings. Review packet: `/tmp/when-wfd1-acceptance/acceptance.md`, `/tmp/when-wfd1-acceptance/workflow-details-review.diff`, and `/tmp/when-workflow-details-acceptance.zip`. Captures label controlled data and live history separately.
- Next: final owner review of WFD1.6 and explicit authorization for the work commit through `$complete`. No commit or merge.

## December 4 — WFD1.5 owner operations ready for step review

- Owner approved WFD1.4 by requesting Continue. The detail route now groups workflow controls, native funding, destination permissions and token spending. Review uses live preflight rules, exact amounts and fees, shared wallet switching and existing saved operation and receipt verification. Pending-creation recovery retains its earlier presentation. The detail panel stays mounted through same-workflow refresh and permits recovery with stale overview data while blocking new reviews.
- Passed `pnpm typecheck`, `pnpm lint`, `pnpm test` (184 Vitest, 85 Foundry, 13 optional fork skips), `pnpm build`, and `git diff --check`. Controlled Chromium checks reached review for all ten operations in eligible states. They covered signed-out, non-owner and owner, wrong chain and network switching, amount/token validation, disabled resume, fee changes and expiry, decline, submitted and hashless uncertainty, reload/stale refresh recovery, confirmed receipt plus refreshed lifecycle, reverted and cancelled receipts, modal focus return and 320×460 layout. A first run encountered a Lasna read error. The retry controlled all transaction and registry RPC reads and passed. No live signing or broadcast. The wallet-provider-unavailable build variant was not browser-tested.
- Review diff and actual app screenshots using the controlled wallet are in `/tmp/when-wfd1-owner/`. Next: approve WFD1.5, check it off, then run WFD1.6 acceptance and audit. No commit.

## December 3 — WFD1.4 permissions, fees and policies ready for step review

- Owner approved WFD1.3 by requesting Continue. The detail sidebar now presents separate Permissions, Network fees and Spending policies panels. Verified executor addresses use the same disclosure, copy and chain-link component as the overview. The cards use full token and target addresses for inspection.
- Page display fee reads keep contract balance, reserves and debt independently. Strict owner-operation preflight and receipt validation remain in place. Spending rows distinguish policy caps and remaining budget from allowance and prefunded balance. The budget bar uses bounded integer-derived ratios and is omitted when decimals or amounts cannot be verified.
- Passed `pnpm typecheck`, `pnpm lint`, `pnpm test` (182 Vitest, 85 Foundry, 13 optional fork skips), `pnpm build`, and `git diff --check`. Chromium verified the published executor and one-shot consumption with pinned history heads, then controlled disabled and unverified permissions, one-shot off and unobserved, scoped fee errors and positive debt, known zero, both policy funding modes, budget warning and base units, missing binding, local execution, and 320px reflow. Clipboard API behavior itself was not exercised in this step.
- Diff and screenshots: `/tmp/when-wfd1-permissions/`. Desktop and mobile panel captures use controlled data in the production build. Next: approve WFD1.4, check it off, then implement grouped owner controls and review dialog. No commit.

## December 3 — WFD1.3 run history and evidence ready for step review

- Owner approved WFD1.2 by requesting Continue. The history list now shows observed requests and completions, per-chain coverage, empty and read-error states, and a responsive evidence sheet. The bounded lookup reports the verified blocks it checked for that execution ID without expanding general coverage. The viewer keeps existing evidence visible while refreshing; a successful overview re-read starts a fresh history session.
- Passed `pnpm typecheck`, `pnpm lint`, `pnpm test` (178 Vitest, 85 Foundry, 13 optional fork skips), `pnpm build`, and `git diff --check`. Chromium verified controlled loading, origin retry, observed alerts/completion, lookup error and bounded no match, pagination, held refresh, empty/history failure and retry, unverified binding, local and unsupported states, Enter/Tab/Shift+Tab/Escape, focus restoration, and a 320×460 sheet. The published run also rendered with real origin receipt, reaction, destination logs and correct explorer links. Only the two history scan heads were pinned in that browser check.
- Diff and screenshots: `/tmp/when-wfd1-history/`. Live-labeled captures use real evidence with pinned heads, while other captures use controlled history responses. The sheet shows full technical identifiers and uses the existing immediate native dialog opening. Next: approve WFD1.3, check it off, then implement permissions, network funding and spending policies. No commit.

## December 3 — WFD1.2 deployed canvas ready for step review

- Owner approved WFD1.1 by requesting Continue. WFD1.2 is implemented on `codex/workflow-details-redesign`. The shared renderer now uses a recessed canvas in deployed mode, with category icons, real block IDs, connectors, typed references and visibly separated branches. The canvas retains full technical values and the detailed spending-policy fields. Editor and template previews retain their existing layouts.
- Passed `pnpm typecheck`, `pnpm lint`, `pnpm test` (177 Vitest, 85 Foundry, 13 optional fork skips), `pnpm build`, and `git diff --check`. Chromium verified the published workflow on desktop and mobile, then exercised both branches and typed references with controlled config reads from the canonical fixture. Reduced card padding and allowed long titles to wrap after the three-level fixture exposed an overflow at 320px. Final Chromium checks passed for the nested cards, long values, document width, local draft editor, and Automatic Savings template preview.
- Diff and screenshots: `/tmp/when-wfd1-canvas/`. Files labeled fixture show controlled config in the actual app. Earlier WFD1.1 state checks already covered unsupported and unverified configurations. Next: approve WFD1.2, check it off, then implement run history and the evidence sheet. No commit.

## December 3 — WFD1.1 overview ready for step review

- Branch `codex/workflow-details-redesign` at base `a8d307d`. Implemented the page shell, overview, responsive columns, refresh and clone states, and a detail-only partial config read. The strict transaction reader and receipt validation remain in place. Owner controls preserve recovery while blocking new reviews during a stale or refreshing snapshot.
- Passed `pnpm typecheck`, `pnpm lint`, `pnpm test` (177 Vitest, 85 Foundry, 13 optional fork skips), `pnpm build`, and `git diff --check`. Chromium verified signed-out live details, request metrics, explorer and full address disclosure, 320px and 390px reflow, malformed and unverified index paths, stale refresh and retry, and local draft creation after an injected storage failure. Controlled RPC checks covered loading, partial and unsupported configuration, initial read error, and retry. A valid indexed entry is exercised by the discovery tests. Clipboard feedback and connected-owner recovery during refresh were not exercised in Chromium in this step.
- Review diff and actual Chromium captures are in `/tmp/when-wfd1-review/`. The deployed blocks and supporting panels still use their previous styling pending WFD1.2–WFD1.5. No live transaction attempted. Next: approve WFD1.1, check off the step, then implement the deployed workflow canvas.

## December 3 — WFD1 spec ready for owner review

- Scoped the redesign on `main` at `a8d307d`. The WFD1 task is in [current-feature.md](current-feature.md#task-wfd1--workflow-details-redesign), with the supplied Markdown and 21 screenshot references, later removed at owner request.
- Inspection confirmed three source gaps that affect the visuals: refresh clears the prior snapshot, detail fee reads are all-or-nothing, and outcome lookup does not expose its checked bounds. The spec proposes detail-only changes and retains strict checks for owner actions. It also distinguishes config transport failure from integrity failure and unsupported decoding.
- No application implementation or acceptance run at the spec gate. Next: owner reviews WFD1, then start the approved implementation on its feature branch.

## December 3 — MF1 My Flows completion

- Owner approved completion, removal of the temporary references, merge and push to the configured upstream. The My Flows design brief and 13 reference screenshots were removed from the repository. Acceptance evidence remains available in the local `/tmp/when-mf1-acceptance.zip` archive.
- Final `pnpm lint`, `pnpm typecheck`, `pnpm build`, `pnpm test` (176 Vitest and 85 Foundry passes, 13 optional fork skips), and `git diff --check` passed. Production browser checks covered the list and both keyboard Retry paths. Browser-toolbar zoom remains untested. Equivalent 200% reflow passed.
- To try the redesign, run `pnpm dev`, open `/flows` and connect the wallet used to deploy a testnet workflow. Q1.5 remains with the project owner.

## December 3 — MF1 keyboard Retry focus fix

- Resolved the final audit finding. Both registry Retry controls in `owner-flows.tsx` focus the persistent Deployed workflows heading before refetching, so removing or disabling the initiating control no longer drops focus to the document body.
- Production Chromium used keyboard Enter on Retry after an initial registry failure and after a refresh failure. Focus stayed on Deployed workflows during both held requests and after recovery. The next Tab reached Refresh in both cases. The registry recovery suite also passed. Harness: `/tmp/when-mf1-retry-focus-browser.mjs`.
- Fresh `pnpm lint`, `pnpm typecheck`, `pnpm build`, `pnpm test` (176 Vitest and 85 Foundry passes, 13 optional fork skips) and `git diff --check` passed. Updated the full review diff. Next: final owner review and `$complete` with explicit work-commit authorization.

## December 3 — MF1.6 My Flows final checks and audit

- MF1.5 approved. Audited the complete MF1 working tree, including new components and tests, on `codex/my-flows-redesign` against `main` at merge base `72ae3c3`. Both branches are at the same commit, so the review covered working-tree changes and new files. Generated, dependency and vendored files were excluded.
- No actionable findings in the scoped review. Verified owner/cursor isolation, six-entry reads, index-aware links, retained strict detail and owner-action fee reads, executor binding before destination reads, exact amounts and separate unknown and confirmed zero states. The diff stays within the list, its data discovery, documentation and visual references.
- Fresh `pnpm lint`, `pnpm typecheck`, `pnpm build`, `pnpm test` (176 Vitest and 85 Foundry passes with 13 optional fork skips) and `git diff --check` passed. No focused or skipped tests in the My Flows suite. All 13 reference links resolved and the evidence archive verified all 15 screenshots.
- Review diff: `/tmp/when-my-flows-review.diff`. Acceptance evidence: `/tmp/when-mf1-acceptance/acceptance.md` and `/tmp/when-mf1-acceptance.zip`. Browser-toolbar zoom remains untested. Equivalent 200% reflow passed, switching used controlled wallet state, and the disconnected public detail check used real testnet reads.
- Next: final owner review and `$complete` with explicit work-commit authorization. MF1 remains current until that wrap-up. No commit.

## December 3 — MF1.5 My Flows acceptance evidence

- MF1.4 approved. Chromium exercised the final production list with a read-only wallet and controlled registry/RPC data, including wallet and registry states, pagination/refresh recovery, all lifecycle and funds states, and owner isolation. A disconnected browser also verified the released workflow’s Ended status and request count over actual public testnet reads.
- Verified layout from 320px to 1440px, equivalent 200% zoom reflow, reduced motion, rendered contrast samples, keyboard navigation and focus return, page action sizes, accessible names, copy/status feedback and error alerts. Browser-toolbar zoom was not exercised. The transient switching panel was verified using controlled Wagmi state.
- Acceptance checklist and captures: `/tmp/when-mf1-acceptance/acceptance.md`; archive: `/tmp/when-mf1-acceptance.zip`. Harnesses: `/tmp/when-mf1-acceptance-*.mjs`. Lint, typecheck, production build, tests (176 Vitest and 85 Foundry passes, 13 fork skips) and whitespace checks passed.
- Next: review MF1.5, then perform the MF1.6 repository audit. No application edits or commit in this step.

## December 3 — MF1.4 Funding and executor permissions

- MF1.3 approved. On `codex/my-flows-redesign`, added inset per-network fee rows, exact native units, partial fee and debt readbacks, known-zero warnings and executor permission labels. List reads retain independent results using the existing fee calls. Detail and owner-action consumers retain strict reads. Destination fee and permission reads still require verified binding.
- Production Chromium used a read-only wallet and controlled Lasna, Base Sepolia and Unichain Sepolia responses to verify enabled/disabled/unknown permission, verified versus unverified bindings, local/unbound/unsupported destinations, partial balance and debt, exact one-wei service reserves and confirmed zero-funds warnings. Verified no destination fee or permission reads for unbound or unverified entries. Populated layouts fit 320px, 390px and 1280px.
- `pnpm lint`, `pnpm typecheck`, `pnpm build`, `pnpm test` (176 Vitest and 85 Foundry passes, 13 fork skips) and `git diff --check` passed. Tests cover strict read behavior and independent partial readbacks.
- Review artifacts in `/tmp/when-mf1-evidence/` are `mf1-4.diff`, `fees-desktop-1280.png`, `fees-mobile-390.png` and `fees-mobile-320.png`. Browser harness is `/tmp/when-mf1-4-browser.mjs`. Next: review MF1.4, then run MF1.5 full acceptance and capture coverage. No commit.

## December 3 — MF1.3 Workflow cards

- MF1.2 approved. On `codex/my-flows-redesign`, added a card for each registry entry with contract identity, lifecycle icon and text, named or unsupported destination, callback request count, guarded UTC last request and an index-aware footer. A readable address retains its link after a summary failure. Unreadable addresses keep their registry position and have no navigation.
- Chromium against the production build verified all four lifecycle states, Base Sepolia, Unichain Sepolia, unsupported and local execution, the UTC time, a 61-digit callback count, both unavailable cases, and navigation to the details page with the original index. Read-only fixture layouts fit 320px, 390px and 1280px. Two columns on desktop and a single column on mobile were verified.
- `pnpm lint`, `pnpm typecheck`, `pnpm build`, `pnpm test` (171 Vitest and 85 Foundry passes, 13 fork skips) and `git diff --check` passed. Tests cover exact counts, dates and indexed links.
- Review artifacts in `/tmp/when-mf1-evidence/` are `mf1-3.diff`, `cards-desktop-1280.png`, `cards-mobile-390.png` and `cards-mobile-320.png`. Browser harness is `/tmp/when-mf1-3-browser.mjs`. Current captures use the existing fee summary until MF1.4. Next: review MF1.3, then implement fees and executor permissions. No commit.

## December 3 — MF1.2 Owner summary and registry recovery

- MF1.1 approved. On `codex/my-flows-redesign`, added the owner summary with full-address disclosure and copy feedback, registry loading/empty/error panels, stale refresh recovery and cursor pagination with exact registry ranges. The populated card redesign is MF1.3.
- Production Chromium used an injected read-only wallet and controlled RPC responses to verify six loading skeletons and unknown count, first-read error/retry, exact address copy, paging and recovery after an older-page failure, stale results during refresh/failure, successful retry, an account change with requests in flight, confirmed empty and disconnect. The empty layout fit 320px, 390px and 1280px. This is fixture evidence.
- `pnpm lint`, `pnpm typecheck`, `pnpm build`, `pnpm test` (166 Vitest and 85 Foundry passes, 13 fork skips) and `git diff --check` passed. The added discovery test covers ranges above JavaScript number precision, unavailable entries and empty results.
- Review artifacts in `/tmp/when-mf1-evidence/` include `mf1-2.diff`, `registry-empty-1280.png`, `registry-empty-390.png`, `registry-loading-1280.png`, `registry-error-1280.png` and `registry-refresh-error-1280.png`. Browser harness is `/tmp/when-mf1-2-browser.mjs`. Next: review MF1.2, then build workflow cards in MF1.3. No commit.

## December 3 — MF1.1 Page frame and wallet states

- Implemented the My Flows intro, builder and drafts links, testnet note and wallet panels on `codex/my-flows-redesign`. The inline connection opens the existing Reown picker. Existing connected registry rendering remains until MF1.2.
- Production Chromium verified initial wallet loading, the disconnected panel, inline picker and builder navigation. Widths 320, 390 and 1280px had no horizontal overflow. Development Chromium with no Reown project ID verified the wallet-unavailable panel. Focused tests cover switching-state selection. The transient switching panel was not observed with a live wallet.
- `pnpm lint`, `pnpm typecheck`, `pnpm test` (165 Vitest and 85 Foundry passes, 13 fork skips) and `git diff --check` passed. The sandboxed build stalled and was interrupted. `pnpm build` passed on retry with local worker access.
- Review artifacts in `/tmp/when-mf1-evidence/` are `mf1-1.diff`, `disconnected-1280.png` and `disconnected-390.png`. Next: review MF1.1, then continue with owner summary and registry recovery. No commit.

## December 3 — MF1 My Flows redesign spec

- Added [MF1](current-feature.md#task-mf1--my-flows-redesign) on `main` at `72ae3c3` and saved the supplied brief and all thirteen visual references in `reference/my-flows/`.
- Reconciled the reference with existing wallet and registry behavior. MF1 scopes partial fee outcomes to the list using existing reads, preserves strict fee reads elsewhere, and separates transient wallet switching from immediate owner changes.
- Next: owner review of MF1 under `$feature`, then build with `$implement`. Application tests and desktop/mobile captures belong to that implementation pass.

## December 3 — EDF1 readiness retry

- Retried the connected test draft’s read-only readiness check after the wallet moved to Base Sepolia. It again reported insufficient Lasna lREACT balance for native funding and estimated gas. The review lists 0.06 lREACT for reactions plus gas. No wallet signature, network switch or transaction was initiated.

## December 3 — EDF1 connected deployment review

- Owner connected a wallet in the local test draft. The header showed an unsupported network. In the valid scheduled Pause preview, connected review displayed the real owner, Reactive Lasna route, local execution, pending-child funding, activation sequence, and the instruction to switch to Lasna.
- Invoked the read-only `Check deployment readiness` action. It showed `Checking testnets…` then reported insufficient Lasna lREACT balance for funding and estimated gas. No wallet signature, transaction, network switch or on-chain operation was initiated. A successful fee quote and pending transaction recovery remain unverified.
- No source code changed in this pass. Saved screenshots, actual browser save failure, exact 200% zoom, reduced motion and the rest of the accessibility/recovery matrix remain open. Default Turbopack build remains blocked as previously recorded. The local review test draft remains in the browser.

## December 3 — EDF1 renderer verification

- Added a shared-renderer regression test covering editor-only output metadata, moving-block highlight and separation from read-only preview. Focused test, `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `git diff --check` passed. The full suite has 160 Vitest and 85 Foundry passes with 13 fork tests skipped.
- The user returned from the wallet handoff without connecting. The prepared `Review test draft` remains locally saved and the connected deployment review remains unverified. No signature or transaction was requested.
- Retried the default `pnpm build`; it produced no further output after starting optimized production compilation and was interrupted. Earlier retries failed on worker port binding; the last Webpack build passed. Exact zoom, reduced motion, browser save failure, screenshot files and full accessibility/recovery checks remain unverified.

## December 3 — EDF1 valid preview and target sizing

- Created a browser-local `Review test draft` with a scheduled trigger and final Pause action. The local preview reported `Workflow configuration validated` and showed the complete workflow. The wallet remained disconnected when the user returned from the connection handoff, so connected deployment review was not verified. No transaction or signature was requested.
- Browser zoom shortcuts did not change `innerWidth` or `devicePixelRatio`; the requested 200% zoom check remains unverified. A control-size inspection found short policy and event-field buttons, so their minimum height was raised to 44px; the title input received the same minimum.
- `pnpm lint`, `pnpm typecheck`, `pnpm test`, `git diff --check`, and sequential `pnpm exec next build --webpack` passed after the change. The suite has 159 Vitest and 85 Foundry passes with 13 fork tests skipped; Webpack retained its dependency warning. Default Turbopack build remains blocked by local worker port binding.
- Saved screenshot files, actual browser save failure, connected review, zoom, reduced motion and the complete accessibility/recovery matrix remain open. No acceptance items are marked complete without their full evidence.

## December 3 — EDF1 preview diagnostics

- Verified Automatic Savings local preview retains the vault warning, complete read-only workflow and disconnected wallet message. Added field labels to diagnostics so missing token, recipient, amount and policy fields are distinguishable; a browser check confirmed the labels. Added a focused `diagnostic-label.test.ts` for trigger, policy and nested asset labels.
- `pnpm lint`, `pnpm typecheck`, `pnpm test`, `git diff --check`, and sequential `pnpm exec next build --webpack` passed. Full test suite has 159 Vitest and 85 Foundry passes with 13 fork tests skipped. Webpack reports the existing dependency warning. Default Turbopack build remains blocked as previously recorded.
- Connected deployment, actual browser save failure, screenshot files and complete zoom, reduced-motion and accessibility checks remain unverified. The browser screenshot capture API displayed images but did not provide a saved-file mechanism. EDF1 remains in progress pending these checks or owner acceptance of the gaps.

## December 3 — EDF1 spending and field accessibility

- On the browser-local nested test draft, added transfer and vault policies up to the four-policy limit, verified add buttons disabled at the limit and re-enabled after removal, and confirmed a destination change cleared test token and recipient addresses. At 320px, the settings shortcut moved focus to the settings region and the policy form remained reachable. The test draft was modified locally.
- Associated trigger field hints and errors with their inputs using `aria-describedby`; added `OperandField.test.tsx` to verify both associations and invalid state. The first focused test attempt exposed the existing test runner’s lack of alias resolution; changed this component’s imports to relative paths and the focused test passed.
- `pnpm lint`, `pnpm typecheck`, `pnpm test`, `git diff --check`, and sequential `pnpm exec next build --webpack` passed. The full suite now has 158 Vitest and 85 Foundry passes, with 13 fork tests skipped. Webpack reports the existing dependency warning. Default Turbopack build remains blocked as previously recorded.
- Saved screenshot files, actual save failure, connected deployment review, zoom and reduced-motion checks, and the complete accessibility and recovery matrix remain open. EDF1 acceptance items remain unchecked until their required evidence is complete.

## December 3 — EDF1 pointer and responsive checks

- Pointer-dragged an If / Otherwise block before Compare Values in the local Cross-chain test draft. The order changed, the drop was announced, and its now-out-of-scope reference remained visible with a repair message. This intentionally changed a test draft.
- Created another local test draft with three nested conditionals. At 320px the document width and scroll width were both 320px; a fourth nested conditional was rejected with the depth-limit message in the picker. Verified Scheduled Trigger inputs and cadence choices, then replaced it with Contract Event and added an indexed event field to expose its topic filter.
- On that nested Contract Event draft, measured equal document and scroll widths at 320, 390, 640, 768, 1024, 1280 and 1440px. This is an overflow check, not a full visual or keyboard review at every width. Screenshot files, connected deployment review, actual save failure, full event-field and accessibility matrix, zoom and reduced-motion checks remain unverified. Browser-created test drafts remain in local storage.
- No source code changed in this pass. Prior lint, typecheck, test and Webpack build results remain applicable. Default Turbopack build remains blocked as recorded below.

## December 3 — EDF1 template and audit follow-up

- Inspected existing Automatic Savings and Large Transaction Monitor drafts. The savings policy, typed outputs and vault warning were present; the monitor displayed its Then/Otherwise branches and alert detail. The monitor’s local preview showed the full workflow and diagnostics. Corrected raw missing-input text in preview.
- Reviewed the EDF1 diff from merge base `1939bb6`, including editor, shared renderer, policy and operand presentation, against the active spec and coding standards. Found and fixed a missing focus indicator on picker search. No further actionable finding was identified in the inspected code. Browser coverage is partial, so this is not evidence that the full acceptance matrix is complete.
- `pnpm lint`, `pnpm typecheck`, `pnpm test`, `git diff --check`, and sequential `pnpm exec next build --webpack` passed after these changes. The test run has 157 Vitest and 85 Foundry passes with 13 fork tests skipped. Webpack reports the existing dependency warning. Default Turbopack build remains blocked by local worker port binding as previously recorded.
- Saved screenshot files, full responsive and recovery matrix, connected deployment review and pointer drag remain unverified. Browser screenshots were viewed but the available capture interface did not produce saved files. Keep EDF1 acceptance items open until evidence is completed or the owner accepts the gaps.

## December 3 — EDF1 conflict recovery verification

- Used two tabs on a browser-local test draft to trigger a revision conflict. The stale editor retained its edited name and displayed the conflict and both recovery actions. Save as a new draft navigated to a separate draft retaining that name. The recovery banner now appears directly below the toolbar.
- Replaced a raw schema error for empty trigger inputs with the existing “Enter a value” guidance and used the schema constant for the block limit. `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `git diff --check` passed during this pass. A sequential `pnpm exec next build --webpack` passed after the final edits, with the existing dependency warning.
- Remaining evidence and scope gaps are unchanged: saved screenshot artifacts, full template and responsive matrix, save failure and connected deployment recovery, and a complete audit. The default Turbopack build remains blocked by local worker port binding. EDF1 remains in progress.

## December 3 — EDF1 picker and build follow-up

- Verified Escape closes the trigger and block pickers, leaves the blank draft unchanged and restores focus to each opener. Updated between-block insertion controls to centered 44px plus targets, kept labeled end insertion, and added move-target explanations and a spending-settings shortcut.
- `pnpm lint`, `pnpm typecheck`, `pnpm test`, `git diff --check`, and `pnpm exec next build --webpack` passed after the latest code changes. Webpack reports the existing dependency warning. Default Turbopack build remains blocked by local worker port binding as recorded below.
- Desktop and 320px screenshots were inspected, but screenshot files were not saved. Full breakpoint and screen-state matrix, browser save-failure and connected deployment recovery, and a complete audit remain open. No EDF1 acceptance item is marked complete without the specified evidence.

## December 3 — EDF1 interaction verification

- Cross-chain Payment was cloned into a local test draft. Verified Unichain prefunded policy and the no-bridge notice, typed reference display, nested insertion into Otherwise, move into Then, focus on the moved block, and persistence of name and position after reload. These checks created and edited a browser-local test draft.
- Added visible explanations for unavailable move targets and a settings shortcut from spending actions. `pnpm lint`, `pnpm typecheck`, `pnpm test` and `git diff --check` pass. `pnpm exec next build --webpack` passes with the existing dependency warning. Default Turbopack build previously failed to bind a local worker port in this environment.
- Saved screenshot artifacts, full template and responsive matrix, keyboard-only picker cancellation, recovery states, final design fidelity and formal audit remain open. The browser connection timed out during the latest keyboard check. EDF1 acceptance items remain unchecked until their evidence is complete.

## December 3 — EDF1 continued

- Added contextual token hints, selected-output and empty-output guidance, move highlighting, insertion styling, and local preview and open-state framing. Fixed the narrow toolbar after observing a clipped title.
- Browser inspected a blank draft at desktop and 320px, the fixed title and local preview diagnostics. Screenshots were inspected in the browser but not saved. The browser created another local test draft. Full template, keyboard, storage recovery, responsive and accessibility coverage remains open.
- `pnpm lint`, `pnpm typecheck`, `pnpm test` and `git diff --check` passed after the latest changes. Webpack build passed with a dependency warning before the final move-highlight edit. Default Turbopack build previously failed on local worker port binding. Formal audit and final build remain open. No acceptance steps have been marked complete.
- Continue against EDF1.1–EDF1.8, especially picker focus and nested insertion, invalid-move explanations, policy/recovery cases, saved desktop/mobile screenshots and full design fidelity.

## December 3 — EDF1 implementation in progress

- Branch `codex/edit-flow-redesign`. Added responsive workspace, toolbar, editor-only block identity and output displays, searchable trigger/step dialogs, guidance and spending rail, and operand styling. Existing structural and storage handlers are retained.
- Browser checked a blank draft, selecting Token Received, inserting If / Otherwise, both empty branches and focus after insertion. A toolbar layout issue was adjusted after inspection and needs rechecking. A local test draft was created in the browser.
- `pnpm lint`, `pnpm typecheck`, `pnpm test` passed (157 Vitest, 85 Foundry, 13 skipped). `pnpm build` failed because Turbopack could not bind a worker port, including the escalated retry. `pnpm exec next build --webpack` passed with a dependency warning, before the final picker copy change. Screenshots, full responsive and recovery matrix, formal audit, and final build after the last edit remain open. No acceptance steps have been marked complete.
- Remaining work includes the full design fidelity pass, contextual field hints, insertion and move styling, preview and recovery presentation, keyboard and mobile verification, screenshots and audit. Resume EDF1 against its full checklist.

## December 3 — EDF1.1 partial implementation

- Branch `codex/edit-flow-redesign`. Added draft breadcrumb and minimum preview button height in `DraftEditor.tsx`, plus responsive workflow/settings columns, recursive block count and settings anchor in `EditorStructure.tsx`.
- `pnpm typecheck` and `pnpm test` passed (157 Vitest, 85 Foundry, 13 skipped). Production build was still running when last checked. Browser checks and screenshots remain unrun. EDF1.1 remains unchecked. Toolbar stickiness, proper title presentation and settings focus behavior still require implementation and verification.
- Next action: finish EDF1.1, verify the guest and responsive paths, and present the step for review before advancing.

## December 3 — EDF1 spec ready for review

- Inspected the supplied design and existing editor on clean `main` at `1939bb6`. The proposed scope and checklist are in [EDF1](current-feature.md#task-edf1--edit-flow-redesign).
- Planning changes cover the feature spec and this handoff. The attachment contains annotated schematics and dimensions. A rendered design reference was unavailable. Existing validation catches invalid Pause placement, so the spec preserves that behavior.
- Next action is owner review of EDF1’s decisions and checklist. After approval, begin EDF1.1 with `$implement`. Implementation, browser evidence and repository validation are pending.

## December 3 — TPS1 completion

- Owner reported `next build` with Turbopack completed successfully, including compilation, TypeScript and static generation, and accepted remaining verification gaps. Latest agent-run `pnpm lint`, `pnpm typecheck`, `pnpm test` and `git diff --check` passed; 13 optional fork tests skipped.
- The owner accepted the recorded unverified checks, including saved screenshots, narrow Safari, save failure, busy dismissal guards, full responsive and accessibility matrix. The two audit findings were fixed and checked in Safari as recorded below. No on-chain transaction was performed.

## December 3 — TPS1 audit fixes

- Addressed both audit findings. Requirements now have explicit list and list-item roles, and release-backed setup addresses use labelled read-only wrapping text areas. The focus cycle includes these fields.
- Safari exposed a list with three separate items and both labelled address fields. Tab moved through both fields and back to Close, and Command-A selected the entire first address. Desktop rendering was inspected; actual screen-reader speech and narrow wrapping remain unverified.
- `pnpm lint`, `pnpm typecheck`, `pnpm test` (157 Vitest, 85 Foundry, 13 fork tests skipped) and `git diff --check` passed. The existing Turbopack build and broader acceptance gaps below remain open.

## December 3 — TPS1 Safari verification

- Opened all eight previews in Safari. Confirmed monitor empty Otherwise, cross-chain and scheduled routes, reward pause and requirements, visible Close, and return focus. Safari initially let Tab leave the dialog; added explicit focus cycling and verified Tab and Shift-Tab wrap between Close and Use Template. Escape dismissed and returned focus.
- Safari created two local Large Transaction Monitor test drafts. The first revealed Back restored a busy dialog. Closing and resetting the sheet after successful creation fixed the issue; a second creation and Back returned to a usable gallery. Busy label and disabled Close were observed.
- Zoomed Safari three increments and reached the footer by scrolling the whole dialog; exact 200% was not confirmed. Desktop screenshots were inspected but not saved. Narrow Safari, simulated save failure, busy Escape/double-click, exact breakpoints, contrast, screen-reader announcements and full zoom/reduced-motion checks remain unverified.
- After fixes, `pnpm lint`, `pnpm typecheck`, `pnpm test` (157 Vitest, 85 Foundry, 13 fork tests skipped) and `git diff --check` passed. Turbopack build remains blocked as recorded below; prior Webpack build predates these fixes.

## December 3 — TPS1 additional review

- Inspected Revenue Splitter including both transfers and confirmed reopening resets the scroll. Inspected Recurring Payment’s Lasna to Base route, Automatic Savings release-backed setup addresses and Approval Watchdog’s optional spender and empty Otherwise branch. Desktop and mobile screenshots were inspected in the browser, but could not be saved with the available browser interface.
- `pnpm exec next build --webpack` passed with a dependency warning. This is supplementary evidence only: the required Turbopack build remains blocked by port binding and Webpack does not establish Tailwind output correctness. The earlier dev browser inspection used actual Turbopack CSS.
- Reviewed the changed source, shared renderer and focused test against the active spec and standards. No additional actionable code finding was identified in the inspected paths. This review is incomplete while the full browser matrix, save failure, busy dismissal guards, saved screenshot evidence and production Turbopack build remain unverified.

## December 3 — TPS1 guest flow verification

- In the running app, Large Transaction Monitor displayed its empty Otherwise branch. Use Template showed the busy state with Close disabled and navigated to a saved editable guest draft. The test created a local draft in the browser.
- Stopped the development server and retried `pnpm build` with escalation. Turbopack again failed on local port binding. Saved screenshots, complete responsive and template matrix, save failure, busy dismissal guards and audit remain pending.

## December 3 — TPS1 shared renderer follow-up

- Owner approved the targeted shared renderer change. Empty Otherwise branches now show “No blocks yet” in read-only views. The focused renderer test passed. `pnpm lint`, `pnpm typecheck`, `pnpm test` (157 Vitest, 85 Foundry, 13 fork tests skipped) and `git diff --check` passed.
- Production build remains blocked by Turbopack port binding after escalated retries. Saved screenshots, complete browser matrix, busy/error verification and full audit remain pending. No TPS1 acceptance steps are marked complete.

## December 3 — TPS1 verification update

- At 320×700, Cross-chain Payment showed its full-width sheet, wrapped requirements, correct network route and persistent footer. Close returned focus to its opener. Screenshot inspected in browser but not saved.
- Fresh `pnpm test` passed 156 Vitest and 85 Foundry tests, 13 fork tests skipped. `pnpm build` again failed because Turbopack could not bind a port, including escalated execution.
- The existing shared renderer suppresses empty Otherwise branches in preview mode (`WorkflowBlocks.tsx`), conflicting with TPS1.2 and the attachment. Shared renderer changes are explicitly outside scope. Owner decision needed before changing it. The remaining matrix, saved screenshots, busy/error checks and audit are pending.

## December 3 — TPS1 sheet implementation in progress

- Updated the sheet header, numbered requirements, optional setup, workflow frame and footer. Desktop Large Transaction Monitor was visually inspected in the browser and Escape returned focus to its opener. Screenshot was inspected but not saved. Mobile, full template matrix, save error/busy and draft creation checks remain open.
- `pnpm lint` and `pnpm typecheck` passed. Previous `pnpm test` passed 156 Vitest and 85 Foundry tests with 13 fork tests skipped before the latest visual edits. `pnpm build` failed because Turbopack could not bind a port, including after an escalated retry. Re-run test and build and complete browser evidence before checking off TPS1 steps.

## December 3 — TPS1 header in progress

- Branch `codex/template-preview-sheet` contains the first sheet/header changes in `src/features/templates/TemplateGallery.tsx`. `pnpm test` passed 156 Vitest and 85 Foundry tests, with 13 fork tests skipped. `pnpm build` was still running when last checked. Browser visual verification and the remainder of TPS1 remain pending. Resume at TPS1.1 and inspect the build before requesting review.

## December 3 — TPS1 preview sheet spec

- Prepared the TPS1 spec on `main` at `0687be2`. It revises the completed APP1.3 sheet using the supplied design and keeps the existing guest and draft interfaces. Spec and handoff are the only files changed for this step.
- Next action is owner review of TPS1, including the proposed helper copy and numbered requirements. After approval, use `$implement` starting at TPS1.1. Browser checks, screenshots, validation commands and audit are pending implementation.

## December 3 — APP1 completion

- Owner accepted remaining verification limits and authorized completion, merge and push. Final `pnpm build` passed and `pnpm test` passed 156 Vitest and 85 Foundry tests, with 13 optional fork tests skipped. Earlier lint and typecheck passed. Guest, template, Safari zoom, reduced motion and wallet verification are recorded below.
- Remaining accepted limits: screenshots waived; actual browser IndexedDB failure UI, complete focus cycling and full rendered-state contrast were not verified. Storage API failures and retries passed mocked tests. Keep the unrelated untracked `docs/template-preview-sheet-design-handoff.md` outside this work commit. Q1.5 submission remains with the owner.

## December 3 — Safari unsupported network verification

- Owner reconnected on an unsupported network. Safari displayed the unsupported warning and the Reactive Lasna, Base Sepolia and Unichain Sepolia switch choices. Selecting Base Sepolia changed the displayed wallet state to supported Base Sepolia with the Testnet label. Wallet remains connected; no transaction was initiated.

## December 3 — Safari wallet menu verification

- Retried on-screen Safari using keyboard activation. The connected menu displayed Connected, Base Sepolia and Testnet. Disconnect showed a disabled Disconnecting state, then returned to Connect wallet with focus on that button. The wallet is now disconnected. The supported-network menu does not offer switching; unsupported-network and switch behavior remain unverified. No transaction was initiated.

## December 3 — Safari connected wallet check

- Owner connected a wallet in Safari. The shared header exposed a connected wallet with Base Sepolia and supported status. The wallet menu could not be opened through the computer-use window, which reported an off-screen window position; network switching and disconnect remain unverified. No wallet transaction, switch or disconnect was initiated.

## December 3 — APP1 storage checks and screenshot waiver

- Owner waived screenshots for this feature. Added `src/lib/storage/drafts.test.ts` to simulate failed database reads and writes followed by successful retries at the storage API boundary. `pnpm lint`, `pnpm typecheck`, `pnpm test` (156 Vitest, 85 Foundry, 13 optional fork skips), and `git diff --check` passed.
- The database is mocked in these tests, so browser error announcements and the Retry button were not exercised under a real IndexedDB failure. Safari showed a disconnected wallet and a working wallet picker, but no connected wallet; connected/network-switch states remain unverified. Safari keyboard focus reached both setup fields and Escape restored focus, but full focus cycling and full rendered-state contrast remain unverified. No commit or merge.

## December 3 — Safari accessibility verification

- In the existing Safari localhost tab, selected the page menu's confirmed 200% zoom. Workspace and savings preview were readable; scrolling reached Use Template. Escape closed the drawer and returned focus. Restored Safari zoom to its original 100%.
- Temporarily enabled macOS Reduce motion (originally off), opened and closed the Safari preview without visible drawer movement, and restored the preference to off. Keyboard reached both savings setup fields; complete focus cycling remains unverified because Safari's Tab behavior did not confirm every control.
- Screenshot was displayed through the computer-use tool but not saved. Simulated storage failure/retry, connected wallet/network switching, saved desktop/mobile screenshots and complete rendered-state contrast/focus checks remain open. No application changes in this pass.

## December 3 — APP1 additional accessibility checks

- Inspected rendered gallery colors and calculated contrast against the raised surface: muted text 7.36:1, foreground 18.07:1, violet focus 6.93:1 and input border 3.90:1. Primary foreground on violet is 4.70:1. These are representative token pairs, not a complete rendered-state contrast audit.
- Keyboard opened the savings drawer, reached its setup input, and Escape returned focus to the opener. The shared Button disables its transition under `motion-reduce`; the drawer has no movement transition. Actual reduced-motion emulation and a complete focus-trap audit remain unverified.
- Browser screenshot documentation exposes display but no supported file save operation. Browser zoom shortcut did not affect viewport or device ratio. IndexedDB failure injection is unavailable through the browser's read-only evaluation interface; connected wallet and network switching need a wallet session. Saved screenshots, simulated errors, actual 200% zoom, reduced-motion emulation and connected-wallet checks remain open. No product edits or commits in this pass.

## December 3 — APP1 remaining checks

- Follow-up review found the short-height dialog retained its outer scroll position on reopening. Reset both dialog and body scroll on preview open. At 320×400, scrolled the monitor preview, dismissed and reopened it, and observed both offsets at zero and the header visible.
- Checked all eight previews for their expected workflow block headings and requirements; Automatic Savings showed its release-backed setup fields. At 390px the mobile navigation opened, exposed all three routes and closed with focus return. The disconnected wallet picker opened and closed. Prior production guest-draft and responsive checks remain recorded below.
- After the fix, `pnpm lint`, `pnpm typecheck`, `pnpm test` (154 Vitest, 85 Foundry, 13 optional fork skips), `pnpm build`, and `git diff --check` passed. Follow-up review of the prior three audit repairs found no additional confirmed findings within current template scope.
- Remaining verification gaps: saved screenshots (browser screenshot API displayed images but no supported save operation), simulated storage failures and retry, connected wallet/network switch, actual 200% zoom and reduced-motion emulation, full rendered contrast and focus audit. Browser zoom shortcut did not change viewport or device ratio. These are not marked passed. No commit or merge.

## December 3 — APP1 production verification

- `pnpm build` passed with Turbopack outside the sandbox. Production `/app` rendered, all eight preview buttons opened drawers with requirements and workflow, Escape returned focus, guest Cross-chain Payment creation reached the editor and its draft appeared on returning to `/app`, and Start Blank opened a locally saved editor. At viewport widths 320, 390, 640, 768, 1024, 1280 and 1440, document scroll width equaled viewport width. Mobile, tablet and desktop screenshots were viewed but could not be saved with the available browser API. Earlier short-height drawer test reached the action at 320×400.
- Remaining acceptance gaps: saved screenshots, simulated draft failures and retry, complete all-template workflow and setup inspection, 200% zoom, reduced-motion emulation, contrast and focus audit, mobile drawer/menu, connected wallet and network interactions, and follow-up audit of the repairs. No commit or merge.

## December 3 — APP1 audit repairs

- Derived trigger, nested action and network summaries from draft data and chain configuration, with a generic presentation fallback for new template IDs. Added coverage for all eight drafts and an unknown ID. The drawer switches to whole-dialog scrolling at short heights.
- `pnpm lint`, `pnpm typecheck`, `pnpm test` (154 Vitest, 85 Foundry, 13 optional fork skips), and `git diff --check` passed. At 320×400 the Large Transaction Monitor drawer scrolled to its Use Template action. The prior build, screenshot and broader APP1 verification gaps remain open; no commit or merge.

## December 3 — APP1 implementation in progress

- Branch `codex/app-workspace-redesign`. Added workspace intro, draft styling, compact catalog cards and preview drawer. Presentation metadata and its focused test are under `src/features/templates/`. Existing storage and modal handlers remain in use.
- `pnpm lint`, `pnpm typecheck`, `pnpm test` (152 Vitest, 85 Foundry, 13 optional fork skips), focused presentation test and `git diff --check` passed. The test suite ran before the new focused test was added. Default `pnpm build` remained at compilation and was interrupted; its result is unverified.
- Browser inspected empty gallery and Large Transaction Monitor drawer at desktop width, including focus return on Close. Screenshot was displayed but not saved. Mobile, tablet, other previews, draft creation, error paths, zoom, reduced motion and wallet interactions remain unverified. Need complete validation and audit; APP1 checklist remains unchecked. No commit or merge.

## December 3 — APP1.1 in progress

- Branch `codex/app-workspace-redesign`. Added workspace intro and initial draft styling in `src/app/app/page.tsx` and `src/features/editor/DraftList.tsx`. APP1.1 remains unchecked: retry button, layout spacing, anchor, browser checks and screenshots remain to be completed and reviewed.
- `pnpm test` passed 152 Vitest and 85 Foundry tests, with 13 optional fork tests skipped. `git diff --check` passed. `pnpm build` remained at production compilation and was interrupted; build is unverified. Next: finish APP1.1 and verify it before requesting step review.

## December 3 — APP1 specification review

- Drafted APP1 against clean `main` at `4b19031` using the supplied design schematics, repository behavior and shared design system. The spec preserves the native drawer dismissal behavior, homepage anchor, wallet and guest flows, and requires saved screenshots and the supplied accessibility checks.
- Changed only `context/current-feature.md` and this handoff. No application edits, build, tests or browser verification at this gate. Next action is owner review of APP1 and its supplied copy, then `$implement` from the first unchecked step. Q1.5 remains with the project owner.

## December 3 — FTR1 footer specification

- Owner authorized `$complete`, merge and push after reviewing the recorded verification limits. FTR1 is complete; see the task evidence in `current-feature.md`. Preserve the existing task board and Q1.5 submission handoff.
- Owner supplied both GitHub destinations and directed continuation through review. FTR1 is implemented and audited on `feature/homepage-footer`; no actionable findings. Desktop and 320px screenshots inspected; no overflow, correct order, 44px-high targets and author keyboard focus observed. Text and focus token contrast calculated above AA thresholds. Actual 200% zoom, reduced-motion emulation, repository link focus and saved screenshot artifacts remain unverified. `pnpm lint`, `pnpm typecheck`, `pnpm test` (152 Vitest, 85 Foundry, 13 optional fork skips), `pnpm build` and `git diff --check` passed. GitHub icon uses a decorative inline SVG because the installed Lucide package lacks its brand icon. Ready for `$complete`; no commit or merge made.
- FTR1.1 is implemented on `feature/homepage-footer` and awaits review. The homepage-only footer shows the verified author profile; the repository link remains omitted because public availability is unverified. Desktop dev preview and accessibility tree showed the attribution and link. `pnpm lint` and `pnpm test` passed (152 Vitest, 85 Foundry, 13 optional fork skips). `pnpm build` remained at production compilation without further output and was interrupted; its gate is unverified. Mobile, focus, contrast and remaining acceptance checks are pending. No commit was made.
- Drafted FTR1 for review on `main`; no implementation or validation commands run. The supplied schematic defines the original footer design. The author profile is publicly accessible; the Git remote points to `almoloo/when`, but public repository availability could not be verified. Omit the project link until verified, as the handoff directs. Next: review the spec, then implement and validate the approved work. No commit, merge or deployment made.

## December 3 — CTA1 completion

- Owner authorized the work commit, merge and push. The closing CTA is implemented and audited with no actionable findings. The owner-run Turbopack build, lint, typecheck and tests passed; the production guest route and responsive previews were checked. Desktop and mobile screenshots were inspected in the browser but are not stored as files. The owner waived actual 200% zoom and reduced-motion checks for this and future features.
- Preserve the unrelated untracked `template-section-handoff.md`. Q1.5 submission remains with the owner.

## December 3 — CTA1 completion review

- Owner continued after the audit and review of the screenshot limitation. CTA1.1–CTA1.4 are recorded as reviewed. Desktop and mobile production screenshots were captured and inspected in the browser tool, but are not available as saved files. The owner waived actual 200% zoom and reduced-motion preference checks for this and future features.
- CTA1 is implemented and audited with no actionable findings. `pnpm lint`, `pnpm typecheck`, `pnpm test` (152 Vitest, 85 Foundry, 13 optional fork skips), and the owner-run default Turbopack build passed. Production browser checks covered the CTA at 1280px and 390px, guest navigation and keyboard focus; earlier isolated preview checks included 320px and 768px. The original untracked `template-section-handoff.md` is unrelated and must not be staged.
- Next: obtain explicit authorization for the CTA1 work commit. Merge and push each require separate authorization. Preserve the active Q1 submission records and unrelated feature history; do not reset the project task board to a generic stub.

## December 2 — CTA1 audit and owner verification preference

- The owner waived 200% zoom and reduced-motion preference checks for this and future features. This waives verification, not the existing accessibility behavior. Recorded the preference in `ai-interaction.md`.
- Read-only audit of CTA1 against `main` (merge base `e64fd91bbbc38001b3d01a9339f3cae39a57f252`) found no actionable code findings. Reviewed the homepage change, static ornament component, scoped stylesheet, shared button and catalog, relevant standards and the production browser evidence. Latest lint, typecheck, tests and owner-supplied Turbopack build passed; 13 optional fork tests skipped.
- Desktop and mobile captures were shown in the browser tool, but no screenshot files could be saved through its available API. CTA1.4 remains unchecked pending owner review of this evidence and the missing persistent captures. No commit, merge or deployment was made.

## December 2 — CTA1 production build verified

- The owner supplied a successful `next build` using Next.js 16.4.6 and Turbopack: compilation, TypeScript and all eight generated pages completed. The owner build resolves the earlier worker-port build blocker for this revision.
- Served that output locally and inspected the production CTA at 1280px and 390px. The dark panel, violet lighting, peripheral desktop workflows and mobile layout rendered, with no horizontal overflow at either width. The closing link opened the signed-out `/app` Drafts page. Captures were displayed in the browser but could not be saved to files; actual 200% zoom and emulated reduced motion remain open. CTA1.4 remains unchecked.

## December 2 — CTA1 desktop build retry

- Attempted to use the desktop Terminal for an unrestricted production build, but computer-use policy denied access to the Terminal app. The earlier escalated shell build still failed to bind the CSS worker port. The owner needs to run `pnpm build` in their terminal or provide an environment with accessible worker ports. Saved screenshots and actual 200% zoom remain unverified as recorded below.

## December 2 — CTA1 remaining checks retry

- Reopened the isolated preview and captured desktop and 390px mobile images in the browser tool. They were displayed for inspection but the browser API still provided no file-saving operation. Its available capabilities expose viewport sizing, not browser zoom or reduced-motion emulation. Firefox, Safari and System Settings did not expose a controllable window. Stopped the isolated preview after the retry. CTA1.4 remains open for saved artifacts and actual 200% zoom; the default Turbopack build still needs a successful unrestricted run.

## December 2 — CTA1 contrast verification

- The rendered primary button uses `rgb(9,9,11)` on `rgb(139,92,246)`, a 4.70:1 contrast ratio. Its hover token gives 7.31:1. A conservative calculation compositing the maximum strengths of both violet gradients over the raised surface gives muted text 5.53:1 and focus color 5.21:1; this is a bound rather than pixel sampling. The panel is static and the shared Button has a reduced-motion transition override, though preference emulation was unavailable.
- Captured desktop and mobile images in the browser session, but the available capture API has no file-saving operation. The browser ignored zoom shortcuts and Safari had no accessible window, so saved screenshot artifacts and actual 200% zoom remain open. Stopped the isolated preview server after inspection. CTA1.4 and the default Turbopack build remain open.

## December 2 — CTA1 keyboard verification

- Continued CTA1.4 in the isolated styled preview. Keyboard Tab from Browse templates reached the sole closing CTA, showing an unclipped 2px violet focus outline; Enter reached the signed-out `/app` Drafts page. The link measured 158 × 48px. The accessibility tree omitted the decorative workflows and exposed one CTA link. The panel reports no CSS animation; the shared Button disables transitions under reduced motion.
- Desktop and mobile screenshots were displayed for inspection but could not be saved as files with the available browser interface. Actual 200% browser zoom, emulated reduced motion and rendered contrast across the gradient and hover states remain unverified. The standard Turbopack build remains blocked by local worker port restrictions. CTA1.4 remains open.

## December 2 — CTA1 visual verification

- Owner continued after CTA1.3. In a clean isolated dev preview, the CSS module exported undefined classes under the configured loader. Replaced it with a section-prefixed stylesheet, then verified the panel, lighting and ornaments render. At 320, 390 and 768px the page had no horizontal overflow and the CTA was readable; the 1280px preview showed both peripheral flows. Guest CTA navigation to `/app` was verified previously. Browser screenshots were viewed but not saved as files.
- `pnpm lint`, `pnpm typecheck`, `pnpm test` (152 Vitest, 85 Foundry, 13 fork skips) and `pnpm exec next build --webpack` passed. The normal Turbopack build still failed binding its CSS worker port even on escalated retry. Actual 200% zoom, rendered contrast, reduced motion, focus ring and saved screenshots remain unverified. CTA1.4 stays open.
- Preview setup temporarily disrupted the shared dependency installation. Restored it successfully with `pnpm install --frozen-lockfile` and reran the above checks. The user-owned existing dev server was not stopped.

## December 2 — CTA1 workflow ornaments

- Owner continued after CTA1.2. Added static catalog-derived Savings and Recurring Payment fragments, category-tinted icons and connectors, with peripheral masks and responsive hiding. CTA1.3 awaits review and visual verification.
- `pnpm lint`, `pnpm test` (152 Vitest, 85 Foundry, 13 fork skips) and `pnpm exec next build --webpack` passed. The standard Turbopack build again failed binding its CSS worker port in the sandbox. The existing dev server requires a clean restart before reliable CSS module and responsive screenshots can be checked. CTA1.4 remains open.

## December 2 — CTA1 panel review

- On `codex/closing-homepage-cta`, the owner continued after CTA1.1. The signed-out closing link opened `/app`; the content step is approved. CTA1.2 adds a section-local surface, radial lighting and masked dots and awaits review and visual verification.
- `pnpm lint`, `pnpm test` (152 Vitest, 85 Foundry, 13 fork skips) and `pnpm exec next build --webpack` passed. The normal Turbopack build failed in the prior step because its worker could not bind a port, including an escalated retry.
- The existing development server showed the new content but resolved the new CSS module class as undefined after the separate build, so the visual panel could not be verified. Restart a clean dev server before checking responsive appearance. CTA1.3 ornaments and CTA1.4 acceptance evidence remain open.

## December 2 — T3 completion

- Owner accepted the remaining verification gaps and authorized commit, merge and push. Actual 200% zoom, reduced-motion emulation and a simulated save failure remain unverified. The gallery failure path and reduced-motion override were reviewed in source.
- The redesign and FAQ removal passed lint, typecheck, the Turbopack production build and tests (152 Vitest, 85 Foundry, 13 fork skips). Styled desktop and mobile captures are at `/private/tmp/when-t3-desktop.jpg` and `/private/tmp/when-t3-mobile.jpg`. The template preview regression test addresses the audit finding.
- Open `/` and choose Browse templates to try the signed-out gallery journey. Q1.5 submission remains with the owner.

## December 2 — T3 repair review

- Reviewed the audit repair against the three current priority drafts and rendered-card assertions. The test verifies exact trigger and branch structure and checks the corresponding omission and conditional labels in each card. The prior P2 drift finding is addressed; later draft-structure changes will require a deliberate preview/test update.
- The latest lint, typecheck, 152 Vitest tests, 85 Foundry tests and Turbopack build passed; 13 opt-in fork tests skipped. No application changes were needed in this review pass.
- The visual checklist stays open for actual 200% zoom and reduced-motion emulation. Gallery save-failure retry was inspected in source but not simulated. The supplied browser tooling did not provide these controls or a usable Firefox window. The user can review the existing screenshots and decide whether to accept these gaps.

## December 2 — T3 audit finding repaired

- Added `FeaturedTemplates.test.tsx` to check the actual priority drafts' trigger, ordered steps and branches against the abbreviated previews, including omission and conditional labels per card. A change to those draft structures now fails the check and prompts the preview to be reviewed. Component imports use relative paths so the existing Vitest setup can load it.
- `pnpm lint`, `pnpm typecheck`, `pnpm test` (152 Vitest, 85 Foundry, 13 fork skips) and `pnpm build` passed. The build used access to local worker ports.
- The previous audit's preview-drift finding is addressed. Actual 200% zoom, reduced-motion emulation and a simulated save failure remain unverified as recorded below. Next: review the repair and decide how to handle these outstanding evidence gaps.

## December 2 — T3 final audit

- Audited the active T3 scope against `main` (merge base `c8db0c0c67089e9b2de235c508605039df0949ba`), including the untracked section component, homepage, shared priority templates, block catalog and gallery. Third-party and generated files were excluded.
- P2: The abbreviated previews select nodes from drafts but hard-code omission and conditional labels by template identity. If a priority draft's steps or branches change, the preview can silently become inaccurate; there is no focused test guarding this relationship. Add a test against the actual priority drafts or derive these labels from structure before feature closure.
- Existing verification: lint, typecheck, Turbopack build and tests passed; 13 opt-in fork tests skipped. Styled screenshots and gallery navigation were checked. Actual 200% zoom, reduced-motion emulation and a simulated save failure remain unverified. Next: review the finding, repair and verify it, then finish the open review checks.

## December 2 — T3 remaining verification review

- Reviewed the gallery failure path: a rejected IndexedDB draft write reaches the catch handler, clears the in-flight guard, and presents the existing alert with retry available. This was source inspection, not a simulated failure.
- Section-local decoration has no animation. The shared CTA uses a reduced-motion transition override. Reduced-motion emulation was not available.
- A native Firefox zoom attempt failed because the automation session could not find a browser window. Actual 200% zoom remains unverified. The earlier viewport-width checks and screenshots remain valid at normal zoom.
- No new application changes in this pass. Owner review of these remaining evidence gaps is needed before checking off T3 visual review and closing the feature.

## December 2 — T3 build and contrast follow-up

- `pnpm build` passed with Turbopack outside the sandbox. `pnpm test` passed after the final visual repair: 151 Vitest, 85 Foundry, 13 fork skips. Lint and typecheck passed in the prior repair pass.
- Checked computed text colors against rendered solid backgrounds. Muted, trigger, data, action and logic text on the darkest block surface measure 6.91:1, 6.51:1, 6.97:1, 9.22:1 and 10.61:1 respectively. The faint preview background gradients were not separately sampled.
- Actual 200% zoom, reduced-motion emulation and a simulated save failure remain unverified. Section-specific decoration has no animation. Next: review these gaps with the owner before marking the visual and audit checklist complete.

## December 2 — T3 preview alignment follow-up

- Fixed the two reported visual deviations. The development browser showed all three preview panels at the same top coordinate and 280px height, with action, trigger and value token glows respectively. Refreshed desktop and mobile captures at `/private/tmp/when-t3-desktop.jpg` and `/private/tmp/when-t3-mobile.jpg`.
- The configured CSS loader produced undefined CSS module class names in the development browser. The section now uses local inline background styles and existing utilities, without a new global style. Lint and typecheck passed after the repair. Tests passed immediately before the final presentation-only adjustment (151 Vitest, 85 Foundry, 13 fork skips). Webpack production build passed after it with the existing dependency warning.
- Actual 200% zoom, detailed contrast, reduced-motion emulation, simulated save failure, and default Turbopack build remain unverified. Next: review the repair and decide how to resolve those verification gaps before completion.

## December 2 — T3 accessibility and audit follow-up

- The styled browser confirmed the Browse templates focus ring and that the section has one interactive element. The accessibility tree exposes ordered blocks, omitted steps, conditional labels and networks. Section-local CSS has no animation. Gallery save-error handling remains present in source; failure was not simulated.
- Browser zoom shortcuts did not change viewport width or device pixel ratio. Actual 200% zoom, detailed composited contrast and reduced-motion emulation remain unverified. A new default build attempt remained at compilation and was interrupted; the earlier Webpack build passed.
- Read-only review found that preview top edges differ slightly between cards and the dot glow is shared violet rather than category-specific. Other acceptance checks remain subject to the above evidence gaps. Next: owner review of these deviations and gaps, then complete visual review and final audit.

## December 2 — T3 visual review in progress

- The existing development server on port 3000 produced a styled preview. Browser measurements at 320, 375, 640, 768, 1024, 1280 and 1440px showed document width equal to viewport width and all three cards present. Captured full-page screenshots at `/private/tmp/when-t3-desktop.jpg` and `/private/tmp/when-t3-mobile.jpg`.
- Browse templates reached the gallery. Automatic Savings preview opened, dismissal restored focus, and Use Template created a local draft and navigated to its editor. This created a local browser draft.
- Actual 200% zoom, detailed contrast, reduced-motion and focus inspection, save-error behavior and final audit remain open. Next: review the screenshots and finish these checks. Do not mark visual review complete yet.

## December 2 — T3 cards awaiting review

- Added `FeaturedTemplates.tsx` and its local CSS, using the priority templates, actual draft nodes, catalog labels and chain registry. The homepage mounts the new cards. Conditional actions and omitted steps are identified in the accessible content.
- `pnpm lint`, `pnpm typecheck`, `pnpm test` (151 Vitest, 85 Foundry, 13 fork skips) and `pnpm exec next build --webpack` passed. Webpack retained the dependency warning. The browser accessibility tree showed all three cards and network labels; the Webpack page did not load Tailwind styling, so visual fidelity and screenshots remain unverified.
- Next: owner review of cards, then styled responsive, accessibility and navigation checks, screenshots and final audit. Default build remains unverified after the previous stall.

## December 2 — T3 shell awaiting review

- Branch `feature/homepage-template-redesign`. The homepage has the new section heading, supporting text and gallery CTA, and the FAQ has been removed. The overview route description reflects that removal. Existing cards are retained for the next step.
- `pnpm test` passed 151 Vitest and 85 Foundry tests, with 13 fork tests skipped. `pnpm build` stalled during compilation and was interrupted; `pnpm exec next build --webpack` passed with the existing dependency warning. Browser navigation and screenshots remain unverified.
- Next: owner review of the shell, then implement the cards and previews. No commit was made.

## December 2 — T3 ready for spec review

- On `main`, drafted T3 in `context/current-feature.md` against the supplied sectional schematic. The direct FAQ removal request controls the scope. The spec records the corresponding proposed overview edit and the more precise customization reassurance.
- Next: owner review of T3 and proposed copy, then use `$implement` from the first checklist item. Browser screenshots, app validation and audit belong to the implementation pass. No application changes or live actions in this pass.

## December 2 — HOW1 preview step in progress

- Branch `feature/how-it-works-redesign`. Owner approved the shell, trigger and activation steps. Added the Automatic Savings preview in `src/components/landing/HowItWorksPreviews.tsx` from the actual template sequence and catalog. It awaits owner review. Visual effects, browser and accessibility checks remain.
- `pnpm test` passed 151 Vitest and 85 Foundry tests, with 13 fork tests skipped. Default build failed twice when the CSS worker could not bind a local port; `pnpm exec next build --webpack` passed with a dependency warning. No browser evidence yet. Next: review the workflow preview, then complete visual and accessibility checks.

## December 2 — HOW1 visual review

- Added local static dot grids and violet/blue glows. At 320, 375 and 768px the cards stack without document overflow; at 1024 and 1440px the three cards align and have equal heights. The accessibility tree exposes preview text and the section contains no focusable preview controls. Inspected 320px and 1440px screenshots in the browser, but did not save them.
- `pnpm lint`, `pnpm typecheck`, and `pnpm test` passed (151 Vitest, 85 Foundry, 13 fork skips). Default `pnpm build` again failed to bind a CSS worker port in the sandbox; `pnpm exec next build --webpack` passed with a dependency warning. Actual 200% zoom, reduced-motion emulation, composited contrast and saved screenshots remain unverified. The review and repository gate checklist items remain open. Next: owner review and complete remaining verification.

## December 2 — HOW1 accessibility follow-up

- Browser accessibility tree shows the selected trigger, four ordered workflow blocks and activation requirements. The section has no focusable preview controls. Browser zoom shortcuts did not change the viewport or pixel ratio, so actual 200% zoom remains unverified. No screenshots were saved.
- Checked rendered theme colors against their card backgrounds: muted 6.91:1, trigger 6.51:1, data 6.97:1, action 9.22:1, activation text 4.70:1, and trigger text on its tint 5.42:1. The section-specific CSS has no animation or transitions; preference emulation remains unverified. Browser viewport override was reset.
- Next: obtain actual zoom and reduced-motion browser evidence and save screenshots, then finish the review checklist. Default Turbopack build remains blocked by local worker port restrictions as recorded above.

## December 2 — HOW1 native browser attempt

- Opened the local page in Firefox and the zoom menu reported 200%. The computer-use session then lost its window during the visual inspection, so readability and overflow at that zoom were not verified. Attempted to restore zoom, but the session did not confirm the reset; Firefox may retain 200% zoom for localhost. Screenshots and reduced-motion emulation remain outstanding.

## December 2 — HOW1 owner waived zoom

- Owner waived the 200% zoom check. The local preview effects are static and contain no animation, transitions or transforms. Reduced-motion preference emulation and saved screenshots were not available in the browser session; visual inspection at 320px and 1440px was completed in the earlier review.
- The current implementation is ready for owner review with the documented default build and visual evidence gaps. The source-derived compact workflow preview avoids changing the shared renderer and template. No commit was made.

## December 2 — HOW1 implementation review

- Reviewed the section and its new preview component and CSS against HOW1, the design system and product constraints. No actionable code finding identified. The reviewed diff is uncommitted on `feature/how-it-works-redesign`, based on `f281152eae09d523ef59438f3d6bcded37142ff9`; unrelated untracked handoff document was preserved.
- Retried `pnpm build` with elevated execution; the CSS worker still failed to bind a local port. The Webpack production build, lint, typecheck and tests passed in the previous review. Owner waived zoom; saved screenshots and reduced-motion preference emulation remain unverified. Next: owner review of these gaps and implementation; do not mark the remaining checks complete without evidence.

## December 2 — HOW1 completion

- Owner reported a successful default Turbopack production build on the current work. Lint, typecheck, 151 Vitest tests and 85 Foundry tests passed in the implementation session, with 13 fork tests skipped. Owner waived zoom verification. Saved screenshots and reduced-motion preference emulation remain unverified; preview effects are static. The previously recorded audit found no actionable code findings.
- Owner authorized merge and push. The implementation uses a section-local compact projection of the Automatic Savings template and catalog, with 320px preview regions for legibility. The existing page container and template defaults are unchanged.

## Resume here

HOW1 is proposed on `main` in [the feature spec](current-feature.md#task-how1--homepage-how-it-works-redesign). The current page container takes precedence over the brief’s outdated width. Next: owner review, then $implement from the first checklist item. This is a documentation pass. Browser checks and project validation are pending implementation.

FIX-01, FIX-02 and FIX-03 are complete. DS1 is complete. The project owner is handling Q1.5.

1. Read root `AGENTS.md` and the active task in `context/current-feature.md`.
2. Q1.1 through Q1.4 are approved. The owner authorized merging and pushing the release package to `main`. Q1.5 remains tracked in the Q1 spec.
3. HDR1 is complete with owner-accepted verification gaps. Q1.5 remains with the project owner.

## December 2 — FIX-04 completion

- The owner supplied a successful Next.js 16.4.6 Turbopack production build for the current revision and authorized merge and push. Lint, typecheck and tests passed in the implementation session.
- The outer layouts for Home, App and My Flows aligned with the header at 320, 768 and 1440px. Nested routes use those same layouts, but their loaded data-dependent content was not observed because the browser remained in loading states.

## December 2 — FIX-04 completion safety check

- The owner requested merge and push. A fresh `pnpm build` retry with escalated permissions failed because the Turbopack CSS worker could not bind a local port (`EPERM`).
- The current revision still needs a successful production build and loaded nested-route verification before completion under the explicitly invoked `$complete` workflow. No commit, merge or push was made.

## December 2 — FIX-04 implementation

- Branch `codex/fix-page-alignment`. Updated the outer main classes in `src/app/page.tsx`, `src/app/app/layout.tsx` and `src/app/flows/layout.tsx` to match the shared header width and gutters.
- On Home, App and My Flows, browser measurements at 320, 768 and 1440px matched the header container edges and padding with no document overflow. Nested editor and flow-detail routes rendered their loading states; their data-dependent content and guest draft creation remain unverified in this browser session.
- `pnpm lint`, `pnpm typecheck` and `pnpm test` passed (151 Vitest, 85 Foundry, 13 fork tests skipped). `pnpm build` failed in both sandbox and escalated retry when Turbopack could not bind a local port. User previously ran the production build successfully outside this environment for the prior revision, but this revision needs its own build.
- Next action is obtain the current production build result and verify the loaded nested states, then review the change. No commit was made.

## December 2 — FIX-04 scope

- Scoped header and page container alignment in `context/current-feature.md`. The shared header uses `max-w-7xl px-4 md:px-6`; the homepage, builder layout and flows layout currently use narrower widths and different gutters.
- Next action is owner review of FIX-04, followed by `$implement`. No application code was changed.

## December 2 — HERO1 completion

- The owner authorized completion, merge and push after reviewing the recorded verification gaps. Reduced-motion preference emulation and a full cross-browser breakpoint matrix remain unverified. The desktop height target is exceeded slightly when counting both top and bottom spacing.
- The owner supplied a successful Turbopack production build. Lint, typecheck and tests passed in the implementation session, with 151 Vitest and 85 Foundry passes and 13 fork tests skipped.

## December 2 — HERO1 implementation audit

- Reviewed the HERO1 diff and adjacent renderer, template, shared Button, design rules and acceptance evidence against local `main` merge base `c6e62269ca5875d32415dbbf62903702500334a8`. No committed branch delta or actionable code findings. `git diff --check` passed.
- Validation evidence is recorded below. Reduced-motion preference emulation and a full cross-browser breakpoint matrix remain unverified. The hero contains no decorative animations, and the shared Button includes a reduced-motion transition override.
- Implementation is ready for owner review with these stated verification gaps. No commit or merge was made.

## December 2 — HERO1 cross-browser follow-up

- Opened the local development app in native Firefox and Safari. At desktop width both showed the real trigger and a gradual fade without a visible bottom edge. Firefox at 200% zoom stacked the copy and preview with readable content and no observed overlap. Browser zoom was restored.
- Calculated approximate composited supporting text contrast as 10.70:1 against the page and 10.37:1 against the raised surface. The example label measured 7.36:1 against the raised surface and focus ring 7.31:1 against the page. These calculations use the rendered theme colors and alpha.
- The hero has no decorative CSS animations. Reduced-motion preference emulation was not available, and a full cross-browser breakpoint matrix was not performed. The desktop content height at 1440px is 475px plus 48px top spacing, slightly above the 520px target when counting both top and bottom spacing. The target is not a fixed height.

## December 2 — HERO1 accessibility follow-up

- Confirmed the hero CTA has a visible keyboard focus ring in the in-app browser. The hero subtree has no CSS animations in its computed styles.
- Calculated contrast for rendered solid colors against the page background: accent 7.31:1 and muted text 7.76:1. The primary CTA label against its fill is 4.70:1. Other composited text and focus boundaries remain unmeasured.
- The available browser inventory contains the in-app browser only. Firefox and Safari checks remain open. The browser zoom shortcuts did not produce observable enlargement, so 200% zoom remains unverified. Reduced-motion emulation remains unverified.

## December 2 — HERO1 owner build evidence

- The owner supplied a successful `next build` output for Next.js 16.4.6 using Turbopack. Compilation, TypeScript, page generation and finalization passed. This supersedes the earlier sandbox port-binding failure for the production build.
- The accessibility tree exposes the hero heading, example title, description and full textual workflow equivalent. Firefox, Safari, 200% zoom, reduced motion and measured contrast remain unverified.

## December 2 — HERO1 responsive verification

- Replaced the CSS module with hero-local Tailwind styles after observing that the configured CSS loader did not apply module classes. The running Turbopack development app shows the bounded fade and real renderer.
- Browser checks at 320, 375, 768, 1024 and 1440px found no horizontal overflow. Preview heights were 300, 300, 360, 420 and 420px. At 1440px the hero content measures 475px plus 48px top padding. The 320px and 1440px appearances were inspected. The visual preview contains no focusable controls, and Enter on the hero link opened the guest builder.
- Lint, typecheck and tests passed after the change (151 Vitest, 85 Foundry, 13 fork tests skipped). Default build still fails when the loader attempts to bind a port, including an escalated retry. Firefox, Safari, 200% zoom, reduced motion and measured contrast remain unverified. Checklist remains open pending those checks and review.
- Next action is verify the default build in an environment permitting the loader to bind and complete remaining visual/accessibility checks.

## December 2 — HERO1 preview implemented

- Added `src/app/hero.module.css` and the real preview wrapper in `src/app/page.tsx`, with responsive mask, glow and accessible text equivalent.
- `pnpm lint`, `pnpm typecheck` and `pnpm test` pass. Webpack build passes with a dependency warning, but its rendered page lacks Tailwind utilities in this project, so it cannot serve as visual evidence. Default Turbopack build remains blocked by local port permissions.
- Browser accessibility tree shows one headline, the example heading and the complete text equivalent. Responsive screenshots, keyboard activation, fade quality, contrast and cross-browser checks remain unverified. Checklist stays open.
- Next action is obtain a working Turbopack server, inspect at specified widths, repair any visual or accessibility defects, and run the default build.

## December 2 — HERO1 implementation started

- Branch `codex/compact-homepage-hero`. The first composition and copy change is in `src/app/page.tsx`; all HERO1 checklist items remain open pending rendered evidence and review.
- `pnpm lint`, `pnpm typecheck` and `pnpm test` passed (151 Vitest, 85 Foundry, 13 fork tests skipped). `pnpm build` failed twice because Turbopack could not bind a local port, including the escalated retry.
- Next action is resolve build environment access, inspect the first step in a browser and complete the preview fade and accessibility work.

## December 2 — HERO1 spec review

- Worktree on `main`. Added the HERO1 scope, checklist and review evidence requirements to `context/current-feature.md`.
- Inspected the homepage, renderer interface, template data, design tokens and package scripts. Browser and validation checks are pending implementation.
- Next action is owner review of HERO1, then `$implement` from the first checklist item.

## December 2 — HDR1 completion

- The owner authorized commit, merge and push and waived the outstanding zoom, reduced-motion, account-change, connection-rejection, connection-error visual and saved comparison screenshot checks. These remain unverified.
- The default Turbopack build, lint and tests passed in the completion session. Tests passed 151 Vitest and 85 Foundry cases with 13 fork tests skipped. Audit repairs and their browser evidence are recorded below.

## December 2 — HDR1 audit repairs

- Constrained mobile connection errors to the viewport with fixed side insets and made the mobile navigation sheet vertically scrollable. At 320×180, the sheet reported 256px of scrollable content, and keyboard focus reached My Flows with the sheet scrolled to reveal it. The connection failure itself was not reproduced in the browser.
- Lint, typecheck, 151 Vitest tests, 85 Foundry tests, and the Webpack build passed, with 13 fork tests skipped. Initial typecheck conflicted with the concurrently running build; rerunning it after the build passed. Default Turbopack build remains unverified for this revision.

## December 2 — HDR1 rendered contrast review

- Inspected the desktop editor header and calculated contrast from its rendered colors. Inactive navigation measured 7.76:1, active navigation 14.27:1, and the Connect wallet label 4.70:1. The App section was visibly active on the nested draft route.
- Actual 200% zoom, reduced-motion rendering, account changes, connection rejection, and saved comparison screenshots remain unverified. The local Header verification draft remains in the browser.

## December 2 — HDR1 navigation regression checks

- Added seven Vitest cases for the root and nested App/Flows active-link logic, including nonmatching path-segment prefixes. Lint, typecheck, 151 Vitest tests, 85 Foundry tests, and the Webpack build passed, with 13 fork tests skipped.
- The owner’s successful normal Turbopack build preceded this behavior-preserving extraction. Actual 200% zoom, reduced-motion rendering, account changes, connection rejection and screenshots remain unverified.

## December 2 — HDR1 draft preservation verification

- Created a local draft named Header verification, connected a testnet wallet, disconnected it from the header, navigated to App and reopened the same draft with its name intact. Focus returned to Connect wallet after disconnect. The test draft remains in the browser. No transaction or signature was requested.
- Actual 200% zoom, reduced-motion rendering, connected account changes, connection rejection and screenshots remain unverified.

## December 2 — HDR1 supported wallet and disconnect verification

- The owner switched the connected wallet from the unsupported chain to Base Sepolia using the header. The trigger reported Base Sepolia as supported, and the menu displayed the network and Testnet label. Arrow Down selected Disconnect wallet. Activating it showed Disconnecting before the Connect wallet button returned with keyboard focus.
- After disconnect, the guest gallery remained usable and the Automatic Savings preview opened and dismissed with Escape and focus returned. The browser contained no drafts, so draft preservation was not directly verified in this run. No transaction or signature was requested.
- Actual 200% zoom, reduced-motion rendering, connected account changes, connection rejection, screenshots and populated-draft preservation remain unverified.

## December 2 — HDR1 connected wallet verification

- The owner connected a wallet on an unsupported chain in the development browser. The header showed the actual account and unsupported status. The dropdown showed the account, connection status, chain ID, warning, configured testnet choices and disconnect action. Arrow Down focused the first switch action. At 320px the menu fit with an 8px viewport margin and no page-wide overflow. Escape closed it and returned focus to the wallet trigger.
- Supported-chain switching, disconnect, connected zoom/reduced-motion and screenshot checks remain pending. No wallet switch, transaction or signature was requested during this check.

## December 2 — Development server recovery

- The user reported the dev server’s missing Tailwind loader error. The loader file existed and resolved from the current installation. Restarted the stale server process and confirmed the homepage and Connect wallet button render at localhost:3000. No application files were changed for this recovery.

## December 2 — HDR1 accessibility follow-up

- Inspected the production mobile header at 390px. A browser zoom shortcut did not change the viewport or device pixel ratio, so actual 200% zoom remains unverified. The browser reported reduced motion disabled. The production stylesheet contains reduced-motion rules, but their behavior under the preference remains unverified.
- Remaining checks require a connected wallet or an injectable read-only wallet fixture, plus actual zoom and reduced-motion testing. The in-app browser does not expose a fixture-injection API.

## December 2 — HDR1 production build and layout verification

- The owner ran the default `pnpm build` successfully on this revision using Turbopack, including TypeScript and eight generated pages.
- On that production output, the disconnected header measured 64px at 320px and 390px and 72px at 768px. The checked pages had no document-wide overflow at those widths. The mobile dialog opened with focus on Close, Tab moved to Home, and Escape returned focus to the menu trigger. Navigation reached App and My Flows, and the latter showed its disconnected wallet gate. The production primary button resolved to foreground #09090B on #8B5CF6, previously calculated at 4.70:1.
- Connected wallet, network switching and disconnect interaction, connected dropdown behavior, actual 200% zoom, reduced motion and screenshots remain unverified. HDR1 acceptance remains open.

## December 2 — HDR1 pending-action review

- Disabled network switching while disconnecting and disabled disconnect while a network switch is pending. Added an accessible description to the mobile navigation dialog.
- Lint, typecheck, 144 Vitest tests, 85 Foundry tests, and the Webpack build passed, with 13 fork tests skipped.
- The existing development server holds the project lock and requires restart after the dependency reinstall. Normal Turbopack build remains blocked by local worker port restrictions. Connected-wallet interaction, visual and zoom checks remain outstanding.

## December 2 — HDR1 unknown-network handling

- Missing chain IDs now show Network unknown instead of Unsupported network. Known testnet IDs use configured metadata if the wallet provider has not supplied a chain object. Added mocked render checks for both states.
- Lint, typecheck, 144 Vitest tests, 85 Foundry tests, and the Webpack build passed, with 13 fork tests skipped. Connected-wallet browser interactions, zoom, contrast, screenshots and normal Turbopack build remain unverified.

## December 2 — HDR1 wallet state regression checks

- Added three server-rendered Vitest checks using mocked wallet and menu primitives. They cover the actual connected address and testnet label, an unsupported chain with explicit switch choices, and suppression of repeated connection requests while the picker is open. They do not prove browser interactions or a real wallet connection.
- Lint, typecheck, 142 Vitest tests, 85 Foundry tests, and the Webpack build passed. Thirteen fork tests skipped. Normal Turbopack build and connected-wallet browser checks remain unverified.
- Correction to the earlier entry: the dependency versions are resolved in the lockfile but the manifest uses caret ranges. An attempt to pin exact versions triggered package verification that could not finish, so the prior manifest and installation were restored.

## December 2 — HDR1 code review continuation

- Reviewed the header and wallet changes against the design brief. Moved switch and disconnect errors into the open Radix menu so the modal accessibility tree can expose them.
- `pnpm lint`, `pnpm typecheck`, `pnpm test`, and the Webpack build passed. Tests passed 139 Vitest and 85 Foundry cases with 13 fork skips.
- Remaining acceptance gates require a working Turbopack build and a connected wallet or an injectable read-only wallet fixture. The available browser control cannot install the existing fixture, and this environment cannot bind the Turbopack CSS worker port. Menu focus, chain changes, disconnect, connected mobile overflow, zoom, contrast and screenshots remain unverified. HDR1 remains open.

## December 2 — HDR1 accessibility continuation

- Exposed the connecting state through the wallet button’s accessible name and busy state. Made the root header fallback match the mobile height and constrained the wallet dropdown to the available viewport height.
- `pnpm lint`, `pnpm typecheck`, `pnpm test`, and the Webpack build passed. Tests passed 139 Vitest and 85 Foundry cases with 13 fork skips. The normal Turbopack build still failed to bind a local CSS worker port, including an escalated retry.
- Connected-wallet and supported-network interaction, menu keyboard behavior with a provider, zoom, contrast, screenshots and normal Turbopack build remain unverified. HDR1 acceptance stays open.

## December 2 — HDR1 wallet verification continuation

- The production Webpack build opened the Reown picker from the header. The trigger stayed disabled while the picker was open and became available after Escape. The read-only injected-wallet fixture requires a browser-debugging API unavailable in this session, so actual connected, unsupported-chain and disconnect behavior remain unverified.
- Replaced the network select inside the wallet menu with keyboard-navigable Radix menu items and use AppKit picker state to suppress repeated requests. Pinned header dependencies. Lint, typecheck, 139 Vitest and 85 Foundry tests, and Webpack build passed. Thirteen fork tests skipped. The default Turbopack build still failed to bind a CSS worker port.
- Reinstalling dependencies left the already-running development server with stale module references. Its owner can restart that server to clear its current build error. No server process owned by the user was stopped.

## December 2 — HDR1 verification continuation

- Checked disconnected header widths at 320, 390 and 768px. Header heights were 64px at mobile widths and 72px at 768px, with no document overflow on the checked pages. Mobile menu navigation reached App and My Flows, and the menu closed.
- Improved the loading control footprint, short address on narrow screens and focus restoration after disconnect. Lint, typecheck, 139 Vitest tests, 85 Foundry tests and the Webpack build passed. Thirteen fork tests skipped.
- Connected wallet, account/chain changes, disconnect, supported-network switching, full keyboard flow, zoom, contrast, screenshots and normal Turbopack build remain unverified. HDR1 acceptance steps remain unchecked.

## December 2 — HDR1 responsive header progress

- Added responsive navigation and a Radix dialog, plus a provider-backed wallet menu with unsupported-network selection and disconnect. Installed Radix dialog and dropdown primitives and Lucide icons.
- `pnpm lint`, `pnpm typecheck`, `pnpm test` and the Webpack build passed. Tests passed 139 Vitest and 85 Foundry cases with 13 fork skips. The existing development server showed the mobile menu at 320px, and Escape returned focus to its trigger.
- Default Turbopack build remains blocked by local worker port restrictions. Real wallet states, 390px/desktop layout, overflow, zoom, contrast, full keyboard flow and acceptance checklist remain unverified. HDR1 steps remain unchecked pending review and evidence.

## December 2 — HDR1 implementation started

- Branch `codex/shared-header`. Mounted the existing header at the root and updated desktop navigation. Mobile navigation and wallet menu remain to implement.
- `pnpm test` passed 139 Vitest and 85 Foundry tests, with 13 fork skips. Lint and typecheck passed. Webpack build passed with the existing dependency warning. Default Turbopack build failed to bind its CSS worker port, including an escalated retry. Browser verification remains pending. HDR1.1 remains unchecked.

## December 2 — HDR1 header specification

- Drafted on `main` at `1eefd6a`. Reviewed the supplied header brief, existing landing and nested layouts, DS1 tokens, shadcn Button, wallet hydration/session modules and chain configuration.
- The task spec in `context/current-feature.md` covers the root header, responsive navigation, real wallet states and accessibility verification. It calls for adding the missing shadcn Sheet and DropdownMenu with the dependencies needed by those controls.
- Pending owner approval. Changes are limited to the task board and handoff. Implementation, acceptance checklist, validation commands and browser verification are pending.

## December 2 — DS1 theme specification

- The owner reviewed the visual result and accepted the remaining verification gaps for completion. The normal Turbopack build passed on the owner’s machine. Lint, typecheck and tests passed. Actual 200% zoom, interactive hover and disabled states, reduced-motion rendering and saved baseline comparisons remain unverified.

- Additional production review verified the landing's Browse templates link reaches `/app#templates-title`, and its FAQ disclosure opens and closes with keyboard input. At a 640 px viewport the landing reflowed without horizontal overflow. An sRGB calculation using the specified 12% category tints over the card surface gave text contrast ratios of 5.42:1 Trigger, 8.28:1 Condition, 5.77:1 Value and 7.39:1 Action. The primary foreground/fill ratio was 4.70:1 and input border against the raised surface was 3.90:1. This viewport check does not establish actual browser zoom behavior. Baseline screenshots, actual 200% zoom, interactive hover/disabled and reduced-motion rendering remain unverified.
- Continued DS1 review using the audit skill against the current branch and working tree. No new code-level finding was identified. On the owner-built production app, the focused primary action resolved to the violet `#a78bfa` outline with a 2px offset after its transition. The compiled production CSS contains the primary hover and active rules, disabled opacity rule and reduced-motion transition override. Those CSS checks establish that the rules were emitted, while interactive hover/disabled and actual reduced-motion rendering remain unverified. `git diff --check` passed.
- Continued production-browser review on the owner-built dark-only revision. The README's public Lasna workflow loaded without a wallet, showing its Ended status and deployed Trigger and Action blocks. Computed card background was `rgb(24, 24, 27)`, Trigger text `rgb(167, 139, 250)` and Action text `rgb(52, 211, 153)`. At 320 px the deployed page had no page-wide horizontal overflow. The landing primary action showed visible keyboard focus. The browser's attempted zoom shortcut did not alter the viewport, so 200% zoom remains unverified. No on-chain transaction was sent.
- The owner ran the default Turbopack build successfully for the dark-only revision. The production browser resolved the canvas to `rgb(9, 9, 11)`, the primary action to `rgb(139, 92, 246)`, the trigger label to `rgb(167, 139, 250)`, native `color-scheme` to `dark`, and technical text to Geist Mono. The landing had no page-wide horizontal overflow at 320 or 768 px. Keyboard Tab showed a visible navigation focus outline. Prior production checks cover the guest template preview, draft reload, wallet gate and 390 px preview. Screenshots comparing the original baseline, deployed read-only view, 200% zoom, reduced motion and Button states remain to verify.
- The owner selected a dark-only interface. The stylesheet now applies the dark palette and native dark controls regardless of system preference, and the remaining system-dependent color utilities on the landing use semantic tokens. Updated the design system, coding standards and DS1/HDR1 specifications. `pnpm lint`, `pnpm typecheck`, `pnpm test` and the Webpack build passed. Tests had 139 Vitest and 85 Foundry passes with 13 optional fork skips. The normal Turbopack build and a browser check of the new dark-only CSS remain pending for this revision.
- The owner ran the default Turbopack build successfully for the latest Button and workflow styling changes, including TypeScript and eight generated pages. In the production browser at the default dark preference, the landing showed semantic primary and block colors. Open builder reached the guest gallery. Automatic Savings preview opened and closed with focus returned to its trigger, cloning opened the editor, and the draft reloaded. My Flows displayed its disconnected wallet gate. At 390 × 740 the preview fit the viewport with no page-wide horizontal overflow. The browser check created a local test draft on the isolated port. Light-mode, other viewport/zoom and reduced-motion checks, Button states, deployed read-only rendering, and before/after screenshots remain open. No DS1 step marked complete yet.
- Continued DS1.3 at the owner's request. Shared workflow blocks now use semantic category tints and card surfaces in all renderer modes. Editor error, field and sorting styles and gallery/history sheet surfaces use theme roles. `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm exec next build --webpack` passed. Tests had 139 Vitest and 85 Foundry passes with 13 optional fork skips. The normal Turbopack build still failed because its CSS worker could not bind a port. The Webpack build has the prior `ox` warning and does not verify Tailwind processing. All DS1 steps remain unchecked pending current Turbopack and browser evidence, including light mode and baseline comparisons.
- Continued DS1 on `codex/shared-theme` at the owner's request. Added shadcn configuration, a shared Button and class-merging helper, and adopted semantic surfaces and Button variants on existing landing actions and the builder header. `pnpm lint`, `pnpm typecheck` and `pnpm test` passed (139 Vitest, 85 Foundry, 13 fork skips). Turbopack again failed to bind its CSS worker port, including the escalated retry, so the latest Button changes lack a verified production build and browser evidence. DS1.1 and DS1.2 remain unchecked. The previous owner build predates the Button changes. Light-mode, utilities and baseline screenshots remain open.
- The owner ran the default Turbopack production build successfully, including TypeScript and all eight generated pages. A browser check of the resulting production build showed the dark background as `rgb(9, 9, 11)`, the primary token as `#8b5cf6`, Geist Sans as the body font and the Geist Mono variable present. The homepage hero wraps differently with Geist. Light mode, representative utility rendering and baseline screenshots remain to verify. DS1.1 remains unchecked pending review.

- DS1.1 started on `codex/shared-theme`. Added semantic light/dark CSS tokens, radii and Geist font wiring, and pinned `geist` 1.9.2. `pnpm test` passed 139 Vitest and 85 Foundry tests, with 13 fork tests skipped. The normal Turbopack build failed because its CSS worker could not bind a port, including an escalated retry. Baseline screenshots were not captured before the edits, and rendered CSS, font appearance and contrast remain unverified. Review the diff and recover baseline captures from the unmodified commit before proceeding. DS1.1 remains unchecked.
- Follow-up verified `pnpm lint`, `pnpm typecheck` and `pnpm exec next build --webpack` pass. The Webpack build retains the existing `ox` dependency warning and does not prove Tailwind CSS was processed. The existing development server served the old global stylesheet while loading the new font variables. Browser computed styles exposed that `body` needed the Geist variable directly, which was corrected. A separate dev server could not start because another Next.js server holds the project lock. Capture baseline and themed views in a functioning Tailwind server and run the normal Turbopack build before approving DS1.1.
- An isolated server attempt could not resolve Next.js through a symlink outside its Turbopack root. pnpm modified the shared dependency installation during that attempt, so the workspace installation was restored with `pnpm install --frozen-lockfile`. No visual or production CSS verification resulted from the isolated attempt.
- Proposed the shared Tailwind v4 and shadcn theme from `when-design-system.md`. Retained automatic light/dark selection, added a proposed light palette and strengthened the dark input border for contrast. Scoped migration to existing surfaces and the shared workflow renderer.
- Recorded reusable rules in `context/design-system.md` and linked them from `AGENTS.md`, the frontend coding standards and DS1. Future UI specs should use this reference.
- Drafted on `main`. Scoping checked the current stylesheet, route consumers, shadcn theme/configuration docs and key sRGB contrast pairs. Implementation, visual checks and production build are pending approval.
- The pre-existing untracked homepage brief remains under `docs/`. Review DS1 in `context/current-feature.md` before proceeding. No app or network changes were made.

## December 2 — FIX-03 audit repair

- On `codex/fix-wallet-hydration`, mounted a single client-only Wagmi `Hydrate` component in the root layout. The wallet header, My Flows, owner controls and deployment review share the config via Wagmi context and no longer hydrate it when mounting.
- Chromium verified the signed-out prompt and zero render warnings. A read-only injected wallet stayed connected through gallery navigation, opening a blank draft, opening deployment review and returning to My Flows. The browser recorded zero reads of `wagmi.store` during these transitions. Full reload reconnected and loaded the owner view. Disconnect cleared the view and persisted through another reload. No transaction or signature was requested.
- `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build --webpack` passed. Vitest passed 139 tests and Foundry passed 85 with 13 optional fork skips. The audit repair was verified using Webpack. The default Turbopack build remains outstanding after the prior local port failures.
- The owner approved completion, squash merge and push. Final lint, typecheck, 139 Vitest tests, 85 Foundry tests and the Webpack production build passed. Thirteen optional fork tests skipped. Default Turbopack again hit the local CSS worker port restriction.

## December 2 — FIX-03.1 implementation review

- On `codex/fix-wallet-hydration` from `3246456`, enabled `ssr: true` in the shared Wagmi adapter in `src/lib/wallet/wallet-session.tsx`. Wagmi now hydrates and starts reconnecting after mount. The callers continue to load the wallet SDK client-side.
- Chromium captured two instances of the reported warning on the baseline. With the fix, direct guest load, reload, and navigation from `/app` showed the wallet gate with zero matching warnings. Connect wallet opened the picker and no error overlay appeared.
- An injected read-only EIP-1193 wallet fixture connected through the picker, loaded the empty Lasna owner registry, and reconnected automatically after a full reload. Disconnect restored the guest view and stayed disconnected on reload. No signatures or transactions were requested. The local browser harness is `/tmp/when-fix03-browser.mjs`.
- `pnpm lint`, `pnpm typecheck`, and `pnpm test` passed. Vitest passed 139 tests and Foundry passed 85 with 13 optional fork skips. `pnpm build --webpack` passed with the existing `ox` dependency warning. Default `pnpm build` failed twice with Turbopack's CSS worker unable to bind a local port, including the escalated retry.
- Review FIX-03.1 before checking off the step and moving to `$audit`. Work is uncommitted. Q1.5 remains with the project owner.

## December 2 — FIX-03 specification

- Added the FIX-03 spec and History entry to `context/current-feature.md` on `main` at `3246456`. Updated this handoff. Proposed using Wagmi’s after-mount hydration path for the client-only wallet adapter.
- Inspected the shared wallet provider and the installed Wagmi and Reown adapter sources. The local port 3000 refused the HTTP probe. Browser reproduction, reconnect verification and repository gates are pending implementation review. No application changes or on-chain actions were made.
- Review FIX-03, then run `$implement` for FIX-03.1. Q1.5 remains with the project owner.

## December 1 — T2 template gallery specification

- Drafted T2 for owner review in `context/current-feature.md`. The plan covers Approval Watchdog, Automatic Donation, Recurring Payment, Revenue Splitter and One-Time Reward, with one build step per recipe and a final gallery regression step.
- Workflow V1 requires Transfer amounts to carry the spending policy’s token identity. Custom event uint fields cannot supply that type. The proposed One-Time Reward uses the first matching event as its trigger and a fixed token payout.
- The owner reviewed the spec and authorized T2.1 before Q1.5. The owner will handle publication and submission at the end.

## December 1 — T2.1 implementation review

- On `codex/t2-template-gallery` from `1f7350d`, added the Approval Watchdog recipe and its deployment codec tests, switched the builder gallery to a separate catalog, and added a local Foundry case for the threshold and destination alert. The landing uses its existing list of three templates.
- Lint, typecheck, diff and formatting checks passed. `pnpm test` passed 126 Vitest and 78 Foundry tests, with 13 optional fork cases skipped. The normal Turbopack build failed because the CSS worker could not bind a local port, including on the escalated retry. The Webpack production build passed with the existing dependency warning.
- Headless Chromium checked the Webpack production output with loader-generated Tailwind CSS applied in the browser fixture. At 1280 and 390 px the landing showed the original three templates and the signed-out gallery opened the Watchdog preview with its full block sequence. At 390 px Use Template opened the named draft with the Token Approval trigger. Screenshots are `/tmp/when-t21-watchdog-1280.png` and `/tmp/when-t21-watchdog-390.png`.
- The owner approved T2.1 and asked to proceed without a checkpoint commit.

## December 1 — T2.2 implementation review

- On `codex/t2-template-gallery` added Automatic Donation and registered it as the fifth builder template. It uses a Base Sepolia receipt threshold, percentage calculation, fixed recipient and bounded allowance policy. No runtime contract changes.
- Lint, typecheck, diff and formatting checks passed. The suite passed 128 Vitest and 80 Foundry tests, with 13 optional fork cases skipped. The donation fixture verified the minimum boundary, exact base-unit rounding, a skipped zero donation, and no movement on insufficient allowance or an exceeded cap. The default Turbopack build reproduced the previously recorded CSS worker port restriction. The Webpack production build passed with the existing dependency warning.
- Headless Chromium checked the Webpack production output with loader-generated Tailwind CSS applied in the browser fixture. At 1280 and 390 px the landing showed the original three templates and the signed-out gallery opened the full donation preview. At 390 px Use Template opened the named draft with its Token Received trigger. Screenshots are `/tmp/when-t22-donation-1280.png` and `/tmp/when-t22-donation-390.png`.
- The owner approved T2.2 and asked to proceed without a checkpoint commit.

## December 1 — T2.3 implementation review

- On `codex/t2-template-gallery` added Recurring Payment and registered it as the sixth builder template. It uses Lasna Cron checks and a fixed, prefunded Base Sepolia token payment. Preview copy covers schedule parameters, the missed-interval behavior, caps and fee funding.
- Deployment encoding and round trip passed for a filled fixture. The local execution fixture completed two scheduled transfers, skipped an early tick and missed intervals, and showed that insufficient funding and exhausted budget block the payout after Lasna accepts the request. Retrying the underfunded delivery was driven by the local fixture. No live delivery or automatic retry was verified.
- Lint, typecheck, diff and formatting checks passed. `pnpm test` passed 133 Vitest and 81 Foundry tests, with 13 optional fork cases skipped. The default build hit the already documented CSS worker port restriction. The Webpack production build passed with the existing dependency warning.
- Headless Chromium checked the Webpack production output with loader-generated Tailwind CSS applied in the browser fixture. At 1280 and 390 px the landing showed the original three templates and the signed-out gallery opened the full recurring payment preview. At 390 px Use Template opened the named draft with its Scheduled Trigger. Screenshots are `/tmp/when-t23-recurring-1280.png` and `/tmp/when-t23-recurring-390.png`.
- The owner approved T2.3 and asked to proceed without a checkpoint commit.

## December 1 — T2.4 implementation review

- On `codex/t2-template-gallery` added Revenue Splitter as the seventh builder template after the focused checks passed. It watches a Base Sepolia receipt, calculates the first share and sends the remainder to the second fixed recipient. Both bounded allowance policies use the receipt token. There are no runtime contract changes.
- The filled draft round-tripped through deployment encoding, both transfer blocks used their intended policy, and a mismatched asset in either policy blocked compilation. The Foundry fixture split seven base units into three and four, skipped a zero share on either side, and verified that failed shares leave both recipient balances, the owner’s balance, the allowance and both budgets intact.
- Lint, typecheck, diff and formatting checks passed. `pnpm test` passed 135 Vitest and 83 Foundry tests, with 13 optional fork cases skipped. The default build hit the already documented CSS worker port restriction. The Webpack production build passed with the existing dependency warning.
- Headless Chromium checked the Webpack production output with loader-generated Tailwind CSS applied in the browser fixture. At 1280 and 390 px the landing showed the original three templates and the signed-out gallery opened the splitter preview with both transfers. At 390 px Use Template opened the named draft with its Token Received trigger. Screenshots are `/tmp/when-t24-splitter-1280.png` and `/tmp/when-t24-splitter-390.png`.
- The owner approved T2.4 and asked to proceed without a checkpoint commit.

## December 1 — T2.5 implementation review

- On `codex/t2-template-gallery` added One-Time Reward as the eighth builder template. It uses a Base Sepolia contract event, fixed prefunded payout and terminal Pause Automation. Setup requires a positive amount and explains that ending the Lasna workflow is separate from success at the destination.
- The filled draft round-tripped through deployment encoding. App validation rejected a dynamic event signature and a zero literal payout. In Foundry, the event filter ignored the wrong indexed account and malformed data. One valid event ended and unsubscribed the workflow. Underfunding left the reward and budget intact, and a fixture-driven retry paid once. Duplicate delivery and a different execution ID were both rejected. A raw zero-value V1 config ended without requesting a payout. No generic validation or runtime behavior changed.
- `pnpm test` passed 139 Vitest and 85 Foundry tests, with 13 optional fork cases skipped. Lint, typecheck, diff and formatting checks passed. The default build hit the already documented CSS worker port restriction. The Webpack production build passed with the existing dependency warning.
- Headless Chromium checked the Webpack production output with loader-generated Tailwind CSS applied in the browser fixture. At 1280 and 390 px the landing showed the original three templates and the signed-out gallery opened the full reward preview. At 390 px Use Template opened the named draft with its Contract Event trigger. Screenshots are `/tmp/when-t25-reward-1280.png` and `/tmp/when-t25-reward-390.png`.
- The owner approved T2.5 and asked to proceed without a checkpoint commit.

## December 2 — T2.6 implementation review

- On `codex/t2-template-gallery` updated the README template list and setup notes for all eight recipes, including fee funding and missed intervals, atomic splits, and the difference between ending a workflow and receiving its payout. The landing still features the original three.
- Headless Chromium exercised all eight signed-out previews at widths of 1280 and 390 px against Webpack production output with loader-generated Tailwind CSS applied in the fixture. The test verified ordered blocks, scrolling, a reachable Use Template button, keyboard focus, Escape dismissal, returned focus, and no drafts after dismissal. It created two distinct drafts for each of the five new templates, verified incomplete setup in the editor preview, and checked that edits persisted on reopen and reload while the second clone kept its original name. Ten unique drafts remained. The browser fixture is `/tmp/when-t26-browser.mjs`, and screenshots are `/tmp/when-t26-splitter-1280.png` and `/tmp/when-t26-splitter-390.png`.
- `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `git diff --check` passed. The suite passed 139 Vitest and 85 Foundry tests, with 13 optional fork cases skipped. The default `pnpm build` reproduced the local Turbopack CSS worker port restriction. `pnpm exec next build --webpack` passed with the existing dependency warning. No live recipe smoke was authorized or run.
- The owner advanced T2.6 to audit. No commit or merge.

## December 2 — T2 audit fixes

- The read-only audit found a gap in the Automatic Donation template test and a stale One-Time Reward sequence in the overview. The owner authorized both fixes.
- The donation test now asserts the decoded deployment instructions for the inclusive minimum, conditional percentage and allowance-backed transfer. The overview documents the fixed prefunded reward followed by terminal pause. Application and contract code did not change.
- `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `git diff --check` passed. The suite passed 139 Vitest and 85 Foundry tests, with 13 optional fork cases skipped. The prior Webpack build and browser evidence still cover the same application code. The default Turbopack build remains unverified for the previously recorded local port restriction.
- The owner approved completion, merge and push after reviewing the fixes.

## December 2 — T2 completion

- The builder gallery includes eight templates. To try the additions, run `pnpm dev`, open `/app`, preview one of the five new recipes, and select **Use Template**.
- Final validation passed lint, the Webpack production build, artifact parity and 139 Vitest plus 85 Foundry tests. Thirteen optional fork cases were skipped. The default Turbopack build still could not bind a CSS worker port in the agent environment. The existing GitHub Actions workflow runs the default build on pushes to `main`.
- The owner will handle Q1.5 publication and submission. No new live testnet transactions were sent for T2.

## December 1 — FIX-01 specification

- Scoped on `main` at `5bf84b8`. Changes are limited to `context/current-feature.md` and this handoff. The Q1 task and release evidence are preserved.
- Reproduced both errors in the in-app browser at `http://192.168.88.206:3000/app`. The telemetry stack runs from AppKit initialization through `WagmiAdapter.syncConnections`, Wagmi reconnect, the Base Account connector and `loadTelemetryScript`. `crypto.randomUUID` was unavailable. The second stack shows Next.js handling an unhandled rejection with value `undefined`.
- Implementation and post-fix verification are pending review. After approval, trace how the disabled connector reaches reconnect, apply the targeted fix and run the checks in the spec.

## December 1 — FIX-02 implementation review

- The owner authorized fixing the LAN draft creation issue found by the FIX-01 audit. Kept the follow-up on the existing uncommitted fix branch. `src/lib/storage/draft-record.ts` generates UUID v4 IDs with `crypto.getRandomValues()`. `src/lib/storage/drafts.ts` uses it before the unchanged IndexedDB insert. The test verifies UUID version, variant, encoding, and acceptance by the persisted record schema with `crypto.randomUUID()` absent.
- The browser exercised Start Blank and Automatic Savings → Use Template on `http://192.168.88.206:3002/app` while signed out. Both drafts opened and restored on the same URLs after reload. There were no console errors. The pre-existing server on port 3000 still reported a stale Tailwind module lookup. The temporary server was stopped.
- `pnpm lint`, `pnpm typecheck`, `pnpm test` (123 Vitest and 77 Foundry passed, 13 fork cases skipped), `pnpm build --webpack`, and `git diff --check` passed. `pnpm build` hit the existing Turbopack CSS worker port restriction. Next, review FIX-02 before completion.

## December 1 — FIX-01 implementation review

- AppKit omitted the Base Account setter from `initializeOptionsController`. The one-line patch in `patches/@reown__appkit@2.0.0.patch` forwards the option before connector registration. `pnpm-workspace.yaml` and `pnpm-lock.yaml` apply it to the pinned release. `pnpm install --frozen-lockfile` passed.
- Direct load and reload of the patched Webpack production build on LAN port 3002 showed Connect wallet and neither reported console error. The original process on port 3000 reports a stale Tailwind module lookup after pnpm relinking. Restart it before rechecking that port.
- Localhost opened the wallet picker and restored the signed-out template draft after reload. The preview with the public project ID unset showed Wallet unavailable. An injected wallet was unavailable in the test browser. LAN draft creation still shows a save failure because the existing draft ID generator calls `crypto.randomUUID()`.
- Lint, typecheck, `pnpm test` (122 Vitest, 77 Foundry, 13 fork skips), Webpack build, and diff checks passed. The default Turbopack build could not bind its CSS worker port. Review the single step before checking it off and moving to `$audit`.

## December 1 — Q1 release package completion review

- The README, MIT license, verified deployment manifest and Q1 evidence are ready for the repository release. The finished demo is at `build/when-demo.mp4` locally. The read-only audit found two README issues and both repairs were verified before merge.
- The final check passed `pnpm lint`, `pnpm typecheck`, `pnpm test` with 122 Vitest and 77 local Foundry tests, `node contracts/script/export-web-artifacts.mjs --check`, `pnpm build --webpack` and `git diff --check`. Thirteen opt-in fork tests skipped. Local default Turbopack remained blocked by the CSS worker port restriction. CI previously passed the default build for the unchanged application code.
- Scope the repository commit to Q1. Preserve the pre-existing local `context/ai-interaction.md` edit. Keep Q1 open until the video is hosted and DoraHacks submission is confirmed.

## December 1 — Q1.4 README, license and demo

- Rewrote `README.md` for judging. It explains signed-out setup, supported routes, template requirements, wallet activation, the testnet scope and how to verify the I2 receipts via explorer or public RPC. Preserved the vault withdrawal instructions. Checked receipt links against the manifest and repository links against their target files.
- The owner chose MIT. The root `LICENSE` grants MIT terms to the distributed source. Contract source headers used to build the pinned bytecode remain in place for reproducibility.
- Recorded a 67.521-second 1080p demo with captions and narration at `build/when-demo.mp4` (git-ignored). It shows a signed-out template clone, edits and validation, followed by the separate historical I2 run and its permission state. The browser pinned the scan heads near the run and read actual logs and receipts. Checked hashes shown in the run drawer against the manifest. FFmpeg decoded both tracks end to end and AVPlayer played and sought to the receipt section. SHA-256 is `4381e2a55738a039623b879ad19522f307f2b6f795ba78bc696817873929644c`.
- In a clean checkout export, `pnpm install --frozen-lockfile` completed and Chromium verified landing → gallery → cloned draft with the empty `.env.local` and a Webpack development preview. The Tailwind loader supplied styles for the production browser captures. Lint, typecheck, artifact parity, the Webpack production build, and 122 Vitest and 77 local Foundry tests passed. Thirteen opt-in fork tests skipped. Webpack retained the `ox` dependency warning. Q1.1 records the default Turbopack CI pass for the same application code.
- The owner authorized both audit fixes. The README directs judges to the receipt links and public RPC fallback for the recorded run, and describes the local app link as workflow and permissions inspection. The license section explicitly covers Solidity and explains the historical SPDX headers.
- The owner approved the package for merge and push. The video is local. Anonymous repository and video access, portal confirmation and submission remain for Q1.5.

## December 1 — Q1.3 live evidence and deployment manifest

- [Workflow V1 release manifest](../contracts/deployments/workflow-v1-release.json) records deployment receipts, chain IDs and runtime hashes for release candidate `769309cceb3e6ec1dcccb48513bd8fd818e05baf`. Lasna factory and Base Sepolia vault matched the app pins and the Foundry build at their deployment blocks and during this check. Configured Base Sepolia test USDC reported six decimals.
- The I2 child creation event and owner registry entry matched the release factory. The executor creation input matched the pinned bytecode and one-shot constructor arguments. Lasna and Base agreed on the workflow, owner and config and policy hashes. The Base transfer's mined log matched the Lasna request, the recomputed execution ID, and the Base proxy callback with one completed action and Alert 42. Lasna emitted Unsubscribe and still reports Ended with one request. The executor's disable receipt and current disabled and processed flags agree. [Origin](https://sepolia.basescan.org/tx/0xcc7854a6749e5496bfa33a007cc781bf4921f25712d8791df50ebf68a43dfd01) · [Reaction](https://lasna.reactscan.net/tx/0x5827ecddf76b38ae2b5b38784b220a0aabc29575a81a34164de88fbc44c486c1) · [Completion](https://sepolia.basescan.org/tx/0x38ec8d114abd37d796b9c9085ab074bd0f149aacfd210cfa52b84c7701f53b82)
- The C1 Cron10 alert and Base → Lasna → Unichain prefunded payout were independently matched through receipts and execution IDs. The latter transferred one destination test-token base unit. Both used the same older C1 factory with a distinct runtime hash. The existing smoke manifests are preserved.
- Reactscan returned HTTP 200 for the primary reaction link. BaseScan and Uniscan returned HTTP 403 to this environment. Base Sepolia Blockscout's transaction API returned 404 for the primary Base legs. The manifest uses the chain registry's explorer URLs and includes public RPC endpoints. Use `cast receipt --rpc-url <public-rpc> <transaction-hash>` to inspect the receipts independently if an explorer is unavailable.
- Verification used read-only chain calls. No fresh on-chain writes were required. The owner approved Q1.3 and proceeded to Q1.4.

## December 1 — Q1.2 browser and security review

- Candidate `769309cceb3e6ec1dcccb48513bd8fd818e05baf` on `chore/q1-submission`. Chromium exercised the Webpack production output with styles generated by the repository's Tailwind loader. No product files changed.
- Guest checks at 1280 and 390 px reached the gallery from the landing page and previewed and dismissed all three templates with visible Use Template controls. Each template cloned into an editable draft. A renamed Savings draft retained its name and a removed producer's unavailable output after reload. The editor showed the inline reference error and the preview showed Changes needed. My Flows stayed wallet-gated when signed out.
- Disconnected flow details confirmed Ended, Base Sepolia Disabled, the consumed one-shot and no owner controls. The completed I2 run showed alert 42 and all three receipt links at both viewport widths. The browser pinned the two history scan heads near the known run to avoid unrelated paging. The app RPC still supplied the actual logs, receipt and permission readbacks. Prior I2 evidence records the older-window burden with moving heads.
- A disposable injected wallet on Base Sepolia declined the Lasna switch. The deployment review withheld creation. After reload, an interrupted local journal showed unknown submission status, prompted for a recovery hash and rejected a missing hash. The existing receipt tests covered matching replacements, unrelated senders and nonces, and cancellation. The browser fixture recorded zero send requests.
- Browser scripts and screenshots are under `/tmp/when-q12-*`. The local preview and browser were stopped after verification.

| Block or control | Review evidence |
|---|---|
| Token Received, Token Sent, Token Approval, Scheduled Trigger, Contract Event | Checked editor fields, V1 trigger schema/codec and contract filter/data paths. Foundry runtime, event and schedule tests covered transfer and approval matching, custom topic and field validation, timestamp gates and terminal unsubscribe. |
| If / Otherwise, Compare Values, Cooldown, Get Event Data, Calculate, Set Variable | Checked editor settings, scoped outputs, V1 instruction mapping and Solidity evaluation. Data tests covered nested branches, comparison operators, cooldown rollback, reference scope and arithmetic. Browser verified an unavailable output survives reload. |
| Transfer Token, Deposit to Vault, Create Alert, Pause Automation | Checked editor and read-only rendering, V1 actions and runtime effects. Transfer, deposit, executor, scheduling and runtime tests covered bounded spending, vault credit, alert correlation and terminal pause. |
| Callback identity, replay, permissions and gas | Reviewed system and proxy/child caller checks, config hash, execution ID, one-shot consumption, disabled executor behavior, allowance and prefunding separation and per-run/lifetime caps. Foundry tests covered rollback, duplicate callbacks, queued callbacks after pause, reentrancy and maximum program shapes. |
| RPC and credential isolation | Nine RPC tests covered fixed forwarding, method/parameter restrictions, bounded requests, logs, simulation gas, response size, timeouts, concurrency and sanitized errors. Private RPC env references are confined to the API route and absent from static chunks. Local rate limits are six in-flight and 120 requests per minute per chain and process. Provider quotas and distributed limits for a public host remain unverified. Confirm them before opening a public proxy. |

- The targeted Vitest run passed 115 cases across 20 files. The targeted Foundry suite passed 71 local cases with 11 opt-in fork cases skipped. `WHEN_BASE_SEPOLIA_FORK_URL=https://sepolia.base.org forge test --root contracts --match-contract SavingsUsdcForkTest -vv` separately passed at the pinned Base Sepolia block 65775544.
- Final `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build --webpack` and `git diff --check` passed. The full suite passed 122 Vitest and 77 local Foundry tests, with 13 fork cases skipped in the default suite. Webpack retained the `ox` dependency warning. Q1.1 records the default Turbopack CI pass for the same commit.
- T1a follow-up disposition. The three recipe implementations, deployment assumptions, tests and cited proof were reviewed in this pass. Savings passed the pinned allowance/deposit/withdrawal fork. Cross-chain Payment keeps destination funding and units separate from the origin threshold. The monitor validates an ordinary V1 alert recipe. Q1.3 owns current vault bytecode and canonical receipt verification. The separately requested model-specific review remains open.
- No release-blocking regression surfaced in the cases exercised. The owner approved Q1.2 and proceeded to Q1.3.

## December 1 — Q1.1 release baseline

- Candidate `769309cceb3e6ec1dcccb48513bd8fd818e05baf` on `chore/q1-submission`. Toolchain: Node 26.3.0, pnpm 12.3.4, Next.js 16.4.6, Vitest 5.1.2, Foundry 1.8.1 and Solidity 0.8.29.
- `pnpm lint`, `pnpm typecheck` and `pnpm test` passed. Vitest passed 122 tests across 22 files. Foundry passed 77 tests with 13 opt-in fork tests skipped.
- `forge build --root contracts --force` compiled 27 files. `node contracts/script/export-web-artifacts.mjs --check` passed against the fresh output. Foundry emitted lint diagnostics and a sandbox signature-cache warning.
- Local `pnpm build` failed on both attempts when Turbopack's CSS worker tried to bind a local port. `pnpm build --webpack` compiled, typechecked and generated all eight pages with an `ox` dynamic dependency warning. The existing CI push run on the exact candidate passed its default `pnpm build` step. [GitHub Actions run](https://github.com/almoloo/when/actions/runs/46681980570)
- Only Q1 task status and handoff evidence changed in this step. The existing `context/ai-interaction.md` edit was preserved. The owner approved Q1.1 and proceeded to Q1.2.

## December 1 — Q1 specification handoff

- Scoped Q1 on `main` at `769309c`. The proposed branch is `chore/q1-submission`. Updated the task board and handoff, preserving the existing local edit to `context/ai-interaction.md`.
- The organizer brief confirms the required submission artifacts. DoraHacks returned HTTP 405, so the exact portal deadline and form requirements remain open. The I2 alert receipts and T1 build records are prior evidence. Q1 test, browser and live readback checks are pending.
- The owner-requested T1a follow-up, license choice and publication approvals are tracked in the spec.

## Historical state at I2 scoping

| Item | State |
|---|---|
| Product | When (`when.`) |
| Approved architecture | Single Next.js + thin credential-protecting API routes + Foundry contracts |
| Sprint | Nov 29–Dec 4; Dec 5 submission buffer |
| Active task | I1 complete. I2 specification proposed; awaiting owner review. |
| Active branch / worktree | `main` at `/Users/alimousavi/Projects/when`. |
| Schema / ABI freeze | Workflow V1 verified at `19f006b` and included in the P0–F2 squash `0ec721c` on `main`. |
| Last successful test/build | I1 passed lint, typecheck, 92 Vitest tests, 77 local Foundry tests and the Webpack production build. Twelve optional fork tests skipped. |
| Deployment manifest / tx hashes | P0 setup and shutdown receipts below. C1 smoke addresses and transaction hashes are in `contracts/deployments/c1-alert-smoke.json`. |
| Known blockers | DoraHacks portal timezone and in-app wallet switching remain open. Fee-state UX remains for I2. The revised contract bytecode has fork evidence. Live smoke receipts cover the previous build. |
| Manual actions | Confirm the portal deadline. Choose one owner per dependent interface before parallel work. |

## November 29 — U1 completion

- Trigger replacement clears Get Event Data ports without changing block IDs. Custom event field removal preserves surviving ports and keeps direct references to the removed field unavailable until repaired. This applies to optional alert details and both nested branches.
- Draft compilation checks combined literal spending per policy. Sequential spending adds together and mutually exclusive branches are evaluated separately. Separate conditions are evaluated conservatively when their relationship is unknown.
- Chromium verified both event edits and reload with `/tmp/when-u1-audit-browser.mjs` and reran action and template scenarios. Typecheck, lint, 50 Vitest tests, 77 local Foundry tests and the Webpack production build passed. Twelve opt-in fork tests were skipped. Default Turbopack hit the local CSS worker port restriction.

## November 29 — U1 step 9 approved

- Chromium exercised the production guest app through the local drafts, template, pointer structure, operands, actions and trigger scenarios. Coverage includes both creation paths, keyboard/mouse/touch moves, branch isolation, reference repair, reload, two-tab conflict recovery, failed-save retry and read-only preview. The final touch rerun verified that both pointer endpoints were in view.
- Desktop gallery and mobile template evidence are at `/tmp/when-u1-gallery-desktop.png` and `/tmp/when-u1-template-narrow.png`. The browser harnesses remain under `/tmp/when-u1-*-browser.mjs`. They ran with the cached Chromium binary over CDP and used CSS generated by the existing Tailwind loader.
- Typecheck, lint, 47 Vitest tests, 77 local Foundry tests, Webpack production build and `git diff --check` passed. Twelve opt-in fork tests were skipped. Default Turbopack hit the local CSS worker port restriction.
- I1 takes `compileDraft(content)` at the guest boundary, then uses `encodeWorkflowForDeployment(config, owner)` and the existing deployment preflight for live route, token, vault, funding and executor checks. The owner approved step 9 and proceeded to the read-only audit.

## November 29 — U1 step 8 approved

- `src/app/app/page.tsx` mounts the template gallery alongside local drafts. `TemplateGallery.tsx` uses the shared preview renderer and a responsive native modal. Use Template writes through the existing IndexedDB draft path before navigating.
- `large-transaction-monitor.ts` supplies the ordinary V1 recipe. The owner enters a Base Sepolia token, sender and decimals, a matching threshold, and a cooldown. The filled example validates and round-trips through the existing codec.
- Chromium verified desktop and 390 px layouts, a reachable mobile CTA during body scrolling, keyboard focus, dismissal and navigation without writes, one record on repeated clicks, editable setup, and two independent clones. The local harness is `/tmp/when-u1-template-browser.mjs` and the narrow screenshot is `/tmp/when-u1-template-narrow.png`.
- Typecheck, lint, 47 Vitest tests, 77 local Foundry tests and the Webpack production build passed. Twelve opt-in fork tests were skipped. Default Turbopack hit the local CSS worker port restriction. The owner approved step 8 and continued to step 9.

## November 29 — U1 step 7 approved

- `ActionFields.tsx` configures Transfer, Deposit and Alert and explains terminal Pause. `DestinationFields.tsx` selects the destination and edits exact token-denominated spending caps, funding and fixed targets. Vault setup and chain-local funding are deferred deployment checks.
- `draft-policies.ts` preserves policy identity through removals. A destination change clears chain-local token and target addresses while retaining explicit amount units. `draft.ts` reports precise cap, address and literal errors and compiles against the existing V1 schema and codec.
- `DraftEditor.tsx` opens the shared read-only renderer in a local preview with compile diagnostics. Chromium configured all four actions, surfaced invalid settings, previewed the valid draft, and confirmed policy removal, reload and destination repair. The local harness is `/tmp/when-u1-actions-browser.mjs` and its narrow screenshot is `/tmp/when-u1-actions-narrow.png`.
- Typecheck, lint, 45 Vitest tests, 77 local Foundry tests and the Webpack production build passed. Twelve opt-in fork tests were skipped. Default Turbopack hit the local CSS worker port restriction. The owner approved step 7 and continued to step 8.

## November 29 — U1 step 6 approved

- `StepFields.tsx` edits If, Compare, Cooldown, Get Event Data, Calculate and Set Variable. `OperandField.tsx` supplies typed literal and earlier-output choices. Incompatible saved references remain selected and can be replaced.
- `WorkflowBlocks.tsx` supplies the same scoped outputs it uses for read-only rendering. `block-catalog.ts` propagates token asset types through selected event fields, variables and calculations. `validate.ts` supplies shared operator rules. `draft.ts` validates literal values through the V1 schema.
- Chromium covered scope inheritance, isolation between branches, rejected token precision, preserved invalid references after reorder and reload, and successful repair. The local harness is `/tmp/when-u1-operands-browser.mjs` and its narrow screenshot is `/tmp/when-u1-operands-narrow.png`.
- Typecheck, lint, 41 Vitest tests, 77 local Foundry tests and the Webpack build passed. Twelve opt-in fork tests were skipped. Default Turbopack hit the local CSS worker port restriction. The owner approved step 6 and continued to step 7.

## November 29 — U1 step 5 approved

- `TriggerFields.tsx` edits all five trigger types through the existing autosave path. `WorkflowBlocks.tsx` accepts an editor-only field slot, retaining the shared display in read-only modes.
- `draft.ts` keeps raw static signature text in IndexedDB and hashes the canonical signature at compile time. Deployed configuration reopens with its exact topic hash. Trigger diagnostics reuse the V1 trigger schema, verified routes and event-topic rules. Indexed filters use exact 32-byte words and a blank entry represents a wildcard. Clear filters before changing indexed descriptors.
- Chromium entered and reopened each variant, saw route and malformed-filter diagnostics, and verified that the custom event form fits a 390 px viewport. The harness is `/tmp/when-u1-trigger-browser.mjs` and the screenshot is `/tmp/when-u1-trigger-narrow.png`.
- Typecheck, lint, 38 Vitest tests, 77 local Foundry tests and the Webpack production build passed. Twelve opt-in fork tests were skipped. Turbopack hit the same local CSS worker port restriction. The owner approved step 5 and continued to step 6.

## November 29 — U1 step 4 approved

- `src/lib/workflow/draft-structure.ts` provides pure trigger replacement and step insertion, removal and movement. It reserves dangling producer IDs, moves If subtrees intact and checks branch and depth limits. `draft-structure.test.ts` covers six structure cases. `WorkflowBlocks.tsx` exposes editor-only insertion slots. `EditorStructure.tsx` supplies the trigger selector, picker and keyboard move actions. `DraftEditor.tsx` forwards structural edits through the existing autosave path.
- The owner approved adding `@dnd-kit/react` 0.5.3. `PointerSorting.tsx` provides drag handles and highlights valid gaps. Keyboard and pointer moves share the same pure edit function. The lockfile only adds the approved dnd-kit package and its required dependencies since step 3.
- `pnpm typecheck`, `pnpm lint`, `FOUNDRY_SOLC=/tmp/when-solc/solc-0.8.29 pnpm test` and `pnpm build --webpack` passed. The default build hit the existing Turbopack port restriction. Twelve opt-in fork tests were skipped.
- Chromium verified trigger replacement, branch insertion, keyboard movement and focus restoration, mouse and touch moves across branches, persistence after reload, unchanged saved state after an invalid self-subtree drop, and visible unresolved references after producer deletion. The local browser harness is `/tmp/when-u1-structure-pointer-browser.mjs`. The screenshot is `/tmp/when-u1-pointer-sort.png` and uses styles from the existing Tailwind loader.
- The owner approved step 4 and continued to step 5.

## November 29 — U1 step 3 approved

- The owner approved step 2 and continued without a checkpoint commit. `src/lib/workflow/block-catalog.ts` maps the frozen block kinds to names and categories and supplies display port descriptions. `src/components/blocks/block-fields.ts` formats read-only parameters. `WorkflowBlocks.tsx` renders the same ordered tree, branches and reference chips in every mode. `DraftEditor.tsx` mounts the shared view. Editor-only block controls are supplied through the render callback. Step 4 supplies sorting and structural controls, step 6 adds editor variable selection, step 8 mounts template preview and I2 mounts the deployed view.
- `WorkflowBlocks.test.tsx` covers all 15 catalog entries, exact preview/deployed markup parity, editor control placement, branch isolation and empty drafts. `pnpm typecheck`, `pnpm lint`, `FOUNDRY_SOLC=/tmp/when-solc/solc-0.8.29 pnpm test` and `pnpm build --webpack` passed. The default build still hits the Turbopack CSS worker port restriction. Twelve opt-in fork tests were skipped.
- Chromium loaded the frozen fixture through the real editor route and confirmed renderer parity with the isolated preview and deployed renderings. The Tailwind loader was run separately for styled preview inspection at 1280 and 390 pixels. Screenshots are at `/tmp/when-u1-renderer-desktop.png` and `/tmp/when-u1-renderer-narrow.png`. Browser and fixture scripts are under `/tmp/when-u1-renderer-*`.
- The owner approved step 3 and continued to step 4 without a checkpoint commit.

## November 29 — U1 step 2 approved

- Step 1 was approved and checked off without a checkpoint commit. With explicit owner approval, Dexie 4.4.7 was added to `package.json` and the pnpm lockfile. The guest route shell, draft list and editor shell are under `src/app/app/` and `src/features/editor/`. The revision comparison and tests are in `src/lib/storage/draft-record.ts` and `draft-record.test.ts`. The browser IndexedDB adapter is in `src/lib/storage/drafts.ts`.
- `pnpm typecheck`, `pnpm lint`, `FOUNDRY_SOLC=/tmp/when-solc/solc-0.8.29 pnpm test` and `pnpm build --webpack` passed. The test run passed 21 Vitest and 77 local Foundry tests with 12 opt-in forks skipped. Default `pnpm build` still hit the CSS worker port restriction. The original npm lockfile predates F1 and the project uses the pnpm lockfile.
- Chromium verified create/reload/reopen, one record for repeated creation clicks, two-tab conflict and recovery copy, failed-write retry and missing/unsupported records against the Webpack production server. Tailwind utilities were compiled separately with the existing loader and applied to the browser for the styled check at widths of 1280 and 390 pixels. Preview screenshots are at `/tmp/when-u1-draft-list.png` and `/tmp/when-u1-draft-list-narrow.png`. The temporary harness is `/tmp/when-u1-drafts-browser.mjs`.
- The owner approved step 2 and continued without a checkpoint commit.

## November 29 — U1 step 1 approved

- `src/lib/workflow/draft-schema.ts` defines the validated V1 record, incomplete draft content and nested editor nodes. `draft.ts` converts between drafts and Workflow V1 with block/field diagnostics. `draft.test.ts` covers the frozen fixtures and input failures. `validate.ts` exposes diagnostic locations. `codec.ts` shares route checking, validation and encoding with the deployment boundary.
- Amount literals and spending caps in drafts are entered as decimal token amounts and converted exactly into integer base units. Alert text and variable labels accept up to 32 UTF-8 bytes or a full hex word. Reconstruction preserves full hex words to retain arbitrary deployed bytes.
- `pnpm typecheck`, `pnpm lint`, `FOUNDRY_SOLC=/tmp/when-solc/solc-0.8.29 pnpm test` and `pnpm build --webpack` passed. Default `pnpm build` hit a Turbopack CSS worker port permission error on both attempts. Twelve opt-in Foundry fork checks were skipped. No browser route is part of step 1.
- The owner approved step 1 and continued without a checkpoint commit.

## November 29 — P0 and F1

- **Changes.** `contracts/src/spike/OmniSpike.sol` contains the disposable event emitter, factory and owned child, a `Cron10` tick option, and an allowlisted destination outcome recorder. `contracts/test/OmniSpike.t.sol` has six local tests and the Lasna fork test. The probe ABI is local to P0. P01/P02/P07 in the decision log remain proposals for the product.
- **F1.** Moved the existing single App Router starter into `src/app/`, added `src/config/site.ts`, `.env.example`, fixed Node/pnpm versions, Foundry configuration and CI. The starter uses system fonts so it can build without fetching fonts. The existing npm lockfile is retained. pnpm is authoritative for CI and local commands. No runtime packages were added.
- **Verification.** `pnpm install --frozen-lockfile`, `pnpm typecheck`, `pnpm lint`, Solidity compilation and formatting passed. `pnpm test` passed six local tests with the fork test skipped by design. The separate `forge test --fork-url https://lasna-rpc.rnk.dev --fork-block-number 9485975 --match-contract LasnaForkTest -vv` passed on the live-state fork. These commands were run with Foundry 1.8.1 and the checksum-verified Solidity 0.8.29 compiler. Use `--use /tmp/when-solc/solc-0.8.29` from this host or Foundry's default compiler installation on a fresh host.
- **Build limitation.** The default `pnpm build` hit `Operation not permitted` binding the Turbopack CSS worker's local port, including an escalated attempt. `pnpm exec next build --webpack` compiled, typechecked and prerendered the starter. This fallback does not verify the starter's Turbopack Tailwind loader. The owner then ran the default `pnpm build` on macOS. Next.js 16.4.6 with Turbopack compiled in 4.8 seconds, passed TypeScript, prerendered the starter and finalized successfully. Hosted CI and wallet switching remain unrun.
- **Wallet.** Owner supplied `0x4263F62504C5d70248f98dC2F6007839A2F6aaB3`. Read-only balances were `0.099967217126588412` ETH on Base Sepolia, zero lREACT on Lasna, and zero ETH on Unichain Sepolia. No local Foundry keystore directory was present. `eth_call` and `eth_estimateGas` for `request(address)` on the official Base faucet with `0.006` ETH succeeded (25,926 gas estimated). Expected credit is `0.6` lREACT at the documented rate. Live faucet credit remains to be verified after approval. Unsigned Base deployment estimates were 127,104 gas for the origin and 361,511 for the destination with `0.0001` ETH in callback fee balance.
- **Signer and approval.** The owner installed `when-testnet` and `cast wallet list` confirmed it is present. Its encrypted file omits a public address field. Verify the address on local unlock before signing. The owner explicitly approved the first live run, including `0.006` Base Sepolia ETH for the faucet, deployment, funding, one signal and shutdown, with total caps of `0.007` Base Sepolia ETH and `0.5` lREACT including gas. No ERC-20 approvals. The faucet estimate was reconfirmed at 25,926 gas and Base Sepolia gas price read 6,000,000 wei. The confirmed faucet receipt is recorded below. The deployed probe addresses and receipts are recorded below. No agent commit or merge was made.

### First authorized live run

1. **Confirmed.** The owner signed the 0.006 ETH Base Sepolia faucet request using `when-testnet`. Receipt status is success with 25,585 gas used. The wallet readback is 0.093966727060436651 Base Sepolia ETH and 0.6 lREACT on Lasna. [Faucet receipt](https://sepolia.basescan.org/tx/0x062cf74adeced12791775da564c6a5adeb18722ea6cd255e17914d9624aa243c)
2. **Confirmed on Base Sepolia.** `SpikeOrigin` `0x5F7e4ff6035092f2870bc496b9a32335F0867195` and `SpikeDestination` `0x90Cb504C28BbC92b2E1b0D3626e8DA1069f54fFb` both returned the approved owner. The destination returned the official Base proxy `0x476F44b11F5C942c58f4c8E3d0300E5710743585` and holds `0.0001` ETH. [Origin deployment](https://sepolia.basescan.org/tx/0x043ab1768bb5e51c214679d4b4cac00990abaae0ae924b6f230109bd9b935ba1) · [Destination deployment](https://sepolia.basescan.org/tx/0xe5a44435ef67de3e9bbda8a1ec21617284f478cf48d825175e1aa7b748909dec)
3. **Factory confirmed on Lasna.** `SpikeFactory` `0xE1a964D435EE7aD901759b18aA11bA727Bcfde10` reports zero workflows for the approved owner. Simulated `create(uint256,address,uint256,address,uint256)` with `84532, <origin>, 84532, <destination>, 0` and `0.05` lREACT. Estimated 708,414 gas and predicted child `0xF7C9658e5e8dc787645aFf3211F570f03E29cacc`. Confirmed at block 9488447. The receipt logged `Created` and system `Subscribe`. The factory registry returns the child, child owner matches, the child holds 0.05 lREACT, and `rnk_getFilters` reports the native filter active with UID `0xd40f4ca1ee57ec4ae7fe4ec8eedc69f6`. [Child creation](https://lasna.reactscan.net/tx/0x9eec9f68f243b50542267e2164a24513bada95b864a9d7ba23b1f0a7d5d17fb9) [Factory deployment](https://lasna.reactscan.net/tx/0xa92014ff4d67bd9590e41cf8b11b6a394f265e2964c3b4f19d1d06b2f6821814)
4. **Allowlist confirmed on Base Sepolia.** `allowed(child)` returns `true`. Confirmed and pending wallet nonces both read `7`, and no `Signal` log was found after the allowlist transaction. The next write is `emitSignal(uint256)` on the origin with marker `42` and zero ETH. [Allowlist receipt](https://sepolia.basescan.org/tx/0xabd4a06564fc901e0343365c6dd487962331d21da0d313b65e6cbc263a43a9ce)
5. **Two loops confirmed.** Both Signal(42) logs produced native Lasna requests and successful Base Sepolia Outcome logs. Both execution IDs read as processed. All six transactions, gas and timing are in technical-decisions.md under When live proof.
6. **Shutdown confirmed.** Lasna emitted Unsubscribe at block 9488995 and the filter UID resolves to null. The child returns false for active() and the Base destination returns false for allowed(child). [Lasna stop](https://lasna.reactscan.net/tx/0xef7a77f9602143bc1d530dc08da751ca1cca0eb052572c0a976e3875f58dae77) · [Base allowlist revocation](https://sepolia.basescan.org/tx/0x13209e50a07f4b9285eeede537f8fe0ae373b9a501334d18bcb9abbeadc00aa2)
7. **Scheduled probe approved.** Reuse the deployed factory and funded Base destination for a one-shot Cron10 child. Read-only simulation with 0.06 lREACT value estimated 690,895 gas, predicting child 0x45fE4f8a87eF41D6d53a94fe77Bb017E3Af9BB8E. Recheck the factory nonce, destination permission and current Lasna timestamp before signing. Pre-authorize the predicted child on Base, take a near-future Lasna timestamp just before creation, verify one scheduled request and its Base outcome, then revoke destination access. If creation is abandoned or the prediction changes, revoke the unused permission. The owner approved separate caps of 0.18 lREACT and 0.0001 Base Sepolia ETH, including setup, testing and destination revocation. Latest read-only preflight re-confirmed the predicted child, empty code at its Lasna address, disabled Base permission and 690,895 gas estimate. Wallet readback after shutdown was 0.372589864 lREACT, 0.093857039964658471 Base Sepolia ETH and zero Unichain Sepolia ETH. The Unichain route requires separate destination gas and authorization. F2 remains gated on P0 and F1.

8. **Scheduled loop confirmed.** The child handled the first eligible Cron10 tick, requested one callback and automatically unsubscribed. Base outcome persisted. The start threshold passed during local signing, so pre-threshold suppression remains locally tested. See technical-decisions.md for receipts and charges. Base revocation succeeded at block 64916726. Both allowed(child) on Base and active() on Lasna returned false. [Scheduled child revocation](https://sepolia.basescan.org/tx/0x316f5002cf288af5ff7c4e02e97f45c23370e55b13a696c489d94e4d66bba3df)

9. **Cross-chain run approved.** Confirmed 0.01 Unichain Sepolia ETH, 0.243475867 lREACT and 0.093856015141973310 Base Sepolia ETH. The official Unichain callback proxy has code. A read-only destination deployment estimate with that proxy and 0.0001 ETH was 361,511 gas. Proposed run is one Base Sepolia signal → Lasna factory child → Unichain Sepolia destination, followed by unsubscribe and revocation. The owner approved caps of 0.0001 Base Sepolia ETH, 0.18 lREACT, and 0.001 Unichain Sepolia ETH, including deployment, one signal and shutdown gas. First deploy the destination on chain 1301 using the official proxy and 0.0001 Unichain Sepolia ETH for callback fees. No token approvals.

10. **Unichain destination confirmed.** Address 0xE1a964D435EE7aD901759b18aA11bA727Bcfde10 on chain 1301 returned the approved owner, official proxy 0x775c9B990ADe401060B78D0e98684eEf8d2466C1 and a 0.0001 ETH fee balance. The same numerical address is the factory on Lasna. Simulated factory child creation with 0.05 lREACT, Base origin, and Unichain destination. Predicted child 0xaf6d3dc7Fd3995567776B69fba4Bb5B2a0382624, 691,180 gas estimated. Unichain allowlist estimated 44,633 gas. Sign creation and authorize the child on Unichain, then confirm the live native filter before sending one Base Signal(43). [Unichain destination deployment](https://sepolia.uniscan.xyz/tx/0x7c669846c00aed5a18996c179b142745c194b0ca4e0c0f0f85c6bc6bebade768)

11. **Cross-chain callback confirmed.** Factory child creation and Unichain allowlist both succeeded. The matching Unichain outcome landed 3 seconds after the Base signal by block timestamps. See technical-decisions.md for the loop receipts and measured fees. [Factory child](https://lasna.reactscan.net/tx/0xb189347b0f31012237f59cc77fcbad271f663a38a678a7f3318df44a7c40223d) · [Allowlist](https://sepolia.uniscan.xyz/tx/0xfedd7e30bd5123d53953cb0f49279b37810419b083e17d147d84c0234cce8fc2)
12. **Cross-chain shutdown confirmed.** Lasna emitted Unsubscribe at block 9490381, the native filter no longer lists the child as active, and active() returned false. Unichain revocation succeeded and allowed(child) returned false. The supplied hashes were listed in reverse network order. [Lasna stop](https://lasna.reactscan.net/tx/0x862243c46c52a34b099ba63f66b22769b40b439e60678989907855a7966d86ab) · [Unichain revocation](https://sepolia.uniscan.xyz/tx/0x467d6ac06a5d1a982f388ee7306608986f8216e9626787b451936c20472a0922)

13. **Resume.** The core P0 execution gate is proven. The owner verified the default Turbopack build on macOS. Browser connector switching remains untested. P09 is approved. Use the verified Workflow V1 interface for F2 dependants. Keep the parent workflow engine gated on the agreed schema and ABI.

## November 29 — F2 interface freeze

- Owner approved P09. The approved architecture uses the verified Lasna factory and one dedicated destination executor per workflow. Production contracts are still to be built.
- Schema, validator and codec are under `src/lib/workflow/`. Public testnet addresses and route evidence are in `src/config/chains.ts`. Solidity wire types and contract interfaces are in `contracts/src/workflow/WorkflowV1.sol`.
- Canonical config, policy hash, execution ID and callback bytes match in Vitest and Foundry using `contracts/test/fixtures/workflow-v1.json`. Local `pnpm test` passed six Vitest and seven Foundry tests. The network fork test is separately opt-in and has earlier P0 evidence.
- `pnpm typecheck`, `pnpm lint`, `forge fmt --check --root contracts`, `forge build` and the webpack fallback passed in the execution environment. The owner ran the default `pnpm build` at `19f006b` on macOS. Next.js 16.4.6 with Turbopack compiled in 1,296 ms, passed TypeScript, prerendered the starter and finalized successfully. Hosted CI remains pending.
- The owner approved the milestone commit and local squash merge. Next task C1 implements the validated decoder, runtime and dedicated executor behind the frozen interfaces. Enforce bounds and authorization in Solidity, test worst-case gas, and exercise fees and replay before activating workflows. U1 and I1 can consume the V1 schema and interfaces after owner coordination.

## November 29 — C1 specification

- Drafted the C1 checklist on `main` for owner review. The first production milestone is a Base Sepolia Token Received trigger through the Lasna factory to a dedicated Base Sepolia Alert executor. The spec covers all frozen V1 blocks and proposes a reviewed savings vault for deposit policies.
- At the F2 freeze, delivered Cron100 and Cron1000 format and full runtime gas were open. C1 step 5 closed the Cron record question. The three route proofs are in `technical-decisions.md`.
- Drafted documentation only. C1 code, tests and live transactions have not started. The existing uncommitted branch-cleanup preference in `ai-interaction.md` is separate from the C1 spec.

## November 29 — C1 step 1 pending review

- Added the Lasna factory, pending workflow child and V1 config validation for Token Received with up to four Create Alert blocks. The child stores exact config bytes and hashes, belongs to the caller, and receives value forwarded at creation. Funding here is the child's native balance. Activation, subscription and the Omni fee hook are later work.
- `WorkflowFactory.t.sol` verifies registry and creation events, the pending lifecycle, value forwarding and rejection of invalid inputs. The fixture generated by the TypeScript encoder is shared with Vitest. The frozen V1 interface and existing golden fixture are unchanged.
- `pnpm test` passed seven Vitest and sixteen Foundry tests, with the opt-in P0 Lasna fork test skipped. `forge fmt --check --root contracts`, `forge build --root contracts --sizes`, `pnpm lint`, `pnpm typecheck` and `pnpm exec next build --webpack` passed. Foundry used the local Solidity 0.8.29 binary. Default `pnpm build` was blocked when Turbopack tried to bind its CSS worker port in the sandbox.
- Step 1 is uncommitted and awaits the `$implement` review. No live transactions or changes to the frozen interface. Next step is executor authentication and alert emission, replay and revocation tests.

## November 29 — C1 step 2 pending review

- The owner approved step 1 and continued without a checkpoint commit. `ActionExecutor.sol` binds the official proxy by destination chain and the expected Lasna child, owner and config at deployment. It starts enabled for the bound child. Only the owner can disable or re-enable execution. The executor accepts one to four well-formed alerts. One-shot and token spending fail closed until their later steps.
- `ActionExecutor.t.sol` tests the fixture proxy's caller and first-argument injection, outcome logs, processed IDs, replay, sibling and stale config rejection, revoke/re-enable, batch rejection, retry, chain restrictions and fee isolation. Only the configured proxy can debit this executor's native fee balance. Revocation stops actions but preserves fee payment to the official proxy, consistent with P09.
- `pnpm test` passed seven Vitest and twenty-three Foundry tests, with the opt-in P0 fork skipped. Contract formatting and size checks, `pnpm lint`, `pnpm typecheck` and `pnpm build --webpack` passed. The webpack build was used because the default Turbopack CSS worker could not bind a local port in this sandbox during step 1.
- Step 2 is uncommitted. No C1 live transactions or changes to the frozen V1 API. Next, wire the factory-to-alert path, simulate on the Lasna fork and prepare a separately approved Base Sepolia smoke run.

## November 29 — C1 step 3 local and fork evidence

- The owner approved step 2. `Workflow.sol` now binds the destination on owner activation, subscribes to Token Received, and supports owner pause and resume. A validated transfer resolves the alert detail, records the V1 execution ID, requests the callback and emits `CallbackRequested`. A failed system request rolls back the counter, timestamp and deduplication mark. Pause preserves deduplication and the bound destination. Destination revocation remains a separate write.
- `IOmniSystem.sol` holds the same system ABI previously defined in the P0 probe. `SmokeToken.sol` is a disposable Base Sepolia test fixture for emitting the live `Transfer` event. `WorkflowRuntime.t.sol` covers the production loop, readbacks, lifecycle, bad logs, retries and both forks. Default local tests skip forks. The repo used the webpack build after the sandbox blocked the Turbopack worker port in step 1.
- Lasna fork command: `forge test --root contracts --fork-url https://lasna-rpc.rnk.dev --fork-block-number 9485975 --match-test testLasnaForkAcceptsProductionSubscriptionAndRequest -vv`. Base fork command: `forge test --root contracts --fork-url https://sepolia.base.org --fork-block-number 64912668 --match-test testBaseForkDeliversProductionAlertAndBillsRecipient -vv`. Add `--use /tmp/when-solc/solc-0.8.29` on this host. Both fork tests passed. Gas and reserve/billing evidence are in `technical-decisions.md`.
- The changes are uncommitted. No C1 transactions have been broadcast. The frozen V1 interfaces are unchanged. The scoped production live smoke remains step 3’s open check.

### Approved C1 live smoke

- Signer: local encrypted Foundry account `when-testnet`, wallet `0x4263F62504C5d70248f98dC2F6007839A2F6aaB3`. Read-only balances were 0.093855392266586038 Base Sepolia ETH and 0.12083495 lREACT. Gas prices were 6,000,000 wei on Base Sepolia and 100 gwei on Lasna. Recheck before signing.
- Base Sepolia `84532`: call the official faucet `0x2afaFD298b23b62760711756088F75B7409f5967` with 0.005 ETH for expected credit of 0.5 lREACT. Deploy `SmokeToken`, then deploy the dedicated `ActionExecutor` once the Lasna child and config hash are known, with 0.0001 ETH to cover callback fees. After activation readback, send one `transfer(wallet,1)` using the disposable token. Disable the executor after delivery or during cleanup. Base cap is 0.006 ETH including gas and funding. No token approval.
- Lasna `5318007`: deploy `WorkflowFactory`, create one pending workflow with the smoke token and wallet recipient, and credit 0.06 lREACT to the child with the official system’s `depositTo(address)`. Read back owner, hashes, policy, destination proxy, expected child, permission and funding, then activate the verified Base executor address. Confirm the native subscription before the transfer. Pause and confirm unsubscribe during cleanup. Lasna cap is 0.58 lREACT including gas and reserve. The faucet credit is required before Lasna deployment.
- Unsigned RPC estimates were 2,460,512 gas for factory deployment, 220,042 for the smoke token, 621,453 for executor deployment with the proposed fee value and 25,926 for the faucet. Historical fork call traces measured about 1.87 million gas for factory `create`, 58,730 for activate and 41,025 for pause before transaction overhead. Refresh estimates using the actual addresses and stop if either cap would be exceeded.
- Use the pending fixture shape from `contracts/test/fixtures/pending-workflow-v1.json`, with the deployed smoke token and selected recipient. Verify `destinationChainId = 84532`, empty policy hash, alert code 7 and raw amount detail from trigger port 2. Capture matching Base origin log, Lasna native reaction and Base callback receipts and execution ID, plus readbacks for the paused child and disabled executor. Verify `processed(id)` and `ExecutionCompleted` before marking live success. Record the terminal state even if delivery fails.
- On November 29 the owner approved this run within both caps. Read-only preflight reconfirmed balances and gas prices above, Base nonce 13, Lasna nonce 6 and the 25,926-gas faucet estimate. `when-testnet` is present, but the encrypted account requires the owner’s local terminal unlock. First writes are the Base faucet request and disposable token deployment. Await both receipts before preparing Lasna deployment and config. No C1 writes have been sent from this session.
- Verified the Base faucet and SmokeToken deployment receipts. Lasna wallet credit rose by exactly 0.5 to 0.62083495 lREACT. SmokeToken `0x5803f187B937331a038011B8801cc8E5C9cfC21c` matches the compiled bytecode and minted 1,000,000 base units to the signer. [Faucet receipt](https://sepolia.basescan.org/tx/0x72869768558bc1bfe0edbf6281e34ddd1c9294894ebaa40d1c05a89bce63f85d) · [SmokeToken deployment](https://sepolia.basescan.org/tx/0x05eb82983e1e3a6d311aa75b506af63ffc151602be21bfaccac8c3ab06ee9fa5)
- Lasna factory estimate remains 2,460,512 gas. With the wallet’s nonce 6, the predicted factory is `0x5F1999306a86bF3c92Db12a8a8448E25c7Bf58Fb` and its first child would be `0xC9228Df5a8783dEE330712776cB7A8B965d7555b`. Both addresses had empty bytecode. The encoded smoke config with the deployed token and signer recipient is in `/tmp/when-c1-config.RRBoMZ` on this host. Its hash is `0x186ec824d91127133a0a722eb3083950a279205d7b2162507b43c656d1d3735d`. Next, sign factory deployment, simulate child creation with the actual factory, and sign creation only if it matches the predicted child and fits its 2,050,000 gas limit.
- Verified the deployed factory and its registered child at the predicted addresses. The child is owned by the signer, pending, has no executor, targets Base Sepolia and returns the expected config hash and empty policy hash. Lasna balance after both writes was 0.16836979 lREACT. [Factory deployment](https://lasna.reactscan.net/tx/0x38361977aa268caa949f6c660e702d142cdd15b8f327016e29dfec0f9ae71adb) · [Workflow creation](https://lasna.reactscan.net/tx/0x66507e55d8a7dd8990348a2f736fe80fc9e93ea9c2b47fe12309df5b68fdf274)
- Simulated the 0.06 lREACT reserve deposit at 52,188 gas and the exact funded Base executor deployment at 621,453 gas. Lasna next nonce is 8 and Base next nonce is 15, predicting Base executor `0x806D2d81dc964B6ACCd4b2f9047FbFd3e0c47Eea`. Next, verify both funding receipts and all executor bindings before preparing activation.
- Verified the Lasna deposit and Base executor deployment. The child has 0.06 lREACT in reserves and zero debt. The dedicated executor at `0x806D2d81dc964B6ACCd4b2f9047FbFd3e0c47Eea` has 0.0001 ETH and zero debt. Readback confirmed the expected signer, Lasna child, official Base proxy, exact config and empty policy hashes, and enabled permission. Lasna owner balance is 0.102931315 lREACT. [Reserve deposit](https://lasna.reactscan.net/tx/0xd6a48c150deecb0776351fac996ed8f6e0013fe5448f18a4562d914583908fe4) · [Executor deployment](https://sepolia.basescan.org/tx/0x8fd3341adf550d19e4b49a2f266aa3554d15705a85273e26ad853db9a30457e6)
- The child is still pending. Exact Lasna activation estimated 59,763 gas at 100 gwei, with nonce 9. Base smoke `transfer(wallet,1)` estimated 29,860 gas and executor disable estimated 27,832, with Base next nonce 16. Verify the activation receipt and native filter before the transfer.
- Lasna activation succeeded. The child is active, bound to the read-back executor and has zero requests before the origin test. The public `rnk_getFilters` call takes no arguments. Filter UID `0x9cb339bbd4d8efeb47ef6487fabf790e` shows this child active on Base Sepolia for the exact SmokeToken `Transfer` event and indexed signer recipient. Base nonce 16 and transfer estimate 29,860 gas were refreshed. Next, sign exactly one `transfer(wallet,1)` on Base, then correlate receipts and clean up. [Activation receipt](https://lasna.reactscan.net/tx/0xf4009375bfa9ad547585a8339383ba2869f7e61ab447eed29a1b6e734d044e13)
- The live production loop succeeded. The self-transfer of one test-token base unit produced origin log index 15, one autonomous Lasna request and a Base proxy callback with `Alert` code 7 and detail 1, `ExecutionCompleted` and `processed = true`. Execution ID and receipt links are in the C1 section of `technical-decisions.md`. The child reserve is 0.0331575 lREACT and executor native balance is 0.0000992472634 ETH. Next, sign Lasna pause (nonce 10, 41,397 gas estimated) and Base disable (nonce 17, 27,832 gas estimated), then verify both receipts and the inactive filter. Do not trigger again.
- Verified both cleanup receipts. Lasna status is `Paused`, its filter no longer appears in `rnk_getFilters`, and `requestedCount` remains 1. The Base executor is disabled and still reports the execution processed. The wallet debits were 0.52840059 lREACT after the faucet credit and 0.005109725781418875 Base Sepolia ETH. The manifest records the smoke deployment only. The owner approved step 3 after reviewing the cleanup. [Pause receipt](https://lasna.reactscan.net/tx/0xaf03e0867ae5836dc6e7e7a63e8fcb64c9e5b36cb7ae3b72fd929f143377e238) · [Disable receipt](https://sepolia.basescan.org/tx/0xe4f382e7c6fbb2df977989c328705148077b75f3d856ede05a7d24c463f3999d)

## Session handoff template

Add a dated entry after each task or when stopping mid-task. Keep entries short and factual. The integration lead reconciles concurrent entries/task states; avoid conflicting edits to the same status section. A new session should be able to resume without the preceding chat.

```markdown
### YYYY-MM-DD — <task ID> / <short title>
- Status: in progress | blocked | verified | completed
- Agent / owner, branch, worktree, base commit:
- Goal and scope:
- Changes / relevant file paths:
- Shared schema/ABI or decisions affected (link decision ID):
- Test/build commands + actual results:
- Unrun checks and why:
- Live testnet evidence: chain IDs, public contract addresses, tx hashes/explorer links (or not run):
- Known bugs, blockers, partial deployments and recovery notes:
- Commit/merge status (do not assume approval):
- Exact next step and acceptance criterion:
- Manual actions / decisions needed from owner:
```

Never include private keys, provider credentials, tokens, seed phrases or other secrets. Public addresses and transaction hashes are acceptable. Distinguish tested facts from assumptions. Preserve failed attempts that matter so the next session does not repeat them.


## C1 step 4 — Event triggers

- Token Sent filters the indexed sender. Token Approval filters the indexed owner and optional spender. Both resolve their address and amount ports. Contract Event supports zero to eight static fields and three indexed fields, and resolves values in declaration order.
- Config validation rejects invalid descriptors, filters for missing topics, nonzero words for unset filters, unsupported origins and out-of-range port references. Reaction validation checks source, emitter, exact topics, topic count, unused topic words, data length and canonical address/bool words. A zero filter stays exact. When a filter word equals Omni’s wildcard sentinel, the contract enforces exact equality after delivery. The same subscription tuple is used for activate, pause and resume.
- Six new Foundry tests verify the three triggers, all eight custom ports, empty events, filter widening, exact zero, canonical decoding and malformed config/log rejection. Existing local Token Received end-to-end coverage still passes. `FOUNDRY_SOLC=/tmp/when-solc/solc-0.8.29 pnpm test` passed 7 Vitest and 33 Foundry tests locally, with 3 fork-only tests skipped by the default run. The existing production Token Received regressions passed separately on the pinned Lasna and Base Sepolia forks. Solidity format and size checks, lint, typecheck and the Webpack production build passed.
- The owner approved step 4. Testing the new event triggers used local protocol doubles.


## C1 step 5 — Scheduling and terminal pause

- Matched Lasna origin logs to successful native system `trigger` receipts for Cron10, Cron100 and Cron1000. Delivered records use `opCode = 2`, empty data and an indexed tick block equal to the record block number. The sampled receipts and source indices are in `technical-decisions.md`. The observed format agrees with F2.
- Scheduled workflows use Lasna reaction time, keep the original start/interval alignment across missed intervals and owner pause/resume, and use only the verified Lasna → Base Sepolia callback route. Terminal Pause unsubscribes and sets `Ended` in the committing reaction. A local-only workflow has destination and executor zero and produces no callback request.
- `ActionExecutor` takes a fourth constructor argument, `oneShotRequired`, and exposes a concrete readback for deployment preflight. It requires the callback flag to match and permits one successful batch in this mode, even across permission toggles. A failed batch rolls back the one-shot state. The already deployed smoke executor used the prior constructor. The Workflow V1 config bytes and callback signature are unchanged.
- Local checks passed 40 Foundry tests and 7 Vitest tests with `FOUNDRY_SOLC=/tmp/when-solc/solc-0.8.29 pnpm test`. Typecheck, lint, Solidity format and size checks, and the Webpack production build passed. The existing Lasna Token Received and Base callback regression forks passed.
- The Lasna fork at block 9526001 replayed the observed Cron1000 record through the real system contract and verified `Unsubscribe`, the matching `CallbackRequested`, terminal state and reserve billing. Run `forge test --root contracts --fork-url https://lasna-rpc.rnk.dev --fork-block-number 9526001 --match-test testLasnaForkReplaysObservedCron1000AndEndsWorkflow -vv` with the pinned compiler.
- The owner approved step 5. Production scheduled end-to-end delivery remains the separately approved step 10 smoke.


## C1 step 6 — Typed data evaluation

- Get Event Data reads a trigger port. Set Variable forwards its operand type and value. Calculate and Compare Values resolve literals and preceding outputs, with token identity checked as chain, token and decimals at registration. Data and comparison blocks expose one port at index zero. Forward/self references, action-output references, wrong operand shapes and incompatible types fail registration.
- Arithmetic faults discard the run before a callback, schedule checkpoint or terminal unsubscribe. Percent scaling splits the dividend into quotient and remainder so the floor remains correct for a full-width value. Basis-points values stay within the V1 range of 0–10,000.
- Canonical config bytes are stored internally as packed 16-bit words with separate full-width values. The factory test and 24-block gas cases verify exact public config bytes and hashes, including block ID 65,535. No extra contract or external dependency was introduced.
- At Lasna block 9526001, the real system used 444,221 gas inside `trigger` for 22 calculations with trigger references and one alert, and 711,259 for 22 calculations with full-width amount literals and one alert. Both used cold state, accepted the request within the 900,000 call budget and debited the simulated reserve. Run `forge test --root contracts --fork-url https://lasna-rpc.rnk.dev --fork-block-number 9526001 --match-contract WorkflowDataGasTest -vvvv` with the pinned compiler. The pinned Lasna Cron1000 and Token Received regressions passed too. Step 10 still owns the full runtime and destination gas bounds.
- Local checks passed 49 Foundry tests and 7 Vitest tests with `FOUNDRY_SOLC=/tmp/when-solc/solc-0.8.29 pnpm test`. Typecheck, lint, Solidity format and size checks, and the Webpack build passed. The owner approved step 6 and continued to conditional control flow and cooldown.


## C1 step 7 — Control flow and cooldown

- The Solidity decoder checks both flattened branches, global ID uniqueness, scope, span bounds, depth and the four-action limit on any path. The interpreter visits the chosen branch only and preserves action order.
- Cooldown gates are independent per immutable block and allow execution exactly at their reaction-time deadline. A blocked path discards queued actions. Selected gates checkpoint only on a committed callback request or terminal pause. Request failure rolls them back. A valid actionless scheduled run advances cadence. A final Pause ends and unsubscribes locally when the selected path has no actions.
- Local checks passed with `FOUNDRY_SOLC=/tmp/when-solc/solc-0.8.29 pnpm test` (57 Foundry and 7 Vitest), `forge fmt --check --root contracts`, Solidity size checks with the pinned compiler, `pnpm typecheck`, `pnpm lint` and `pnpm build --webpack`. Four fork-only tests are skipped in the default suite.
- The pinned Lasna fork at block 9526001 passed all five selected Lasna tests. The 24-block conditional trace charged 730,771 gas inside `trigger` and reduced the simulated reserve by 0.0779501 lREACT. The program selected 16 cooldowns and four alerts, then unsubscribed. The reference and wide-literal tests used 449,304 and 715,542 gas after the control-flow update. Reproduce with `forge test --root contracts --use /tmp/when-solc/solc-0.8.29 --fork-url https://lasna-rpc.rnk.dev --fork-block-number 9526001 --match-contract 'WorkflowDataGasTest|WorkflowRuntimeForkTest' -vvvv`. The Base-only test skips on Lasna.
- Factory and child runtime sizes are 20,002 and 9,650 bytes. The factory has 4,574 bytes of runtime headroom under EIP-170. The owner approved step 7 and continued to bounded token transfers. Step 10 still needs the full spending-path gas checks and separate approval for the production live smoke.

## C1 step 8 — Bounded token transfers

- Lasna validates all transfer policies and references across both branches, checks amount chain, token and decimals against each policy, and omits resolved zero spends. The callback carries the existing V1 action shape. The executor takes the canonical policy array as its fifth constructor argument and hashes it for I1 readback. Pass an empty array for alert-only deployments. The existing live alert deployment used earlier bytecode.
- The destination debits the bound owner or the executor according to the policy. It requires an exact ERC-20 debit and credit, aggregates per-run caps by policy index, stores the remaining lifetime budget and guards callback and withdrawal entry points against reentrancy. A failed action rolls back the full batch, including token balances and allowances, the budget, one-shot state and replay marker. The owner can withdraw isolated tokens while the executor is disabled. Fee-on-transfer and balance-changing tokens that fail the exact check, false-returning and incompatible tokens, and self-transfers are unsupported. A token that returns no value can pass when its balance movements are exact.
- Local suite with `FOUNDRY_SOLC=/tmp/when-solc/solc-0.8.29 pnpm test` passed 66 Foundry and 7 Vitest tests. Six opt-in fork tests skip in the default run. `forge fmt --check --root contracts`, Solidity size checks, `pnpm typecheck`, `pnpm lint` and `pnpm build --webpack` passed. Factory, Workflow and ActionExecutor runtime sizes were 20,998, 9,914 and 4,371 bytes. Factory headroom is 3,578 bytes under EIP-170.
- Base Sepolia fork block 64912668 passed the prior alert regression and four cold allowance transfers through the official proxy. The four-transfer proxy call used 353,301 gas of 500,000, including 279,231 in the executor, and charged 2,394,097,200,000 simulated wei. Use `forge test --root contracts --use /tmp/when-solc/solc-0.8.29 --fork-url https://sepolia.base.org --fork-block-number 64912668 --match-test testBaseForkDelivers -vvvv`.
- Lasna fork block 9526001 passed the previous five cases and a transfer request targeting Unichain Sepolia with the 500,000 callback gas setting. The transfer request used 182,329 gas inside the system `trigger` call. Use `forge test --root contracts --use /tmp/when-solc/solc-0.8.29 --fork-url https://lasna-rpc.rnk.dev --fork-block-number 9526001 --match-test 'testLasnaFork|testMaximum.*GasBudget' -vvvv`.
- The owner approved step 8 and continued to vault deposits. Step 10 owns final gas bounds and the separately approved live smoke.


## C1 step 9 — Vault deposits

- `SavingsVault.sol` tracks exact credited balances by owner and token and guards deposits and caller-owned withdrawals against reentrancy. `ExactToken.sol` checks temporary approvals by readback. `ActionExecutor.sol` adds the immutable vault as its sixth constructor argument, binds the declared target to it, and verifies the hash of the exact runtime artifact. Pass the zero address for alert-only and transfer-only executors. I1 owns the release-address and eligible-token check and executor readback before activation. No vault address is assigned for either testnet yet. Earlier live C1 smoke addresses use earlier bytecode.
- `WorkflowConfig.sol`, `WorkflowPolicy.sol` and `WorkflowData.sol` reuse the transfer checks and amount encoding for deposits. Both spending policies are bound to their correct action opcode. `Workflow.sol` requests 900,000 callback gas for a batch containing a deposit. The 750,000-gas attempt with the initial vault lock exhausted forwarded gas on the fourth deposit. The final nonzero lock and 900,000-gas request passed both destination forks.
- Local verification with `FOUNDRY_SOLC=/tmp/when-solc/solc-0.8.29 pnpm test` passed 71 Foundry and 7 Vitest tests, with eight opt-in fork tests skipped in that run. New cases cover both funding modes, initiating a deposit from an origin value, zero-spend omission, custody and withdrawal isolation, binding, reentrancy and atomic rollback when a token refuses to clear allowance. Solidity format and size checks, typecheck, lint and the Webpack build passed. Factory, Workflow, ActionExecutor and SavingsVault runtimes measure 21,138, 9,980, 5,219 and 1,771 bytes respectively.
- Run the pinned compiler with `forge test --root contracts --fork-url https://sepolia.base.org --fork-block-number 64912668 --match-test 'test(Base|Destination)ForkDelivers' -vvvv` for Base Sepolia and `forge test --root contracts --fork-url https://sepolia.unichain.org --fork-block-number 69053564 --match-test testDestinationForkDelivers -vvvv` for Unichain Sepolia. The four-deposit batch stored four owner credits, debited the corresponding spend budgets by the requested amounts and cleared every temporary allowance. It consumed 586,990 and 586,980 gas after refunds respectively in the proxy entry traces. The Lasna command from step 8 now covers the 900,000-gas deposit request to Unichain Sepolia and the transfer regression. Seven Lasna fork tests passed.
- The owner approved step 9. The tests above ran in local forks. Step 10 owns the final bounds and live proofs, with separate approval for each broadcast sequence.


## C1 step 10 — Full verification and live smoke preflight

- `WorkflowRuntime.t.sol` runs the exact F2 config through the production factory and checks the derived amount and hash. `WorkflowData.t.sol` adds the maximum cold cooldown and depth-three stress cases. `WorkflowDeposit.t.sol` exercises the proxy for four alerts, a mixed batch, four deposits and a prefunded test-token transfer. `SmokeConfig.sol` produces the exact draft configs used by `WorkflowSmokePreflight.t.sol` on the official Lasna system. `SmokeToken.sol` now permits deployment on Unichain Sepolia for the destination prefund.
- `FOUNDRY_SOLC=/tmp/when-solc/solc-0.8.29 pnpm test` passed 74 Foundry and 7 Vitest tests. Twelve fork-only tests skip locally. Solidity format and size checks, typecheck, lint and the Webpack build passed. The default Turbopack build again hit a sandbox-denied CSS worker port. Logs are under `/tmp/when-c1-step10-*` on this host.
- Add `--use /tmp/when-solc/solc-0.8.29` to `forge test --root contracts` on this host. The Lasna fork at 9526001 passed 10 tests with `--match-test 'testLasnaFork|testMaximum.*GasBudget'`. Base Sepolia at 64912668 passed six with `--match-test 'test(Base|Destination)ForkDelivers'`. Unichain Sepolia at 69053564 passed four with `--match-test testDestinationForkDelivers`. Exact gas traces are in the decision log.
- Read-only estimates on the public RPCs were 4,648,113 gas for the Lasna factory, 1,293,384 for the funded Base executor shape, 1,408,289 for the funded Unichain executor shape, 220,311 for the Unichain smoke token, 25,926 for the Base faucet at 0.012 ETH, and 29,860 for the Base smoke-token self-transfer. Child creation traces on the Lasna fork used 2,343,384 and 2,354,848 gas inside `create`, before top-level transaction overhead. The official system accepted both one-shot requests and ended both simulated workflows. Refresh estimates and readbacks using the final addresses before signing.

### Authorized live sequences

- **Wallet and funding.** Use owner `0x4263F62504C5d70248f98dC2F6007839A2F6aaB3` with the local encrypted `when-testnet` alias. Read-only balance was 0.088745666485167163 Base Sepolia ETH, 0.09243436 lREACT and 0.009892187789053406 Unichain Sepolia ETH. Gas prices were 6,000,000, 100,000,000,000 and 1,500,000 wei, respectively. The scheduled run includes one official Base faucet request of 0.012 ETH, expected to credit 1.2 lREACT. Verify the actual credit before deploying. [Official faucet details](https://dev.reactive.network/debugging#testnet-react-not-received)
- **A. Scheduled alert and shared setup.** Caps including fees and funding are 0.0125 Base Sepolia ETH and 0.84 lREACT. After the faucet credit, deploy the current `WorkflowFactory` on Lasna. Build a three-step config with Cron10 eligible from the current Lasna block timestamp, a timestamp-detail alert and terminal Pause. Create the pending child, reserve 0.06 lREACT, and deploy its dedicated Base executor with 0.0001 ETH, the matching hash, one-shot enabled, empty policies and zero vault. Verify owner, child, hashes, proxy, funding and permission. Activate and capture the first eligible cron log, native reaction, Base alert and outcome, once-only count and terminal unsubscribe. Disable the Base executor after delivery. If the child is still active when aborting, pause it and check that the filter disappears.
- **B. Cross-chain prefunded transfer.** Separate caps including fees and funding are 0.0005 Base Sepolia ETH, 0.36 lREACT and 0.001 Unichain Sepolia ETH. Reuse the current factory from A and the previously deployed Base SmokeToken `0x5803f187B937331a038011B8801cc8E5C9cfC21c`. Deploy the disposable SmokeToken on Unichain. Create one pending child for the Base token receipt, a one-unit transfer and terminal Pause, and fund 0.06 lREACT in reserves. Deploy the bound, one-shot Unichain executor with 0.0001 ETH and prefund it with exactly one Unichain test-token base unit. Verify bindings, policy, fee balance, token balance and the native filter before sending one one-unit Base self-transfer. Verify the linked reaction and Unichain outcome, executor token balance zero, owner credit one, remaining policy budget zero and terminal unsubscribe. Disable the executor after delivery. If aborting, pause an active child, disable the executor and recover any unspent token prefund. The origin token and destination token are separate deployments. No ERC-20 approvals are part of either run.
- **Unsigned config builder.** From `contracts/`, run `forge script script/SmokeConfig.sol:SmokeConfig --sig 'schedule(uint64)' <lasnaTimestamp>` or `forge script script/SmokeConfig.sol:SmokeConfig --sig 'transfer(address,address,address)' <owner> <baseToken> <unichainToken>`. Use the local compiler override if needed and extract the `0: bytes` return. Check the exact config hash and on-chain child and executor readbacks before activation. Keep the live hashes and readbacks in a deployment manifest only after confirmation.


- The owner approved A followed by B on November 29 under the caps above. The unsigned preflight confirmed chain IDs 84532 and 5318007, wallet balances of 0.088745666485167163 Base Sepolia ETH and 0.09243436 lREACT, and pending nonces of 18 and 11. Base Sepolia quoted 6,000,000 wei per gas and estimated 25,926 gas for the 0.012 ETH faucet request. First action is the single Base faucet request with the owner’s locally unlocked `when-testnet` keystore. Check receipt success and the expected Lasna wallet balance of 1.29243436 lREACT before preparing factory deployment. No broadcast or commit has been made in this session.


- Run A faucet confirmed at Base Sepolia block 65135955. The receipt succeeded, used 25,585 gas, and charged 335,109,961,945 wei in execution and L1 fees. Sender, faucet, beneficiary, nonce 18 and 0.012 ETH value matched. The Lasna wallet now holds 1.29243436 lREACT, up exactly 1.2. Lasna pending nonce is 11 and gas price is 100 gwei. The current factory deployment estimates 4,648,113 gas. A 4,800,000 gas limit at 100 gwei caps this transaction at 0.48 lREACT with zero value. Predicted factory `0xA65BbB8a2C8fdb4a1cFe50A59Ae8f552E7e70c1f` had empty code. Next, verify the locally signed factory deployment receipt and runtime code before creating the scheduled child. [Faucet receipt](https://sepolia.basescan.org/tx/0xb4c6f1e75e5203a18a3c253dcc4a6dd2ad459cc6e1a6ad042a251a2c21b5bb4d)


- The owner deployed the production Lasna factory at `0xA65BbB8a2C8fdb4a1cFe50A59Ae8f552E7e70c1f` in block 9529976. Receipt status is success and the runtime bytecode exactly matches the pinned build. Gas used was 4,610,356 and the signer balance decreased by 0.4610356 lREACT to 0.83139876 lREACT. The factory registry count for the owner is zero. The planned Cron10 config has start 1795949212, is stored in `/tmp/when-c1-step10-live-schedule.hex`, and hashes to `0x62427efc03d70e751cd9a0fa093ab8466bfd77ce2685c4026e3c68f0e8ed2ff8`. Unsigned `create(bytes)` estimated 2,363,150 gas and returned predicted child `0x069E4CDE5f52e18fE0B71B131a80b79041aba876`. Next write is zero-value creation at nonce 12 with a 2,450,000 gas limit and 100 gwei. Confirm pending state and hashes before funding and binding the Base executor. [Factory deployment](https://lasna.reactscan.net/tx/0x24f682fb670afc174c63b88a7d713e5df80c9acef3f1bd10cf7ed0a932a76c77)


- Run A scheduled child creation confirmed at Lasna block 9530088. Gas used was 2,343,384 and the owner balance is 0.59706036 lREACT. The registry lists `0x069E4CDE5f52e18fE0B71B131a80b79041aba876` at index zero. The child is Pending, owned by the signer, targets Base Sepolia and has zero executor and reserves. The config hash matches the prepared bytes and the empty policy hash is `0x569e75fc77c1a856f6daaf9e69d8a9566ca34aa47f9133711ce065a571af0cfd`. [Child creation](https://lasna.reactscan.net/tx/0xdfff6b7de07f652b50ec8a0769ffa621ceb3a90ddd9b1d4b9d864a6dc0edac3f)
- Remaining setup before activation. The 0.06 lREACT deposit estimates 52,188 gas at Lasna nonce 13. Use a 60,000 gas limit at 100 gwei. The Base executor with the exact child, config hash, one-shot enabled, empty policy array and zero vault estimates 1,293,602 gas with 0.0001 ETH. Base nonce is 19 at 6,000,000 wei per gas. Predicted executor `0x2c07ae8332886C624678d9a20cc6a39fD7CCDD20` has empty code. Use 1,400,000 gas. Verify the funded balances, zero debt and binding readbacks before preparing activation.


- Run A reserves and executor verified. The 0.06 lREACT reserve deposit succeeded at Lasna block 9530181 with 51,795 gas. The child is Pending, has zero debt and zero requests, and Lasna wallet balance is 0.53188086 lREACT. Base executor `0x2c07ae8332886C624678d9a20cc6a39fD7CCDD20` deployed successfully at Base block 65137635 with 1,282,258 gas. Readbacks matched the owner, child, official Base proxy, config and policy hashes, enabled one-shot behavior, and zero vault address. Executor balance is 0.0001 ETH and proxy debt is zero. Base wallet balance is 0.076632040374130494 ETH with pending nonce 20. [Reserve deposit](https://lasna.reactscan.net/tx/0x7fe6c86eb383d629dfc9ec11c0989675292274a0ada3ac63a9b39ee7ce499a7f) [Executor deployment](https://sepolia.basescan.org/tx/0xd55a2be6aea93322cd94894441eaefe75c03ef900dfff44847eea65e0f1fc768)
- Run A activation simulated at 59,983 gas with exact executor address. The next write is `activate(address)` on Lasna at pending nonce 14, zero value, a 70,000 gas limit and 100 gwei. The start threshold has elapsed. Verify Subscribe, one eligible Cron10 reaction, terminal unsubscribe, Base alert and matching execution outcome before cleanup.


- Run A activated at Lasna block 9530276 and emitted the Cron10 subscription. The Cron10 origin at block 9530280 used log index 1. Native reaction in block 9530281 emitted Unsubscribe and one CallbackRequested. The official Base proxy delivered Alert 7 with timestamp detail 1795949486 and ExecutionCompleted in block 65138099. The recomputed execution ID is `0xd2423339f8c2f267f14c4e37e9c53b5cc265f0d69319699bf6cbc6c7aa859712` and `processed(id)` is true. Lasna readbacks are Ended, one request and no active filter. The reaction used 198,225 gas and debited 0.0249001 lREACT. The callback used 109,959 gas and debited 0.0000008222676 Base Sepolia ETH. Next write is Base `setEnabled(false)` at nonce 20 with zero value. Estimated 28,031 gas at 6,000,000 wei. Verify disabled permission and processed state before starting Run B. [Activation](https://lasna.reactscan.net/tx/0xcfdfeb691d46d1ed20ae5bbad8c9f92242cc0b6836317f97b2ffc72cb186f925) · [Cron10 origin](https://lasna.reactscan.net/tx/0x07134bf46df1a7c46dd0b5691b4254d9b41a4ebfdfb7ccec5cbf83bc58665084) · [Reaction](https://lasna.reactscan.net/tx/0x262a41200abb0e9c7d62c5d91c58843b4eecd17a23ec8cef2f8db906831dc5b3) · [Base outcome](https://sepolia.basescan.org/tx/0x0616029c956758deaf9422a72606633c785ca40bcf336017e835aefa1860b625)


- Run A cleanup confirmed at Base Sepolia block 65138666. `PermissionChanged(false)`, `enabled() = false`, `processed(id) = true`, Lasna Ended and requested count one. The measured owner debit for Run A was 0.012113910795820418 Base Sepolia ETH and 0.76647 lREACT after faucet credit, within both caps. Final addresses, evidence and contract charges are recorded in `contracts/deployments/c1-scheduled-smoke.json`. [Cleanup receipt](https://sepolia.basescan.org/tx/0x169b8f466e2d475e2e4727cf13de22ecd00feac9457833df1ca636716360438b)
- Run B preflight. Base SmokeToken owner balance remains 1,000,000 units. Lasna owner has 0.52596436 lREACT and pending nonce 15. Unichain chain ID 1301, balance 0.009892187789053406 ETH, pending nonce 3 and gas price 1,500,000 wei. The exact disposable token estimated 220,311 gas and its predicted address `0x0D505B6FaD034Eed8d617095111496B4078069b8` has empty code. First write is Unichain token deployment at gas limit 250,000 and zero value. With the predicted token, the provisional config in `/tmp/when-c1-step10-live-transfer.hex` hashes to `0x791a9b2eac345eaba08715dd9f62d53eb17d89dd772ceea7155491a4544a1945`. Unsigned Lasna creation estimates 2,420,267 gas and predicts child `0x79EC3c429349Bc39F1cAA4d52C666e2b8635665E`. Verify the actual token deployment and minted balance before signing child creation.


- Run B Unichain SmokeToken deployment confirmed at block 69097306 with 217,418 gas. Token `0x0D505B6FaD034Eed8d617095111496B4078069b8` matches the pinned runtime and minted 1,000,000 base units with six decimals, all held by the owner. Unichain pending nonce is four. The Lasna factory still lists one workflow. The finalized transfer config matches the provisional hash and unsigned simulation returned child `0x79EC3c429349Bc39F1cAA4d52C666e2b8635665E`, with 2,420,267 gas estimated. Next write is zero-value Lasna creation at nonce 15 with 2,500,000 gas at 100 gwei, a fee cap of 0.25 lREACT. [Unichain token deployment](https://sepolia.uniscan.xyz/tx/0x9d58d12f998eee9844c7ff748bdd87f419f66fd3e5888798ab6f603d379981f5)


- Run B child creation confirmed in Lasna block 9530572 with 2,400,052 gas. The owner registry count is two and index one is `0x79EC3c429349Bc39F1cAA4d52C666e2b8635665E`. Child owner, Pending status, config hash, destination chain 1301 and policy hash `0x00a7dcdccc617fa7de5b0bf6dbb2550bc3638440a9906c30c77badc3c267ea5e` matched. Both executor and reserve are empty. Lasna wallet is 0.28595916 lREACT, pending nonce 16, and the 0.06 lREACT reserve deposit estimates 52,188 gas. The exact Unichain executor including a one-unit allowance-free prefunded policy and 0.0001 ETH estimates 1,408,724 gas. Unichain wallet is 0.009891076463736512 ETH, nonce four, gas price 1,500,000 wei. Predicted executor `0x5F7e4ff6035092f2870bc496b9a32335F0867195` has empty code on Unichain. Verify both receipts and the executor bindings before transferring the one-unit test-token prefund. [Child creation](https://lasna.reactscan.net/tx/0x18a54f41c7ca8d712e13c170375f60b670643bde1e0d672f2b79d0610d5fec59)


- Run B reserve deposit confirmed at Lasna block 9530662 using 51,795 gas. Child has 0.06 lREACT reserves, zero debt and Pending status. Lasna pending nonce is 17, balance is 0.22077966 lREACT and the exact activation simulation estimates 59,973 gas. Unichain executor deployment confirmed at block 69097487 using 1,396,474 gas. Executor owner, bound child and official proxy, config and policy hashes, one-shot flag, zero vault address, enabled permission and one-unit remaining budget matched. Fee balance is 0.0001 ETH and proxy debt zero. Executor token balance is zero and owner holds 1,000,000 base units. Transfer exactly one base unit to the executor on Unichain at nonce five. Estimate was 51,814 gas at 1,500,000 wei. Verify the transfer receipt and balance before Lasna activation. [Reserve deposit](https://lasna.reactscan.net/tx/0x75e7dcc41c90ef298ea634ba83f0245d3303ff82cf2f14a280326a98998528b7) · [Executor deployment](https://sepolia.uniscan.xyz/tx/0xa81089fa66a3b8ebce627555b539b07efce50cd22d82c57dfc617d801325f26c)


- Run B prefund confirmed at Unichain block 69097589, with 51,421 gas used. The Transfer log and readbacks prove one unit in the executor and 999,999 in the owner wallet. Budget is still one and callback permission enabled. Lasna still shows Pending and zero requests. Activate at nonce 17 with the verified Unichain executor, zero value, a 70,000 gas limit and 100 gwei. The exact estimate is 59,973. Base origin preflight saw pending nonce 21, gas price 6,000,000 wei and a 29,860-gas estimate for the one-unit self-transfer. Sign the Base origin only after the native Lasna filter is verified. [Token prefund](https://sepolia.uniscan.xyz/tx/0x799be1ca9ceaf7b866ced6496d0b46a72bf16e34017eba03cc45152dd305d1af)


- Run B activation confirmed at Lasna block 9530850 using 59,155 gas. Child is Active, bound to the verified Unichain executor, with zero requests. Native filter UID `0x9cb339bbd4d8efeb47ef6487fabf790e` contains this child with Active true for Base Sepolia SmokeToken Transfer and exact recipient owner. Base balance is 1,000,000 test units, pending nonce 21 and gas price 6,000,000 wei, with 29,860 gas estimated for the one-unit self-transfer. Use a 35,000 gas limit and no value. Verify the Base origin log, Lasna reaction and Unichain outcome and balances before disabling the executor. [Activation receipt](https://lasna.reactscan.net/tx/0x28f96e997455b8ad360f3a42af9596de6bf7214c18734936a9990f83ff19ed1a)


- Run B live spend succeeded. Base self-transfer was mined at block 65141497 with log index 20. The native Lasna reaction at block 9530915 emitted Unsubscribe and one CallbackRequested for Unichain. The official Unichain proxy delivered the callback at block 69097742. The token emitted Transfer of one base unit from executor to owner and the executor emitted ExecutionCompleted for the recomputed execution ID `0x054c9b1f1fdfb618cf09d4f7a97c61bfe4e6661c161e19937cedd65cd4c07840`. Owner balance returned to 1,000,000 and executor balance and remaining budget are zero. Destination `processed(id)` is true. Lasna is Ended with one request and zero matching active filters. Base origin, Lasna reaction and Unichain callback used 26,709, 202,925 and 132,113 gas. The reaction debited 0.0252919 lREACT and the callback debited 0.0000002583768 Unichain ETH. Next write is zero-value Unichain `setEnabled(false)` at nonce six. Its estimate is 28,031 gas at 1,500,000 wei. Verify disabled permission and preserved outcome afterward. [Base origin](https://sepolia.basescan.org/tx/0x749c1119e59068264a74c0967940da71c23d3eefb58a00821e37a9c14a0c9dd7) · [Lasna reaction](https://lasna.reactscan.net/tx/0xc00a17d4ffad4a3758a4d0751a9095a2f77783097c51ac90723d05d88cac064c) · [Unichain outcome](https://sepolia.uniscan.xyz/tx/0x31959fe3dfc9f1d66153a3819824e9234eabbebc1fcb0e6ff5a0fa08e3546074)


- Run B cleanup confirmed at Unichain block 69097865. The receipt used 27,685 gas and emitted PermissionChanged(false). Readbacks show disabled, still processed, zero remaining budget, zero executor token balance, and 1,000,000 owner token units. Lasna remains Ended with one request and zero active filters. Owner debits for Run B were 0.000000228689362753 Base Sepolia ETH, 0.31110020 lREACT, and 0.000107869156068964 Unichain Sepolia ETH. All caps were met. Receipts and balances are recorded in `contracts/deployments/c1-cross-chain-smoke.json`. Step 10 is ready for owner review before `$audit`. [Cleanup receipt](https://sepolia.uniscan.xyz/tx/0x67b63d0efe2246d309c218b872f2ac23f458898a40016d6d9155a33789f01053)


## C1 step 11 — Audit fixes

- `Workflow.sol` and `ActionExecutor.sol` add owner-only recovery of direct native balances. Workflow recovery is available while Pending, Paused or Ended. Executor recovery requires disabled permission and uses the existing reentrancy guard. Recovery leaves subscription, token, spend budget and processed state intact. Protocol reserves held by the system or proxy stay separate.
- `codec.ts` adds `encodeWorkflowForDeployment` for I1 to reject unsupported routes and allowance-backed self-transfers before signature. `WorkflowConfig.sol` and `ActionExecutor.sol` reject deterministic self-transfers at construction. `WorkflowPolicy.sol` shares policy target checks. Wire fixtures and existing prefunded payouts retain their behavior.
- `WorkflowRuntime.t.sol` verifies native withdrawal for pending, paused and ended children and rejection while active. `WorkflowTransfer.t.sol` verifies owner privileges, disabled-only executor recovery, token and replay isolation and the self-transfer construction guards. `codec.test.ts` verifies deployment route rejection and byte parity for an accepted config.
- Verified with the pinned compiler. `pnpm test` passed 77 Foundry tests and 9 Vitest tests. All 20 selected Lasna, Base and Unichain fork regressions passed using the step 10 commands. Typecheck, lint, Solidity build and formatting, and the Webpack build passed. The highest measured reaction gas remains 830,819. The factory/runtime size check passed. Logs are under `/tmp/when-c1-remediation-*` on this host.
- The owner approved step 11 for C1 completion. The old smoke deployments are already ended and disabled where appropriate and do not contain the new recovery method. Deploying revised artifacts is a separate live operation. No deployments or commits were made for the fixes.


## C1 completion

- The owner approved the audited implementation and the local squash merge. The final local suite passed 77 Foundry and 9 Vitest tests, plus typecheck, lint, the Webpack build and Solidity size and format checks. The final C1 code also passed all 20 previously run pinned fork regressions.
- Production smoke receipts and verified cleanup are in the three files under `contracts/deployments/`. The newer recovery and preflight fixes have local and pinned fork evidence. A live deployment of that bytecode requires separate approval. The unrelated local `ai-interaction.md` edit remains unstaged.

### 2026-11-29 — I1 feature specification

- On `main`, drafted I1 in `context/current-feature.md` for owner review. It covers the wallet, bounded RPC proxy, resumable activation, registry discovery and basic owner controls. Depends on F2, C1 and U1. I2 owns run history and the full live callback demonstration.
- Compared editor entry points, chain registry and C1 factory/child/executor interfaces. Earlier smoke releases are evidence only. Current release artifacts, factory identity and destination vault/token eligibility must be verified before the affected writes are enabled.
- Resume after owner review with `$implement` on the proposed `feature/wallet-deployment` branch, starting at I1.1. Preserve the existing local edit in `context/ai-interaction.md`. No code, dependency, git history or on-chain changes during specification. Validation for this docs-only change is `git diff --check`.

### 2026-11-30 — I1.1 chain clients and release artifacts

- Implemented on `feature/wallet-deployment`. The browser read client targets the planned same-origin RPC route. Release guards verify network and exact pinned factory/vault runtime hashes, and verify vault token eligibility. Leave the release addresses empty until matching deployments are verified.
- Forced the pinned Foundry build and checked the generated Workflow V1 artifact export. Lint, typecheck, 54 Vitest tests, 77 local Foundry tests, Webpack production build and `git diff --check` passed. Twelve opt-in fork tests skipped. Turbopack remained blocked by the local CSS worker port restriction on retry.
- I1.1 awaits owner review. On approval, check off I1.1 and start I1.2. No dependencies, transactions or commits. Preserve the existing local edit in `context/ai-interaction.md`.

### 2026-11-30 — I1.2 bounded RPC route

- I1.1 was approved. I1.2 is implemented on `feature/wallet-deployment` and awaits review. `rpc-policy.ts` validates methods, bounds and canonical ABI arguments. `rpc.ts` handles server-only upstream requests, per-chain in-process limits, response sanitization and timeouts. Environment reads live in the route handler. Public setup is in README.
- The live read-only smoke through the Webpack production server passed on all three networks. Verified chain IDs, C1 receipts, Lasna registry and unsigned create, one-block Base log match, and pinned executor gas estimate on Unichain. Details are in the P08 decision entry. No signer, broadcast, deployment or quota-setting changes.
- Lint, typecheck, 63 Vitest tests, 77 local Foundry tests, Webpack production build and `git diff --check` passed. Twelve opt-in fork tests skipped. Default Turbopack hit the local CSS worker port restriction. Temporary smoke script `/tmp/when-i12-smoke.cjs` and build/test logs `/tmp/when-i12-*.log` were kept locally. Preview server stopped.
- On approval, check off I1.2 and start I1.3. Verify approved connector package versions and configuration before changing dependencies. Preserve the unrelated local edit in `context/ai-interaction.md`.

### 2026-11-30 — I1.3 wallet dependency preflight

- I1.2 approved. npm peer metadata supports AppKit and its Wagmi adapter at 2.0.0, Wagmi 3.7.11 and TanStack React Query 5.108.4 with existing Viem 2.58.8, React 19 and the locked TypeScript 5.9.3. The adapter also declares Wagmi core and connectors peers. Verify the lock resolves these to Wagmi's own versions (3.6.9 and 8.2.4).
- Reown documentation confirms custom networks and explicit Wagmi transports. Use the three reviewed chains, the existing same-origin proxy for app reads and local wallet signing. Disable social/email wallets. Keep guest routes usable with no Reown project ID.
- Awaiting owner approval to add the four exact packages as required by the I1 scope and AI interaction guidance. No package or implementation changes yet for I1.3.

### 2026-11-30 — I1.3 wallet implementation

- Added the four approved exact packages. The lock uses Wagmi core 3.6.9 and connectors 8.2.4 for the adapter. Frozen install passed. pnpm reported optional Coinbase payment SDK peer mismatches. Payment features are disabled. The root pnpm policy skips AppKit's version-check-only postinstall.
- The builder header initializes AppKit client-side only with `NEXT_PUBLIC_REOWN_PROJECT_ID`, uses explicit Wagmi read transports through the app proxy, and offers connect, switch, and disconnect on the three testnets. The owner-query prefix clears cached data when account changes or disconnects. Social, email, analytics, buying, swaps and AppKit payment features are disabled.
- Chromium passed the unconfigured guest editor smoke, including draft creation, reload, and two-tab recovery. TypeScript, lint, 64 Vitest tests and 77 local Foundry tests passed. Twelve opt-in fork tests skipped. Webpack built with an upstream Ox dynamic-import warning. Turbopack hit the local CSS worker port restriction.
- A placeholder project ID let the configured build load the wallet button. The injected-provider fixture did not reach wallet selection through AppKit with that test configuration. Real connect, network switching, rejection and disconnect still need an origin-approved Reown project ID and a browser wallet. No transactions were signed or broadcast. Keep I1.3 unchecked until verified and reviewed.

### 2026-11-30 — I1.3 configured browser verification

- The owner configured the public Reown ID locally. The configured Webpack build passed. Chromium opened the actual Reown modal, selected an injected EIP-6963 fixture, connected, switched among Lasna, Unichain Sepolia and Base Sepolia, preserved the previous chain after rejection, and disconnected with the draft still saved. The temporary browser harness is `/tmp/when-i13-wallet-browser.mjs`.
- No real wallet account or signed transaction was used. Keep the real wallet switching and app activation acceptance check for I1.8. I1.3 is ready for step review. On approval, check off I1.3 and begin I1.4.

### 2026-11-30 — I1.4 deployment plan and transaction review

- I1.3 approved. I1.4 on `feature/wallet-deployment` compiles a deployment intent and adds read-only review to a valid draft's preview. It checks the pinned factory, verified route, origin contract, destination proxy, ERC-20 decimals and balances, and approved vault/token if needed. Quotes expire after 60 seconds and wallet account or chain changes discard them.
- Shows 0.06 lREACT and 0.0001 destination ETH as initial testnet budgets based on C1, distinct from estimated deployment gas and aggregated token prefund/allowance per token. Displayed estimates cover the initial deployments. Subsequent operations require fresh quotes. The destination estimate uses a simulated child solely for estimating; the confirmed executor will be the exact allowance spender. Local-only workflows omit destination operations.
- Configured Chromium with an injected wallet verified a local-only scheduled preview, visible funding and a missing-factory blocker before signing. Screenshot at `/tmp/when-i14-preflight.png` and harness at `/tmp/when-i14-browser.mjs`. Unit tests cover alert, local-only, prefund, allowance, vault and failing preflights. Typecheck, lint, 70 Vitest tests, 77 local Foundry tests, Webpack production build and `git diff --check` passed. Twelve opt-in fork tests skipped. Turbopack hit the local CSS worker port restriction.
- Current release factory and vault settings remain empty. There were no wallet signatures, broadcasts or commits. I1.4 awaits review. After approval tick it and begin I1.5 pending-child creation and recovery. Preserve the unrelated local edit in `context/ai-interaction.md`.

### 2026-11-30 — I1.5 pending child and recovery

- I1.4 approved. On `feature/wallet-deployment`, the preview can prepare an exact Lasna factory create after refreshing preflight and checking the wallet account, connector and chain. The versioned recovery record retains draft, owner, release, config, funding, policies by hash, grouped assets and nonce. An IndexedDB transaction claims the draft/owner before the prompt; uncertain or submitted attempts cannot open a second prompt.
- A receipt is accepted only for the matching sender, nonce, factory, value and calldata. The factory event, child owner, config and policy hashes, pending state, zero executor and bounded owner registry read are checked at the receipt block. A verified exact self-send cancellation, matching revert or explicit wallet rejection may be retried. A missing, unmatched or unconfirmed hash leaves the attempt recoverable without sending again.
- Tests passed for receipt verification, replacement matching, revert and cancellation. Chromium with a seeded uncertain record preserved recovery after editing the draft into an invalid configuration and reopening it in a second tab, with no signing request. Screenshot `/tmp/when-i15-recovery.png`, harness `/tmp/when-i15-browser.mjs`.
- Typecheck, lint, 74 Vitest tests, 77 local Foundry tests, Webpack build and `git diff --check` passed. Twelve opt-in fork tests skipped. Default Turbopack remains blocked by the CSS worker port restriction. No release address was configured, and no live creation, signature, or broadcast took place. Current-bytecode live deployment and browser confirmation remain for separately approved verification in I1.8. After review, tick I1.5 and begin I1.6.

### 2026-11-30 — I1.6 funding and activation

- I1.5 approved. On `feature/wallet-deployment`, the saved pending child now leads into a per-transaction review for native funding, pinned executor deployment, exact token prefunding/allowance and Lasna activation. It rechecks the factory receipt and current pending state, recorded config, executor bindings, fee balances and debts, token readbacks and wallet network before signing. Native balance and service reserves remain separate inputs. Local-only activation uses a zero executor.
- Operations persist with chain, nonce, target, calldata and exact value before signing. An unresolved operation blocks additional prompts. Confirms receipt and input identity, executor constructor bindings, exact token readbacks and the activation event plus Active/executor readbacks at the receipt block. The verified Subscribe receipt indication is distinct from independent current filter status.
- Tests cover debt top-up, local-only flow, pinned executor prerequisite, binding rejection, prefund, exact allowance and activation receipt evidence. Chromium with an injected wallet and seeded journal verified recovery across an invalid draft edit and a second tab. Screenshot `/tmp/when-i16-activation-recovery.png`. Typecheck, lint, 78 Vitest tests, 77 local Foundry tests, Webpack build and `git diff --check` passed. Twelve opt-in forks skipped. Turbopack hit the CSS worker port restriction.
- Current release settings are empty. No release deployment, live signatures, broadcasts or commits. Current-release live end-to-end activation still needs separate authorization under I1.8. After review, tick I1.6 and start I1.7 registry discovery and public detail. Preserve the unrelated local edit to `context/ai-interaction.md`.

### 2026-11-30 — I1.7 My Flows and public workflow details

- I1.6 approved. My Flows now lists the connected owner's Lasna registry in pages of six, with lifecycle, callback request counts and funding/debt states. Individual failed reads remain visible. Public details verifies membership, checks the config hash, renders supported V1 config with the shared renderer and clones it into a new local draft.
- Links from My Flows include the on-chain index so even older entries can be verified with a bounded lookup. A URL without an index checks a single 120-block creation-log window and up to twelve recent owner entries. Older bare links may need the indexed URL. Public details works without a wallet.
- Chromium with a local fixture release and intercepted RPC verified wallet-gated owner discovery, public details while disconnected, two distinct resulting drafts and rejection of a non-Lasna URL. Fixture files remained in `/tmp`. The repository release settings are still empty. No transactions were signed or sent.
- Typecheck, lint, 84 Vitest tests, 77 local Foundry tests, Webpack production build and `git diff --check` passed. Twelve fork tests skipped. Turbopack continues to hit the CSS worker port restriction. After step review, tick I1.7 and start I1.8 owner controls and current-release live verification, subject to live authorization.

### 2026-11-30 — I1.8 owner controls and live preflight

- I1.7 approved. Owner-only controls on public details and pending recovery cover pause/resume, Lasna and executor reserve top-ups, direct native recovery, executor disable, token recovery and exact scoped allowance revocation. Fresh membership, ownership, status and executor bindings gate operation planning. Changing the wallet or quote blocks signing. A per-child journal prevents a second unresolved owner write and coordinates with the activation journal. Verify receipts before refreshing public chain state. Disable and revoke are separate operations and read back the resulting state. Service reserves remain held for network fees.
- Chromium with an isolated fixture build verified that the owner sees controls, a disconnected viewer does not, and a 1 wei Lasna withdrawal review shows the exact amount and blocks signing while the wallet is on Base. Fixture screenshot `/tmp/when-i18-owner-review.png`. Typecheck, lint, 89 Vitest tests, 77 local Foundry tests, Webpack production build and `git diff --check` passed. Twelve opt-in fork tests skipped. Default Turbopack continues to hit the CSS worker port restriction.
- Read-only live preflight using public wallet `0x4263F62504C5d70248f98dC2F6007839A2F6aaB3` found 0.21486416 lREACT at 100 gwei and 0.076631526999983992 Base Sepolia ETH at 6,000,000 wei gas price. Pinned factory creation estimated 4,774,556 gas, about 0.47746 lREACT. Current Lasna pending nonce is 18 and its predicted factory address is `0x0a017abe4CCA584A2474B73916DF5EEB67A67cf0`; recheck both before signing. The official Base faucet simulation of `request(address)` for the owner at 0.0075 ETH estimated 25,926 gas. The documented rate would credit 0.75 lREACT. [Official faucet](https://dev.reactive.network/reactive-mainnet#get-testnet-react)
- Proposed live scope for owner authorization is one Base faucet request, deploy the pinned Lasna factory, verify bytecode and record its release address, then create and activate an alert-only workflow through the app with 0.06 lREACT and 0.0001 Base ETH for fees. Verify receipt recovery, registry/public detail from a fresh session, real wallet switching and pause/resume/pause plus executor disable for cleanup. Use an origin that will stay quiet during verification. Caps proposed at 0.85 lREACT and 0.009 Base Sepolia ETH inclusive of values and transaction fees. Re-estimate and stop if caps would be exceeded. No token spend or approval. I2 owns event delivery and run history.
- No live writes, signatures, commits or release setting changes. Resume after explicit approval. First verify and sign the scoped faucet request, then check actual credit before preparing factory deployment. Keep I1.8 unchecked until live verification and review.

### 2026-11-30 — I1.8 live run authorized

- Owner approved the previously documented faucet, factory, alert workflow and cleanup sequence within 0.85 lREACT and 0.009 Base Sepolia ETH. Refreshed read-only preflight found 0.21486416 lREACT, 0.176631526999983992 Base ETH, Lasna gas 100 gwei and factory estimate 4,774,556 gas, nonce 18.
- The encrypted when-testnet signer prompted for its password. The prompt was cancelled without entering credentials or submitting a transaction. Resume with the owner locally unlocking the signer and sending the approved faucet request, then verify its receipt and Lasna credit before factory deployment.

### 2026-11-30 — I1.8 faucet confirmed

- Owner submitted Base faucet transaction `0x92696d951be636f55d0286f083f68b45637d81ca2325589c8b684eeaaea00411`. Receipt succeeded for the expected faucet and owner. Lasna balance rose by exactly 0.75 lREACT to 0.96486416 lREACT. Base balance is 0.169131000846251008 ETH.
- Refreshed Lasna factory creation estimate is 4,774,556 gas at 100 gwei. Nonce 18 predicts factory `0x0a017abe4CCA584A2474B73916DF5EEB67A67cf0`, which has empty code. Owner must unlock the encrypted signer locally for factory deployment. Verify the receipt, nonce, deployed bytecode and costs before configuring the release.

### 2026-11-30 — I1.8 factory deployed

- Owner deployed the pinned factory at `0x0a017abe4CCA584A2474B73916DF5EEB67A67cf0` in Lasna transaction `0x47c91c8a2a01f4b42bf566f4e98e9d846df0af6cf5efdca69b84c940139cbb63`. Receipt succeeded and runtime hash `0xa7cb7bf51cc29741a9f3c9b9b076cbe7e0a74061f1a098f50cd2460c068d6522` matches the pinned artifact. Lasna balance is 0.49128386 lREACT, so factory cost was 0.4735803 lREACT. Configured the verified factory address in the release.
- The app's public RPC proxy requires server-only RPC URLs. Next verify local configuration and perform the approved alert-only creation through the user's browser wallet, staying below the remaining 0.3764197 lREACT cap. Record the child, executor and all receipts, then verify discovery and cleanup.

### 2026-11-30 — I1.8 cleanup verification issue

- Final Lasna pause transaction `0xb8ec48b56aeef07afe2fd45d8b775b01c8443d0dec74b7d13a4a7025a2279a30` was confirmed in the app. Public contract read returns status 2 (Paused).
- Base executor disable transaction `0xea831eff43dc86e7bf5b7e4eedd85ccff61bbe428a397ded8d3ee345a5c831a4` succeeded and includes the executor's PermissionChanged(false) event. Independent `enabled()` read returns false. The app rejects receipt reconciliation because the wallet submitted an EIP-7702 type-4 relayed transaction with an outer sender/target different from the owner/executor. The owner-operation recovery record remains unresolved. Do not resubmit the disable.
- Fix receipt verification for this wallet submission with authenticated transaction evidence and focused regression tests before clearing the recovery journal. Preserve the strict identity checks for normal transactions. I1.8 remains incomplete pending the fix, audit and remaining verification.

### 2026-11-30 — I1.8 relayed disable recovered

- The owner receipt verifier now accepts a successful EIP-7702 disable only for the transaction hash saved at wallet submission. It requires the bound executor’s owner-only `PermissionChanged(false)` event and verifies the owner, workflow binding, and disabled state at the receipt block. Direct transactions retain their owner, nonce, target, calldata, and value checks.
- Rebuilt and restarted the local preview on port 3128. Reconciled the existing Base Sepolia disable receipt in the browser. The owner journal displays **Disable executor permission · confirmed**, and the workflow displays **Paused** with destination permission disabled. The recovery used chain reads only. [Disable receipt](https://sepolia.basescan.org/tx/0xea831eff43dc86e7bf5b7e4eedd85ccff61bbe428a397ded8d3ee345a5c831a4)
- Live app evidence covers [creation](https://lasna.reactscan.net/tx/0x96d86401be5a3aeb5a3fda9ed86a97c0fa178af9376cda08265ec0f9257f8485), [executor deployment](https://sepolia.basescan.org/tx/0x290cbddadea2ec04704ee91ec794c55017c7728f7fa2fe1979c8dbf873a3385c), [activation](https://lasna.reactscan.net/tx/0x6535445900fdb360675f193fe37187d8400a795ed2b9f26349a7f0fadb3af6bb), registry and detail reads, [pause](https://lasna.reactscan.net/tx/0xcc49b4adbbd81d826a331bd937475fa38fa066dda17e52596bc6ed5fda1da4b2), [resume](https://lasna.reactscan.net/tx/0xd59b6edd920183f027ee2fcd3777d4602efd11a567e9a08c1eaee121ec5fe3f0), and [final pause](https://lasna.reactscan.net/tx/0xb8ec48b56aeef07afe2fd45d8b775b01c8443d0dec74b7d13a4a7025a2279a30).
- All 90 Vitest tests, typecheck, lint, Webpack build and diff checks passed. I1.8 is ready for owner review. I2 covers the app-originated callback run and run history.

### 2026-11-30 — I1.8 audit repairs

- Creation, activation and owner operations now release the submission claim when the final wallet check throws or the quote expires before sending. Uncertain sends keep the receipt recovery lock.
- Pending recovery offers a reviewed re-enable for the verified pending executor. Direct receipts verify the permission state, and saved EIP-7702 hashes require the matching executor event and historical binding and permission reads. Activation still repeats funding and permission checks.
- Creation confirmation records the verified registry index. Older journals recover it from the creation receipt and its historical registry reads. Pending owner actions use the indexed lookup and retain the saved executor.
- Typecheck, lint, Webpack build and diff checks passed. Vitest passed 92 tests and Foundry passed 77 with 12 fork tests skipped. The new recovery paths have local regression coverage and have not been exercised in a live wallet. I1.8 awaits review.

### 2026-11-30 — I2 feature specification

- On `main`, drafted I2 in `context/current-feature.md` for owner review: evidence-based history and permissions on public flow details, followed by an app-originated alert callback proof. Six ordered review steps cover correlation, bounded scans, UI, permissions, local integration and separately authorized live verification.
- V1 does not emit an event for every skipped evaluation, and reverted calls cannot retain success logs. Partial scans, unknown start bounds and missing evidence must remain visible; never infer failed, skipped or completed from absence. Preserve I1 recovery and owner controls.
- No implementation, new dependencies, commits or live writes. The pre-existing local edit in `context/ai-interaction.md` remains untouched. After owner approval, begin `$implement` at I2.1; obtain distinct approval for a concrete live plan and cleanup before broadcasting.

### 2026-11-30 — I2.1 evidence model and correlation

- On `feature/runtime-history-permissions`, added `src/features/flows/run-evidence.ts` and `run-evidence.test.ts`. The pure correlator uses the generated V1 events and shared execution ID helper. It verifies chain, emitter and run identity, keeps reaction and destination coverage independent, and discards removed or conflicting identities. A bound executor alert is independently observable; only a matching `ExecutionCompleted` establishes completion in this step.
- `pnpm typecheck`, `pnpm lint`, `FOUNDRY_SOLC=/tmp/when-solc/solc-0.8.29 pnpm test`, `pnpm build --webpack` and diff checks passed. There were 100 Vitest passes (eight new), 77 local Foundry passes and 12 opt-in fork skips. `pnpm build` failed both times at the sandbox-denied Turbopack CSS worker port. Webpack reported the existing Ox dependency warning.
- I2.1 awaits approval and remains unchecked. After approval, tick it and start I2.2 with verified binding reads, bounded RPC ranges and reorg reconciliation. RPC, UI, receipt attribution and live verification remain pending. No commits or live writes took place.

### 2026-11-30 — I2.2 bounded history reads

- Owner approved I2.1 with “Continue.” I2.2 adds `history-reads.ts` and `history-reads.test.ts`, shares executor binding reads with owner actions in `executor-binding.ts`, and uses verified factory creation evidence from `discovery.ts`. Public scans make fixed-address, event-filtered calls through the existing chain RPC proxy. The proxy policy and ABI are unchanged.
- Each chain has its own snapshot, successful ranges, cursor and errors. Refresh serializes against in-flight pagination, invalidates superseded results and replaces earlier coverage with new snapshots. Users can load earlier windows again. A destination without a verified deployment receipt stays partial. The current public flow record does not carry the destination deployment transaction hash, so the optional receipt path is covered by tests and has no public lookup yet.
- `pnpm typecheck`, `pnpm lint`, `FOUNDRY_SOLC=/tmp/when-solc/solc-0.8.29 pnpm test`, `pnpm build --webpack` and diff checks passed. There were 108 Vitest passes, 77 local Foundry passes and 12 opt-in fork skips. The default build and escalated retry both hit the Turbopack CSS worker port restriction. Webpack passed with the existing Ox warning. Logs are under `/tmp/when-i22-*.log` on this host.
- I2.2 awaits approval and remains unchecked. After approval, tick it and start I2.3 with a disconnected public history view and accessible run detail drawer. Live RPC checks, origin receipt attribution and browser verification remain pending. No commits or live writes took place.

### 2026-11-30 — I2.3 public run history and drawer

- Owner approved I2.2. `PublicFlow.tsx` mounts `RunHistory.tsx` while keeping the deployed renderer, clone and owner controls. The history shows independent coverage, retry, older windows and refresh. `RunDetails.tsx` shows separate origin, Lasna request, completion and alert evidence. `history-reads.ts` now verifies the exact origin log in a successful chain-local receipt before an explorer link is shown.
- Disconnected Chromium with a pinned-release RPC fixture covered loading, covered empty, partial, retry, pagination, refresh, local-only and unsupported states. Request-only and alert-only stayed unobserved. Verified Lasna and Base links, Enter to open, Tab inside the dialog, Escape and focus restoration, immediate reopen, and clone. The drawer fit at 390 px. Screenshots `/tmp/when-i23-desktop.png` and `/tmp/when-i23-narrow.png`, harness `/tmp/when-i23-browser.mjs`, fixture `/tmp/when-i23-fixture.cjs`. The harness stopped the local preview.
- Typecheck, lint, 110 Vitest tests, 77 local Foundry tests, Webpack production build and diff checks passed. Twelve opt-in fork tests skipped. Turbopack still failed at its CSS worker port. The styled fixture used the existing Tailwind loader to compile the test stylesheet. No live RPC checks, transactions or commits took place.
- I2.3 remains unchecked for review. After approval, tick it and start I2.4 with verified permission and fee readbacks. Keep the live authorization separate.

### 2026-11-30 — I2.4 public permissions and fee readbacks

- I2.3 approved. I2.4 adds a wallet-independent Permissions section for verified V1 executor permission, allowance or prefunding, configured token/recipient/caps, remaining budget, native fee balances, service reserves and debt. Destination identity must match the flow before exposing readbacks. Token amounts use raw base units if decimals cannot be verified. The existing confirmed-operation callback refreshes public values. Resume checks fresh verified executor binding, destination permission and fee readiness.
- V1 has no public one-shot consumed getter. The view reports consumption only with a correlated destination completion. Lasna subscription status remains independently unverified. The view explains the distinct effects of pause, destination disable and allowance removal.
- Typecheck, lint, 114 Vitest tests, 77 Foundry tests, Webpack build and diff checks passed. Twelve opt-in fork tests skipped. The default Turbopack build hit the CSS worker port restriction. Disconnected Chromium verified the permission states at 1280 and 390 px using release ABI fixtures. Evidence is in `/tmp/when-i24-desktop.png`, `/tmp/when-i24-narrow.png` and `/tmp/when-i24-browser.mjs`.
- I2.4 awaits approval. After approval, mark it done and start I2.5 local integration. Connected owner-operation browser readbacks are part of that step. I2.6 live transactions require separate written authorization.

### 2026-11-30 — I2.5 local integration and browser review

- I2.4 approved. Strengthened the existing Foundry factory, activation and callback integration test to independently assert destination alert and completion identity against the Lasna request. Creation and activation receipt reconciliation were exercised by the I1 Vitest fixtures.
- Using pinned factory bytecode and the generated ABIs, Chromium verified registry discovery with an injected fixture wallet, blocked signing on the wrong network, retried an unavailable receipt, and refreshed pause, revoke and disable only after verified receipts. The local wallet and RPC fixtures were isolated from live networks. Rapid scripted actions during wallet or status refresh needed a settling interval before the next action. The disconnected desktop and 390 px history checks passed with reload, cloned-draft reload, pagination, partial/empty coverage and drawer focus.
- Typecheck, lint, 114 Vitest tests, 77 Foundry tests, formatter and diff checks passed. Twelve opt-in forks skipped. Default Turbopack was blocked by the local CSS worker port restriction and Webpack built successfully. Browser evidence is in `/tmp/when-i25-owner-confirmed.png`, `/tmp/when-i25-wrong-network.png`, `/tmp/when-i25-history-narrow.png` and the local scripts `/tmp/when-i25-browser.mjs` and `/tmp/when-i25-history.mjs`.
- I2.5 awaits step review. Once approved, prepare the I2.6 live plan and verify routes, addresses, balances and costs with read-only checks. The app-originated create/activate/trigger flow and live callback/proxy readbacks remain unrun. Obtain explicit approval of the exact live operations and spending caps before any write.

### 2026-11-30 — I2.6 read-only preflight and authorization request

- I2.5 approved. The configured providers verified both chain IDs, the pinned release factory, system and Base proxy code, and the documented Base SmokeToken receipt and executable bytecode. The local production app RPC proxy returned the historical C1 Lasna request and Base completion inside its respective 120/200-block range limits, plus the Base origin receipt and exact token log index. This checks current read access against historical evidence.
- Lasna balance 0.16910336 lREACT is below estimated creation alone (0.244725 lREACT). A 0.003 ETH Base faucet call simulated successfully and should credit 0.3 lREACT. Base wallet balance 0.16900933767100576 ETH. Exact proposal in `current-feature.md` is Base Sepolia `84532` → Lasna `5318007` → Base Sepolia `84532`, one-shot alert plus terminal Pause, 0.36 lREACT and 0.004 Base Sepolia ETH hard caps including fees and funding, with conditional cleanup. Read-only evidence is in `/tmp/when-i26-preflight.log`.
- No transaction was submitted. I2.6 remains unchecked. Once explicitly authorized, recheck quotes and verify the faucet credit before creating the app draft's on-chain workflow. Leave I2.6 open until the actual new callback and cleanup are independently verified.

### 2026-11-30 — I2.6 live sequence authorized

- The owner explicitly approved the recorded I2.6 sequence, including the 0.003 Base Sepolia ETH faucet request and cleanup, within 0.004 Base Sepolia ETH and 0.36 lREACT total. Refreshed unsigned preflight still shows Base nonce 25, 6,000,000 wei gas price and 25,926 gas for the faucet. Lasna remains at 0.16910336 lREACT.
- The encrypted `when-testnet` signer requires local owner unlock. No transaction submitted. Next verify the authorized faucet receipt and actual credited balance before the app's creation transaction. Never retry while the existing nonce or receipt is unresolved.

### 2026-11-30 — I2.6 faucet confirmed

- Verified the authorized Base Sepolia faucet transaction `0xdaa51cc1a21fdb752f0271e11c831937a536ccb5ae6432b48b3a1301d77cdbf1` at block 65571020. Receipt, sender, faucet, value, nonce and calldata matched. Total wallet spend was 0.003000307143745963 ETH, leaving 0.000999692856254037 ETH under the Base cap. Lasna credited exactly 0.3 lREACT, bringing the wallet to 0.46910336 lREACT. Lasna pending nonce is 24.
- The prior port 3128 preview served old HTML after the build was replaced. Two referenced JavaScript chunks returned HTTP 500, leaving the wallet loading. Restarted the verified project preview on the same port and checked the new page's JavaScript responses. The owner can reload the same browser origin and resume the draft. Creation remains unsigned.

### 2026-11-30 — I2.6 app creation confirmed

- The owner signed through the app. Lasna creation `0x199158cd94b509c1ddf590a91b884b838ffa9ea32fc705881fe4724d9e2bb40c` succeeded at block 9611564. The app and independent RPC verified the pinned factory, owner, exact approved config hash, Pending child `0xE52e2c061D3CFad7214D23AfDc5a961c550e8F0A`, zero executor and registry index 1.
- Correction to the proposed funding mechanics and previous chat guidance. The app bundled the approved 0.06 lREACT budget into the factory creation value as direct child funding. Total Lasna spend was 0.3026822 lREACT, including that value. Lasna wallet now has 0.16642116 lREACT and 0.0573178 lREACT remains under the cap. Do not add a separate 0.06 lREACT deposit. The next app quote checks direct balance, reserves and debt before choosing the next operation.

### 2026-11-30 — I2.6 executor and activation confirmed

- Base Sepolia deployment `0x35107ac544161428c1cfbffc8051ea45d1034221c73257dd4940aba4578e2e21` succeeded at block 65585521. When verified the dedicated executor `0xa3f80c823e2509817e6e48976c3dcc4451bb9cf6` and prepared activation. Independent RPC showed it enabled with 0.0001 ETH. Cumulative Base spending is 0.003107331624829367 ETH including faucet, executor funding and receipt fees.
- Lasna activation `0x4640874356f05bacfde4836421618876a3b61e9565e5a1efefea12bc977a1f35` succeeded at block 9612847. App verified Subscribe in the receipt. Independent status is Active, bound to the expected executor, with zero callback requests. Native `rnk_getFilters` lists the child Active. Wallet has 0.16050566 lREACT remaining, for observed spend of 0.3085977 lREACT. Base pending nonce 27 and gas price 6,000,000 wei. The authorized one-unit self-transfer is next.

### 2026-11-30 — I2.6 live callback and cleanup

- Base origin `0xcc7854a6749e5496bfa33a007cc781bf4921f25712d8791df50ebf68a43dfd01` at block 65586563, log 0 (11:46:21 UTC), matched Lasna request `0x5827ecddf76b38ae2b5b38784b220a0aabc29575a81a34164de88fbc44c486c1` at block 9612946, log 4 (11:46:21 UTC). Base completion `0x38ec8d114abd37d796b9c9085ab074bd0f149aacfd210cfa52b84c7701f53b82` at block 65586570, log 48 (11:46:22 UTC), recorded alert 42 at log 47. Execution ID `0xca7c1bb71d9966abd37fedac580ef3495427fdefc3c868fc5922f662f04d0e41` matched all legs and executor processed readback. The owner rediscovered the Ended workflow at registry index 1. After paging, When showed completion, verified origin link, alert and one-shot consumed.
- Base cleanup transaction `0x02f255e5b6acebbe5cdd0b29b3fa72ce14de9e1d7785989a7a4828bd142e07a2` succeeded at block 65604309. The exact executor emitted PermissionChanged(false). Historical enabled read was true before the receipt and current enabled is false. Lasna is Ended and no active native filter entry for the child was found. Total wallet spend was 0.003107652132839146 Base ETH and 0.3085977 lREACT, within both caps.
- The wallet submitted the disable through an EIP-1559 type-2 relayer (outer sender and target differ). When rejected it during owner receipt reconciliation and kept the saved record. The existing narrowly scoped relayed receipt path handles type-4 transactions (I1.8). Do not retry cleanup. Independently verified on-chain cleanup is complete. Fresh disconnected-session rediscovery and reconciliation of this saved type-2 receipt remain open. Review the authenticated evidence requirements before changing receipt acceptance rules.

### 2026-11-30 — I2.6 saved cleanup receipt reconciled

- Added EIP-1559 to the existing saved-hash relay verification for disable only. It still requires the matching successful receipt on the reviewed chain, exact reviewed zero-value disable, the bound executor's owner-only event, and historical owner, workflow and disabled readbacks.
- Restarted the fixed preview on port 3128 and reconciled the existing cleanup receipt through When. The owner journal displays confirmed and Permissions displays Base Sepolia disabled. No transaction was sent. Lint, 115 Vitest tests, 77 Foundry tests, Webpack production build and diff checks passed. Twelve opt-in forks skipped. Fresh disconnected-session history verification and review remain open.

### 2026-11-30 — I2.6 disconnected live history verified

- Opened the indexed flow on a separate localhost browser origin, disconnected the wallet and reloaded. The public page showed Connect wallet, no Owner controls, Ended lifecycle and Base Sepolia Disabled. The live RPC history UI found the Lasna request and Base Sepolia completion after 127 older-window loads. Coverage at the match was Lasna 9611564–9617627 and Base Sepolia 65586450–65612049. The drawer showed the exact execution ID, all three explorer links, one completed action and alert 42 with message I2 live alert. Permissions then showed the one-shot as consumed. No transaction was sent.
- I2.6 acceptance evidence is ready for owner review. The observed pagination burden is real and should be considered during audit. Keep the step unchecked until approved.

### 2026-11-30 — I2 audit repairs verified

- I2.6 approved. Added a run-level destination lookup that checks the Lasna block hash, brackets the corresponding destination time, and queries at most four log windows using the matched execution ID. Targeted evidence does not move the regular cursor or mark gaps covered. A far historical Base midpoint returned 502 in the live check, so timestamp bracketing now starts near the head.
- Invalid matching V1 event payloads leave scan ranges retryable. My Flows verifies chain and executor bindings before presenting destination fee or permission reads. Revocation copy names spending through the owner's allowance.
- Disconnected browser found the known Lasna request after 43 older-window loads, then found the Base completion and alert in one targeted lookup. The completion at Base block 65586570 was outside the displayed contiguous Base range 65606316–65615115, which stayed unchanged. The one-shot then showed Consumed. No transaction was sent.
- Webpack production build passed. Vitest 118 and Foundry 77 passed, with 12 opt-in forks skipped. Lint, TypeScript and diff checks passed. Audit repairs remain open for review.

### 2026-11-30 — I2 completion review

- Owner approved completion, merge and push. Re-ran lint, 118 Vitest tests, 77 Foundry tests, Webpack production build and diff checks. Twelve opt-in fork tests were skipped. The existing live run and disconnected targeted lookup evidence above cover the behavioral gate. Next planned work is T1. No new on-chain action was taken during completion.
# T1a specification handoff

- The owner confirmed the default Next.js 16.4.6 Turbopack production build passed on their Mac on December 1, including TypeScript and page generation. Final lint and tests passed with 122 Vitest and 77 Foundry tests. Thirteen opt-in fork tests skipped in the default suite, and the pinned USDC executor fork test passed separately. All three guest template journeys were exercised, including at 390 × 740 with loader-generated Tailwind CSS in disposable Webpack output. The owner authorized merge and push. T1b is next. Try T1a at `/app` by previewing a template and selecting **Use Template**.
- Checked listening TCP ports and running processes after the owner requested a conflict check. No Next.js development server was running. Retried `pnpm build` with escalation and Turbopack again failed with `Operation not permitted` while binding its CSS worker port. This is a permission failure, not an address-in-use error. No unrelated process was stopped. A normal build remains required before completion.
- Owner authorized `$complete`, merge and push. Final `pnpm test` passed 122 Vitest and 77 Foundry tests, with 13 fork tests skipped, and `pnpm lint` passed. The normal `pnpm build` failed because the Turbopack CSS worker could not bind a local port, including on an escalated retry. Completion is paused before commit/merge until a normal production build passes. Preserve the unrelated `context/ai-interaction.md` change when committing T1a.
- Addressed the second audit findings. The savings preview shows copyable token and vault addresses and the README documents owner withdrawals. The pinned USDC fork test passed through the official callback proxy and allowance-funded executor at block 65775544, including allowance cleanup, credit accounting and withdrawal. The 390 × 740 browser check covered preview, dismissal, clone, edit, incomplete-input validation and reload for all three templates. The styled check used disposable Webpack output and Tailwind loader CSS. Review the repair diff before feature closure.
- Owner requested a later review of all T1a work with a more capable model to check implementation, deployment configuration, tests and verification evidence. Keep this review open before feature closure.
- Fixed the audit finding by resetting the preview body's scroll position after opening the dialog. At 390 × 740, browser checks confirmed both reopening a scrolled savings preview and switching to payment show the requirements at the top. The test used loader-generated CSS inlined into disposable Webpack output. `pnpm test` passed 122 Vitest and 77 Foundry tests, with 13 fork tests skipped. Webpack build passed with a dependency warning. Await review of this correction.
- Finalized the opt-in USDC fork test at pinned block 65775544. It passed with `WHEN_BASE_SEPOLIA_FORK_URL=https://sepolia.base.org forge test --root contracts --match-contract SavingsUsdcForkTest -vv` and reports skipped when the variable is absent. `pnpm test`, `pnpm typecheck`, `pnpm lint`, and Webpack build passed. The full suite ran before the final skip/pin adjustment; the final fork test and its default skip were rerun separately. Webpack retained its dependency warning. Await review of the eligible-token and fixture changes.
- Circle lists Base Sepolia testnet USDC at `0x036CbD53842c5426634e7929541eC2318f3dCF7e`; on-chain `decimals()` returned 6. At fork block 65775544, `SavingsUsdcForkTest` funded only a local fork account by storage override and verified approve, allowance, exact deposit into the deployed vault, credited balance and full withdrawal. No token transaction was broadcast. Added the address to the Base vault eligibility list and the savings fixture. The token is an upgradeable proxy, so this evidence applies to the implementation observed at that block. [Circle testnet addresses](https://developers.circle.com/stablecoins/usdc-contract-addresses)
- Owner deployed SavingsVault on Base Sepolia at `0xBc93D7302967fF55CE66fBEB4F01dC7e6Fd90A8a`. Transaction `0x2358ffea8420d4ece0bffd4add43ec7d7b8eec6b5895f12d326dcf7d3f26e92d` succeeded, sender matched the approved owner, and runtime hash `0xd69b8718d605306d96f6594adb33f849b64062f1b57b23ff314d71741508512a` matched the pinned artifact. The release registry records the vault with no eligible tokens. The prior SmokeToken lacks allowance, approve and transferFrom, so it cannot support vault deposits. Verify a suitable standard test token before adding it. [Deployment receipt](https://sepolia.basescan.org/tx/0x2358ffea8420d4ece0bffd4add43ec7d7b8eec6b5895f12d326dcf7d3f26e92d)
- Owner approved sending the compiled bytecode to the public Base Sepolia RPC and proceeding with deployment. Unsigned creation estimate succeeded at 463,237 gas. Read-only preflight returned chain ID 84532, owner `0x4263F62504C5d70248f98dC2F6007839A2F6aaB3`, 0.165901685538166614 Base Sepolia ETH, gas price 6,000,000 wei and pending nonce 28. No transaction sent. The encrypted `when-testnet` signer requires owner-local unlocking. Verify its address before signing and refresh the estimate and nonce. After deployment verify receipt and pinned runtime hash, then establish a reviewed eligible token before configuring the release.
- Owner instructed proceeding with the Base Sepolia SavingsVault deployment. Read-only RPC confirmed chain ID 84532 and `cast wallet list` shows the encrypted `when-testnet` signer. No transaction was sent. Automatic approval review rejected the unsigned gas estimate because it would transmit compiled creation bytecode to the public Base RPC, describing it as private-derived data. Do not retry through an indirect route. The signer also requires owner-local unlocking. Confirm the RPC disclosure and perform an approved preflight before any deployment; verify receipt, bytecode, token eligibility and record the actual address before configuring the release.
- Owner continued after the scroll-reset review. The release manifest still has an empty vault registry, and deployment records contain no SavingsVault address. The earlier C1 notes explicitly record that no testnet vault address was assigned. An eligible savings deployment fixture therefore remains blocked on a verified release vault and token. A live deployment requires explicit network and operation authorization. Gallery selection evidence is complete and marked reviewed.
- Verified the desktop gallery and 390 × 740 savings and payment previews with the installed Tailwind loader's CSS temporarily inlined into disposable Webpack output. The savings preview body scrolled while its header and action remained visible. Switching templates initially retained the prior body scroll position. Gallery selection now remounts the body, and a browser recheck confirmed the payment preview starts at its requirements. `pnpm test` passed 122 Vitest and 77 Foundry tests, with 12 fork tests skipped. Webpack build passed with a dependency warning. This styled fixture does not establish a normal production build.
- Verified gallery save retry in the in-app browser on an isolated local port using a temporary injected first-call failure in `createDraft`. The first attempt showed the retry message, the second created the selected Cross-chain Payment draft, and it reopened after reload. The injection was removed from source immediately after the check, and a clean `pnpm exec next build --webpack` passed with a dependency warning. This was a browser fault-injection check, not an automated component test.
- The in-app browser reports `net::ERR_BLOCKED_BY_CLIENT` when opening the stylesheet URL directly and reports no loaded stylesheet on the gallery. This independently explains why compiled CSS was not visible there. The repository has no installed DOM component test environment, so gallery save-failure retry has not been exercised. Do not treat the unrelated prior editor-save retry evidence as gallery coverage.
- Generated CSS using the installed Tailwind Turbopack loader into the disposable Webpack build output, then restarted the server and tried a fresh port. The in-app browser still displayed unstyled content, so responsive layout remains unverified. This modified only `.next` build output and does not establish a production build fix. Save-failure retry and eligible vault evidence also remain open.
- Browser editing and incomplete-input feedback verified for payment and monitor drafts. A double-click on Use Template created exactly one additional savings draft, independent of the edited original. Webpack CSS contains unprocessed Tailwind directives; `next.config.ts` configures the Tailwind loader only for Turbopack, whose local build failed worker port binding even after escalation. Styled responsive testing and save-failure retry remain unverified. Release vault configuration is empty.
- Browser created each of the three templates as a distinct draft and reloaded each successfully. Savings title edit persisted and its preview reported missing fields. `pnpm typecheck` and `pnpm lint` passed. A clean Webpack build passed with the existing dependency warning, but the in-app browser showed unstyled pages even after restarting the server. Investigate CSS delivery before responsive screenshots. Duplicate-click, save-retry, remaining edit/validation checks, and verified release vault eligibility remain open. No step marked complete without its evidence.
- Gallery now selects among all three templates and preserves focus on the opener. Browser inspection showed the three distinct sequences and dismissal left the draft list empty. `pnpm test` passed 122 Vitest and 77 Foundry tests, with 12 fork tests skipped. `pnpm exec next build --webpack` passed with a dependency warning. Clone, duplicate-click, save-retry and narrow viewport checks remain for end-to-end verification and gallery review.
- Cross-chain Payment draft and focused tests added on `feature/t1a-priority-templates`. `pnpm test` passed 122 Vitest and 77 Foundry tests, with 12 fork tests skipped. `pnpm exec next build --webpack` passed with a dependency warning. The fixture passes the verified Base Sepolia to Unichain Sepolia deployment codec and rejects mismatched payout units. Review this step before gallery work.
- Implementation started on `feature/t1a-priority-templates`. Added `automatic-savings.ts` and its focused test. `pnpm test` passed 120 Vitest and 77 Foundry tests, with 12 fork tests skipped. `pnpm exec next build --webpack` passed with a dependency warning. Default Turbopack build failed to bind its CSS worker port even on the escalated retry. Release vault configuration is empty, so an eligible deployment fixture remains unverified. Review the first step before proceeding.
- Owner approved splitting T1 into priority templates with end-to-end checks and a separate landing page. T1a is drafted in `current-feature.md` for review.
- No implementation or checks have run for T1a. Review the proposed spec, then run `$implement` after approval. Verify supported vault, token and route configuration when building fixtures.
# T1b landing page handoff

- The owner approved the shared template list fix and all T1b implementation steps are checked off. On December 1, 2026, the owner confirmed that `next build` with Next.js 16.4.6 and Turbopack compiled, passed TypeScript, generated all eight pages and finalized successfully. This clears the production build gate after the agent’s CSS worker port failure. The owner authorized completing, merging, and pushing T1b. Open `/`, then choose **Browse templates** and preview the Large Transaction Monitor to try the signed-out journey. Q1 is next on the task board.
- The approved audit fix is implemented and ready for review on `feature/t1b-landing-page`. `priority-templates.ts` supplies the ordered list to the landing page and gallery. A browser check against the Webpack output confirmed the three templates still appear in the same order, the monitor preview still shows Create Alert, and closing it leaves the draft list empty. The Webpack production build, typecheck, lint and diff check passed, along with 122 Vitest and 77 Foundry tests. Thirteen opt-in fork tests skipped. `pnpm build` again hit the Turbopack CSS worker port restriction. Review the audit fix before completion.
- The FAQ and closing action are approved. Final verification is ready for review on `feature/t1b-landing-page`. The browser showed no horizontal overflow at 1280 px or 390 px in either palette, with visible keyboard focus and keyboard-operable FAQ disclosures. The builder links opened `/app` signed out, **Browse templates** opened the gallery at its heading and preview dismissal left the draft list empty, and **My Flows** showed the wallet gate. The Webpack production build, typecheck, lint, 122 Vitest tests and 77 Foundry tests passed. Thirteen opt-in fork tests skipped. Browser checks used generated Tailwind CSS in disposable Webpack output, with light styling verified in a static preview. The default Turbopack build for T1b still needs an unrestricted run because the CSS worker could not bind a local port in the agent environment.
- The product explanation and template section are approved. The FAQ and closing action are ready for review. In the browser, Enter opened the wallet disclosure, Space closed it, and the closing **Open builder** link reached Drafts at `/app`. The browser fixture used generated Tailwind CSS in disposable Webpack output. The Webpack build, lint, diff check, 122 Vitest tests and 77 Foundry tests passed. Thirteen opt-in fork tests skipped. After review, mark this step approved and run the final responsive and navigation checks.
- The hero is approved. The product explanation and template section are ready for review. In the browser, **Browse templates** reached `/app#templates-title` with the gallery heading visible. The Large Transaction Monitor preview showed its Create Alert block and dismissal left the draft list empty. Verification used the Webpack build with locally generated Tailwind CSS in its disposable output. Webpack build, lint and diff checks passed, along with 122 Vitest and 77 Foundry tests. Thirteen opt-in fork tests skipped. After review, mark this step approved and proceed to the FAQ and final action.
- The landing shell and hero are ready for review on `feature/t1b-landing-page`. The browser displayed all three primary links and the read-only Large Transaction Monitor, and **Open builder** reached the Drafts page at `/app`. The visual check used loader-generated Tailwind CSS in disposable Webpack output. `pnpm exec next build --webpack`, lint, and diff checks passed. The test suite passed 122 Vitest and 77 Foundry tests, with 13 fork tests skipped. Local Turbopack failed to bind the CSS worker port on both attempts. After review, mark the hero step approved and proceed to the product explanation and template section.

### EDF1 reference-image refinement (2026-12-03)

The owner supplied blank-editor, populated desktop, and block-picker reference images. Refined the existing editor to match their vertical card hierarchy, spacious trigger empty state, grouped picker with category icons, numbered guidance, single-column trigger/policy fields, and flatter toolbar. Existing editor controls, typed references, branching, persistence, and deployment logic remain in place. Checked the refreshed editor and grouped picker in the connected local browser; the current draft remained intact. `pnpm typecheck`, `pnpm lint`, the focused WorkflowBlocks and OperandField tests (7 tests), and `git diff --check` passed after this refinement. Desktop and mobile screenshot files for this final refinement are still outstanding; earlier browser checks and broader validation are recorded above. The toolbar remains constrained by the existing page container, and keyboard-accessible move/remove controls remain visible rather than using icon-only controls as in the reference.

Owner requested centered insertion buttons with gray connectors. Updated insertion gaps to use equal connector segments above and below centered controls, including nested branches; visually checked the local editor. Lint and diff whitespace check passed.

Owner requested icon-only block controls matching the reference. Combined the pointer drag handle and keyboard move action into one labeled move icon, with a labeled remove icon. Visually checked the local editor and verified Enter opens the move-position controls; typecheck, lint, and diff whitespace check passed.

Owner requested editor-style cards in local flow and template previews. Added a shared read-only editor presentation with stacked field values, category icons, block IDs, outputs, branch structure and connectors, scoped to those two surfaces. Verified both previews in the local browser; the template sheet displays live template data. Typecheck, lint, shared renderer tests (7 passed), and diff whitespace check passed.

Latest verification: inspected the current editor at 1440 × 900 and 390 × 844; standalone screenshot files remain outstanding. After the subsequent visual refinements, lint, typecheck, all 161 Vitest tests, and git diff --check passed. Changes remain uncommitted; prior deployment and network limitations remain as recorded above.

Audit fixes: styled previews now check output availability against the editor's compatible types and asset rules; the toolbar is sticky on larger, sufficiently tall viewports. The active pointer drag handle remains enabled during its drag. Typecheck, lint, shared renderer tests (8 passed), and diff whitespace check passed. Pointer drag and sticky toolbar still need fresh browser verification after these fixes.

### EDF1 completion — 2026-12-03

Owner confirmed pointer dragging and sticky toolbar, waived remaining screenshot and browser evidence, and explicitly authorized commit, merge and push. Final `pnpm test`: 162 Vitest and 85 Foundry passed, 13 fork tests skipped. `pnpm exec next build --webpack` passed with a dependency warning; the default Turbopack build stalled in this sandbox, while the owner supplied a successful default build before the final drag badge styling adjustment. Remaining network verification is unchanged.

## WN1 completion

The wallet guard and its deployment review and recovery dependencies were isolated from the editor preview redesign and on-chain test work. The isolated worktree passed Vitest (241 tests), Foundry (13 optional fork tests skipped), and the Next.js 16.4.6 Turbopack production build. The owner waived the remaining live wallet check. Controlled browser acceptance was not independently reproduced on the isolated worktree.
