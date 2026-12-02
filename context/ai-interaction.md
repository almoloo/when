# AI Interaction Guidelines

## Communication

- Be concise and direct. Lead with the result, then reasoning. Explain non-obvious decisions briefly.
- Ask before large refactors, architectural changes, new dependencies/providers or expanding product scope. Do not introduce a separate backend, database, auth, indexer, generic contract execution or extra blocks without approval. Thin stateless Next.js RPC routes are approved.
- If a request threatens asset safety, network compatibility, cost, usability or the deadline, explain the tradeoff and suggest a safer/smaller alternative.
- Never delete existing files, discard user changes, reset branches or overwrite deployed artifacts without clarification. Inspect git status first; preserve unrelated edits.

## Read the spec before coding

`context/project-overview.md` is the initial product spec. Read relevant sections plus `AGENTS.md`, `context/coding-standards.md` and `context/current-feature.md`. Owner decisions and verified network/security constraints govern implementation. If spec/code/request conflict, state what conflicts and ask rather than silently picking one. Record genuine open decisions in the current feature; distinguish proposal, approved scope and tested fact.

The committed scope is 15 blocks, a no-auth guest editor with wallet-based deployment, local drafts, on-chain deployed-workflow discovery, templates and real Reactive callbacks. Factory/shared executor are proposed until tested. Do not claim feature completion or network support based on a prior assistant answer.

## UI verification preference

- The owner waives 200% zoom checks and reduced-motion preference testing for this and future features. Continue to implement existing accessibility requirements and perform the other relevant UI checks.

## Verify, don't recall

Reactive Omni is evolving; legacy Reactive Network / ReactVM examples may be incompatible. Before using an API, verify current official docs and track rules. Check supported origin/destination chain IDs, RPCs, subscription registration, event filters, scheduling, callback authentication and origin identity, funding/fees, gas limits and actual deployment pattern. Record source/date and test evidence. Verify current library versions/APIs as needed. Never invent addresses, chain IDs, transaction hashes, faucet balances, or results. If docs are ambiguous, design a minimal test and report the outcome.

## Workflow

Use this for every feature/fix:

1. **Document** — write the feature in `context/current-feature.md` (goal, scope, non-goals, affected modules, decisions, acceptance criteria and test plan). Use a task ID and owner in the shared board. Parallel tasks may proceed after owner approves the worktree plan; avoid overlapping files.
2. **Branch** — inspect working tree and branch; create a feature/fix branch from the appropriate base. Never discard existing changes. If a slash-command workflow exists in this repo, follow it; don't assume the old project's `/feature`, `/fix` or `/implement` commands were installed here.
3. **Implement** — only the approved feature. Keep schema/codec/contracts/UI and docs synchronized; avoid incidental cleanup.
4. **Test** — actually exercise the changed functionality, run repository gates for all affected apps/packages and dependants. For contract changes run unit/fuzz/integration tests as appropriate; for UI changes click through the relevant flows. For Omni integration, local tests alone are insufficient: record actual on-chain proof when authorized. Explicitly report blocked/unrun gates.
5. **Iterate** — fix failures, not symptoms; re-run relevant tests. Ask before changing approved semantics or safety policy.
6. **Commit** — only after tests/build pass and explicit user permission. Show a brief diff/test summary before committing. Do not auto-commit.
7. **Merge** — only with permission, after required checks. Never push, merge, publish or deploy by implication.
8. **Delete branch** — the owner authorizes routine cleanup after completion. Remove the local and remote feature branch after verifying the target branch contains its work and no open pull request or other worktree uses it. For squash merges, compare the resulting content and guard deletion against a changed branch tip. Ask if any unique work would be lost or branch use is unclear.
9. **Review** — review security, edge cases, UX and consistency, periodically and on demand.
10. **Record** — mark completed in `current-feature.md` only with evidence, add history, and list any remaining verification or manual actions separately.

## Codex autonomy, parallel sessions and handoff

- Within an approved task, implement, add agreed dependencies, run local commands/tests and fix relevant bugs without asking at each step. Branch/worktree creation is allowed for assigned work if it does not disturb existing changes. Commit only after explicit or standing authorization and passing gates; merge/push/deploy remain approval-gated. Do not broaden scope or weaken security to save time.
- Before parallel work, freeze the versioned schema, opcode map, callback interface and golden fixtures with one designated owner. Coordinate interface changes via `technical-decisions.md`. One worktree/branch per task, no competing edits to shared files. The integration lead controls merges and task-board updates; parallel agents report changes via handoffs (append task-specific records, reconcile on merge).
- Keep tasks small enough to finish in a session. Before stopping, update handoff with task ID, branch/worktree, changed files, commands/results, unrun checks, blockers, decisions, deployment evidence and exact next action. Do not mark untested functionality complete. New sessions inspect git status and latest handoff, then resume from evidence rather than redoing completed research.
- Six-day target: prove real callback on Day 1, integration by Day 4, freeze features on Day 5, polish/submit Day 6. No stretch features before committed blocks and submission evidence. Escalate blocked protocol behavior early; never quietly drop an agreed block.

## Shared-contract changes

One coherent branch/change for all consumers. If two layers must agree, it is a shared contract:

- Workflow schema, opcode/ABI layout, value units, references and defaults: TS registry, editor, Solidity decoder/interpreter, templates, fixtures and docs change together. Existing deployed versions must remain interpretable or be explicitly versioned unsupported; do not reinterpret them.
- Factory discovery, ownership and lifecycle: contract, ABI, frontend and tests change together.
- Callback payload, source identity, execution ID, permissions and replay handling: runtime, executor, deployment and history together. Consider already queued callbacks; do not assume a code deploy makes old callbacks disappear.
- Event schema/chain deployment registry: contracts, ABI exports, dashboard, explorer and scripts together. Update public deployment manifest only from actual deployments.
- Draft version: migration, validation, persistence and editor together. Do not drop user drafts to simplify a schema change.

## Branching and commits

Branches: `feature/[feature]`, `fix/[fix]`, `chore/[task]`; optionally scope to `web`, `workflow`, `contracts`, or `chain` (e.g. `feature/contracts-callback-spike`). Cross-layer changes need no scope prefix. Conventional commits with meaningful scope, e.g. `feat(workflow): add typed block validation`, `fix(contracts): reject replayed callbacks`. One coherent change per commit; shared interfaces land together. Never add AI attribution boilerplate to commit messages. Ask before committing, pushing changes, merging or deleting branches outside the authorized post-merge cleanup in step 8.

## Transactions and secrets

- Never broadcast a live testnet/mainnet transaction, deploy, fund, approve, revoke or withdraw on the user's behalf without explicit authorization for the operation and network. Local tests/simulations are okay within task scope. Mainnet is out of scope.
- Never request or expose seed phrases/private keys in chat, commit them, or put them into frontend code. Prefer a secure local signer. Redact secrets in logs and output. Do not bypass wallet confirmations or use hidden backend signing.
- Before a write, show network, contract, operation, expected value, allowance and impact. Confirm address/ABI, simulate where supported; track receipts and avoid duplicate broadcasts. Do not promise successful callbacks before verified destination evidence.

## When stuck

After 2–3 failed attempts at the same problem, stop random fixes; report exact failure, environment, what was tried and plausible root cause. Consult official protocol docs, inspect receipts/revert data and isolate with a minimal reproduction. Never replace a failing live call with mock production data or disable authorization/gas bounds to get a demo working. If an agreed block cannot work on Omni, identify the blocker and alternatives; ask before dropping or silently redefining it.

## Code review checklist

- Security: caller/origin identity, ownership, token approvals/caps, replay/idempotency, malicious payloads/tokens, reentrancy, pause and pending callbacks, no key leakage.
- Protocol: correct network and ABI, subscription filters, verified funding, callback gas, timestamps, actual origin → reaction → callback chain evidence.
- Correctness: typed variables/scope, integer arithmetic/decimals, schema round-trip, stale versions, rejected signatures, partial deployment, concurrent runs and action failure semantics.
- UX: guest access, clear validation, meaningful transaction and permissions review, wallet disconnect/reconnect, accessible editor, empty/loading/error states, truthful execution status.
- Scope/craft: minimal changes, no unnecessary abstractions, tests and docs updated, no fabricated evidence or new infra.

## Product copy is code

Use clear, approachable English for MVP (localization not yet decided). Explain triggers/actions in plain language; use “Connect wallet”, not “Sign up”. Differentiate “Paused”, “Callback pending”, “Action completed”, “Failed” and “Unknown”; do not say funds are bridged when merely releasing prefunded tokens. Show network, asset, amount, spender/recipient and consequences before approval. Errors should explain what happened and what the user can do next; no raw stack traces or secrets. Never suggest signing is optional for an on-chain write or imply wallet disconnect stops automation.
