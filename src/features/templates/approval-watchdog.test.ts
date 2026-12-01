import { describe, expect, it } from "vitest";
import { toHex } from "viem";
import { decodeWorkflow, encodeWorkflowForDeployment } from "../../lib/workflow/codec";
import { compileDraft } from "../../lib/workflow/draft";
import type { DraftContent } from "../../lib/workflow/draft-schema";
import { approvalWatchdog } from "./approval-watchdog";

const token = "0x1111111111111111111111111111111111111111";
const owner = "0x2222222222222222222222222222222222222222";
const spender = "0x3333333333333333333333333333333333333333";

describe("Approval Watchdog", () => {
  it("requires the owner, token and threshold before deployment", () => {
    expect(compileDraft(approvalWatchdog.draft)).toMatchObject({
      ok: false,
      diagnostics: expect.arrayContaining([
        { blockId: 1, field: "account", message: expect.any(String) },
        { blockId: 1, field: "token", message: expect.any(String) },
        { blockId: 3, field: "right", message: expect.any(String) },
      ]),
    });
  });

  it.each([null, spender])("encodes and round-trips the Base Sepolia recipe with spender %s", (filter) => {
    const draft: DraftContent = structuredClone(approvalWatchdog.draft);
    if (draft.trigger?.kind !== "tokenApproval") throw new Error("Expected approval trigger");
    Object.assign(draft.trigger, { token, account: owner, decimals: "6", spender: filter });

    const [, compare] = draft.steps;
    if (compare.kind !== "compare" || compare.right?.source !== "literal") throw new Error("Expected threshold");
    Object.assign(compare.right, { value: "500.000001", asset: { chainId: "84532", token, decimals: "6" } });

    const result = compileDraft(draft);
    if (!result.ok) throw new Error(JSON.stringify(result.diagnostics));
    const encoded = encodeWorkflowForDeployment(result.workflow, owner);
    expect(decodeWorkflow(encoded)).toEqual(result.workflow);
    expect(result.workflow.trigger).toMatchObject({ kind: "tokenApproval", account: owner, token, spender: filter });
    expect(result.workflow.policies).toEqual([]);
    expect(result.workflow.steps).toEqual([
      { id: 2, kind: "getEventData", port: 2 },
      {
        id: 3, kind: "compare", operator: 2,
        left: { source: "output", blockId: 2, port: 0 },
        right: expect.objectContaining({ source: "literal", value: toHex(500_000_001n, { size: 32 }) }),
      },
      { id: 4, kind: "if", predicate: { source: "output", blockId: 3, port: 0 }, thenSize: 1, elseSize: 0 },
      {
        id: 5, kind: "alert", code: 1, message: toHex("Large token approval", { size: 32 }),
        detail: { source: "output", blockId: 2, port: 0 },
      },
    ]);
  });
});
