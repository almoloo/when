import { describe, expect, it } from "vitest";
import { decodeWorkflow, encodeWorkflowForDeployment } from "../../lib/workflow/codec";
import { compileDraft } from "../../lib/workflow/draft";
import type { DraftContent } from "../../lib/workflow/draft-schema";
import { revenueSplitter } from "./revenue-splitter";

const token = "0x1111111111111111111111111111111111111111";
const owner = "0x2222222222222222222222222222222222222222";
const firstRecipient = "0x3333333333333333333333333333333333333333";
const secondRecipient = "0x4444444444444444444444444444444444444444";

describe("Revenue Splitter", () => {
  it("blocks deployment while the percentage and recipients are unset", () => {
    expect(compileDraft(revenueSplitter.draft)).toMatchObject({
      ok: false,
      diagnostics: expect.arrayContaining([
        { blockId: 4, field: "right", message: expect.any(String) },
        { field: expect.stringContaining("0.target"), message: expect.any(String) },
        { field: expect.stringContaining("1.target"), message: expect.any(String) },
      ]),
    });
  });

  it("round-trips both recipient policies and rejects a different asset on either transfer", () => {
    const draft: DraftContent = structuredClone(revenueSplitter.draft);
    if (draft.trigger?.kind !== "tokenReceived") throw new Error("Expected receipt trigger");
    Object.assign(draft.trigger, { token, account: owner, decimals: "6" });
    const [first, second] = draft.policies;
    for (const [policy, target] of [[first, firstRecipient], [second, secondRecipient]] as const) {
      Object.assign(policy, { token, decimals: "6", target, maxPerRun: "0.000010", maxTotal: "0.000015" });
    }
    const percentage = draft.steps[2];
    if (percentage.kind !== "calculate" || percentage.right?.source !== "literal") {
      throw new Error("Expected first share calculation");
    }
    percentage.right.value = "5000";

    const result = compileDraft(draft);
    if (!result.ok) throw new Error(JSON.stringify(result.diagnostics));
    const workflow = decodeWorkflow(encodeWorkflowForDeployment(result.workflow, owner));
    expect(workflow).toEqual(result.workflow);
    expect(workflow.policies).toEqual([
      { kind: "transfer", funding: "allowance", token, decimals: 6, target: firstRecipient, maxPerRun: "10", maxTotal: "15" },
      { kind: "transfer", funding: "allowance", token, decimals: 6, target: secondRecipient, maxPerRun: "10", maxTotal: "15" },
    ]);
    expect(workflow.steps.filter(({ kind }) => kind === "transfer")).toEqual([
      { id: 5, kind: "transfer", policy: 0, amount: { source: "output", blockId: 4, port: 0 } },
      { id: 7, kind: "transfer", policy: 1, amount: { source: "output", blockId: 6, port: 0 } },
    ]);

    for (const [policy, blockId] of [[first, 5], [second, 7]] as const) {
      policy.token = owner;
      expect(compileDraft(draft)).toMatchObject({
        ok: false,
        diagnostics: expect.arrayContaining([{ blockId, field: "amount", message: expect.any(String) }]),
      });
      policy.token = token;
    }
  });
});
