import { describe, expect, it } from "vitest";
import { decodeWorkflow, encodeWorkflow } from "./codec";
import { compileDraft, draftFromWorkflow } from "./draft";
import { changeDraftDestination, removeDraftPolicy } from "./draft-policies";
import { blankDraft, type DraftOperand, type DraftContent } from "./draft-schema";
import { ValueKind } from "./schema";

const token = "0x1111111111111111111111111111111111111111";
const target = "0x2222222222222222222222222222222222222222";
const vault = "0x3333333333333333333333333333333333333333";
const amount = {
  source: "literal", kind: ValueKind.amount, value: "1.000001",
  asset: { chainId: "1301", token, decimals: "6" },
} satisfies DraftOperand;

function spendingDraft(): DraftContent {
  return {
    ...blankDraft(),
    trigger: { id: 1, kind: "tokenSent", chainId: "84532", token, account: target, decimals: "6" },
    destinationChainId: "1301",
    policies: [
      { kind: "transfer", funding: "prefunded", token, target, decimals: "6", maxPerRun: "2", maxTotal: "4" },
      { kind: "deposit", funding: "allowance", token, target: vault, decimals: "6", maxPerRun: "1.000001", maxTotal: "8" },
    ],
    steps: [
      {
        id: 2, kind: "if", predicate: { source: "literal", kind: ValueKind.bool, value: "true" },
        then: [{ id: 3, kind: "transfer", policy: "0", amount }],
        otherwise: [{
          id: 4, kind: "if", predicate: { source: "literal", kind: ValueKind.bool, value: "false" },
          then: [{ id: 5, kind: "deposit", policy: "01", amount }], otherwise: [],
        }],
      },
      { id: 6, kind: "alert", code: "7", message: "Savings", detail: { source: "output", blockId: 1, port: 2 } },
      { id: 7, kind: "pause" },
    ],
  };
}

describe("Draft spending policies", () => {
  it("compiles all four actions with destination units and preserves the wire format", () => {
    const result = compileDraft(spendingDraft());
    if (!result.ok) throw new Error(JSON.stringify(result.diagnostics));
    expect(result.workflow.steps).toMatchObject([
      { kind: "if" }, { kind: "transfer", policy: 0 }, { kind: "if" }, { kind: "deposit", policy: 1 },
      { kind: "alert" }, { kind: "pause" },
    ]);
    expect(result.workflow.policies[1]).toMatchObject({ maxPerRun: "1000001", maxTotal: "8000000" });
    expect(compileDraft(draftFromWorkflow(decodeWorkflow(encodeWorkflow(result.workflow))))).toEqual(result);
  });

  it("clears exact references and retains later policies inside nested branches", () => {
    const draft = spendingDraft();
    const next = removeDraftPolicy(draft, 0);
    expect(next.policies).toEqual([draft.policies[1]]);
    expect(next.steps[0]).toMatchObject({ then: [{ policy: null }], otherwise: [{ then: [{ policy: "0" }] }] });
    expect(compileDraft(next)).toMatchObject({
      ok: false, diagnostics: [{ blockId: 3, field: "policy" }],
    });
    expect(draft.steps[0]).toMatchObject({ then: [{ policy: "0" }], otherwise: [{ then: [{ policy: "01" }] }] });
    expect(removeDraftPolicy(draft, 8)).toBe(draft);
  });

  it("requires new destination addresses and preserves the original amount asset", () => {
    const draft = spendingDraft();
    const next = changeDraftDestination(draft, "84532");
    expect(next.steps).toBe(draft.steps);
    expect(next.policies[0]).toMatchObject({ token: null, target: null, maxPerRun: "2", maxTotal: "4" });
    next.policies = draft.policies;
    expect(compileDraft(next)).toMatchObject({
      ok: false, diagnostics: [{ blockId: 3, field: "amount", message: "Action amount has the wrong token or units" }],
    });
  });

  it("reports invalid caps, individually unaffordable literals and misplaced Pause", () => {
    const draft = spendingDraft();
    draft.policies[0].maxTotal = "1";
    expect(compileDraft(draft)).toMatchObject({
      ok: false, diagnostics: [{ field: "policies.0.maxPerRun", message: "Per-run cap must be at most the lifetime cap" }],
    });
    draft.policies[0].maxTotal = "4";
    draft.policies[0].maxPerRun = "1";
    expect(compileDraft(draft)).toMatchObject({
      ok: false, diagnostics: [{ blockId: 3, field: "amount", message: expect.stringContaining("per-run cap") }],
    });
    const pause = draft.steps.pop();
    if (!pause) throw new Error("Expected Pause");
    draft.steps.unshift(pause);
    expect(compileDraft(draft)).toMatchObject({
      ok: false, diagnostics: [{ blockId: 7, message: "Pause must be the final top-level block" }],
    });
  });
});

it("adds sequential literal spends but keeps mutually exclusive branches separate", () => {
  const draft = spendingDraft();
  draft.policies = [draft.policies[0]];
  const spend = { id: 10, kind: "transfer", amount, policy: "0" } as const;
  const predicate = { source: "output", blockId: 8, port: 0 } as const;
  draft.steps = [
    { id: 8, kind: "setVariable", label: "Branch", value: { source: "literal", kind: ValueKind.bool, value: "true" } },
    { id: 9, kind: "if", predicate, then: [spend], otherwise: [{ ...spend, id: 11 }] },
  ];
  expect(compileDraft(draft).ok).toBe(true);
  draft.steps.push({ ...spend, id: 12 });
  expect(compileDraft(draft)).toMatchObject({
    ok: false,
    diagnostics: [{ field: "policies.0.maxPerRun", message: expect.stringContaining("Combined literal spending") }],
  });
});
