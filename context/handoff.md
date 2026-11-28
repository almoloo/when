# Handoff — When

Last updated November 29, 2026. P0 has four confirmed live callbacks and all probe children are shut down. F1 local gates passed, including the default build on the owner’s Mac. The owner approved P09 and the F2 wire format is frozen in the working tree. Start with `git status` and the evidence below.

## Resume here

1. Read root `AGENTS.md` and the task board in `context/current-feature.md`.
2. Read the P0 findings in `context/technical-decisions.md` and the approved scope in `context/project-overview.md`.
3. Unlock the selected `when-testnet` signer locally and confirm its address. The first Base Sepolia → Lasna → Base Sepolia run is approved within the stated caps. Follow the sequence below and record each receipt.
4. Use the frozen F2 schema, ABI and golden vectors in dependent tasks. Do not change them in isolation.

## Current task state

| Item | State |
|---|---|
| Product | When (`when.`) |
| Approved architecture | Single Next.js + thin credential-protecting API routes + Foundry contracts |
| Sprint | Nov 29–Dec 4; Dec 5 submission buffer |
| Active task | F2 complete. C1, U1 and I1 are next under the documented dependency order. |
| Active branch / worktree | `feature/omni-spike` at `/Users/alimousavi/Projects/when`, base `f0685cc` |
| Schema / ABI freeze | Workflow V1 verified at `19f006b` and included in the P0–F2 squash on local `main`. |
| Last successful test/build | Six local Foundry tests, Lasna fork test, Next typecheck and lint, and default Turbopack build on owner’s Mac |
| Deployment manifest / tx hashes | Setup and shutdown receipts below. The two full-loop traces are in technical-decisions.md. |
| Known blockers | DoraHacks portal timezone and in-app wallet switching remain open. Runtime bounds and fee-state UX still require implementation. |
| Manual actions | Confirm the portal deadline. Choose one owner per dependent interface before parallel work. |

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
