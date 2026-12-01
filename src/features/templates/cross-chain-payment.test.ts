import { describe, expect, it } from "vitest";
import { decodeWorkflow, encodeWorkflow, encodeWorkflowForDeployment } from "../../lib/workflow/codec";
import { compileDraft } from "../../lib/workflow/draft";
import type { DraftContent } from "../../lib/workflow/draft-schema";
import { crossChainPayment } from "./cross-chain-payment";

describe("Cross-chain Payment", () => {
  it("requires setup before compilation", () => {
    expect(compileDraft(crossChainPayment.draft).ok).toBe(false);
  });

  it("validates a prefunded payout in destination units on a verified route", () => {
    const draft: DraftContent = structuredClone(crossChainPayment.draft);
    const originToken = "0x1111111111111111111111111111111111111111";
    const destinationToken = "0x2222222222222222222222222222222222222222";
    const owner = "0x3333333333333333333333333333333333333333";
    if (!draft.trigger) throw new Error("Expected trigger");
    Object.assign(draft.trigger, { token: originToken, account: owner, decimals: "6" });
    Object.assign(draft.policies[0], { token: destinationToken, target: owner, decimals: "18", maxPerRun: "2", maxTotal: "10" });
    const [, compare, conditional] = draft.steps;
    if (compare.kind !== "compare" || compare.right?.source !== "literal" || conditional.kind !== "if" || conditional.then[0]?.kind !== "transfer" || conditional.then[0].amount?.source !== "literal") throw new Error("Expected payment blocks");
    Object.assign(compare.right, { value: "100", asset: { chainId: "84532", token: originToken, decimals: "6" } });
    Object.assign(conditional.then[0].amount, { value: "1", asset: { chainId: "1301", token: destinationToken, decimals: "18" } });
    const result = compileDraft(draft);
    if (!result.ok) throw new Error(JSON.stringify(result.diagnostics));
    const encoded = encodeWorkflowForDeployment(result.workflow, owner);
    expect(encoded).toBe(encodeWorkflow(result.workflow));
    expect(decodeWorkflow(encoded)).toEqual(result.workflow);
    conditional.then[0].amount.asset = { chainId: "1301", token: originToken, decimals: "18" };
    expect(compileDraft(draft).ok).toBe(false);
  });
});
