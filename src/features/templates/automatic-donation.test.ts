import { describe, expect, it } from "vitest";
import { toHex } from "viem";
import { decodeWorkflow, encodeWorkflowForDeployment } from "../../lib/workflow/codec";
import { compileDraft } from "../../lib/workflow/draft";
import type { DraftContent } from "../../lib/workflow/draft-schema";
import { ValueKind } from "../../lib/workflow/schema";
import { automaticDonation } from "./automatic-donation";

const token = "0x1111111111111111111111111111111111111111";
const owner = "0x2222222222222222222222222222222222222222";
const recipient = "0x3333333333333333333333333333333333333333";

describe("Automatic Donation", () => {
  it("requires the minimum, donation percentage and transfer policy", () => {
    expect(compileDraft(automaticDonation.draft)).toMatchObject({
      ok: false,
      diagnostics: expect.arrayContaining([
        { blockId: 3, field: "right", message: expect.any(String) },
        { blockId: 5, field: "right", message: expect.any(String) },
        { field: expect.stringContaining("target"), message: expect.any(String) },
      ]),
    });
  });

  it("round-trips an inclusive minimum and pays the calculated donation through the allowance policy", () => {
    const draft: DraftContent = structuredClone(automaticDonation.draft);
    if (draft.trigger?.kind !== "tokenReceived") throw new Error("Expected receipt trigger");
    Object.assign(draft.trigger, { token, account: owner, decimals: "6" });
    const [policy] = draft.policies;
    Object.assign(policy, { token, decimals: "6", target: recipient, maxPerRun: "0.000010", maxTotal: "0.000015" });

    const [, compare, condition] = draft.steps;
    if (compare.kind !== "compare" || compare.right?.source !== "literal" || condition.kind !== "if") {
      throw new Error("Expected donation condition");
    }
    const [percentage] = condition.then;
    if (percentage.kind !== "calculate" || percentage.right?.source !== "literal") {
      throw new Error("Expected donation percentage");
    }
    Object.assign(compare.right, { value: "0.000001", asset: { chainId: "84532", token, decimals: "6" } });
    percentage.right.value = "2500";

    const result = compileDraft(draft);
    if (!result.ok) throw new Error(JSON.stringify(result.diagnostics));
    const workflow = decodeWorkflow(encodeWorkflowForDeployment(result.workflow, owner));
    expect(workflow).toEqual(result.workflow);
    expect(workflow.policies).toEqual([
      { kind: "transfer", funding: "allowance", token, decimals: 6, target: recipient, maxPerRun: "10", maxTotal: "15" },
    ]);
    expect(workflow.steps).toEqual([
      { id: 2, kind: "getEventData", port: 2 },
      {
        id: 3, kind: "compare", operator: 3, // At least the minimum, including equality.
        left: { source: "output", blockId: 2, port: 0 },
        right: {
          source: "literal", kind: ValueKind.amount, value: toHex(1n, { size: 32 }),
          asset: { chainId: 84532, token, decimals: 6 },
        },
      },
      { id: 4, kind: "if", predicate: { source: "output", blockId: 3, port: 0 }, thenSize: 2, elseSize: 0 },
      {
        id: 5, kind: "calculate", operator: 4,
        left: { source: "output", blockId: 2, port: 0 },
        right: { source: "literal", kind: ValueKind.basisPoints, value: toHex(2500n, { size: 32 }) },
      },
      { id: 6, kind: "transfer", policy: 0, amount: { source: "output", blockId: 5, port: 0 } },
    ]);

    policy.decimals = "18";
    expect(compileDraft(draft)).toMatchObject({
      ok: false,
      diagnostics: expect.arrayContaining([{ blockId: 6, field: "amount", message: expect.any(String) }]),
    });
  });
});
