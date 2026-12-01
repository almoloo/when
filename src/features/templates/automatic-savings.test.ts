import { describe, expect, it } from "vitest";
import { workflowRelease } from "../../config/workflow-release";
import { decodeWorkflow, encodeWorkflow, encodeWorkflowForDeployment } from "../../lib/workflow/codec";
import { compileDraft } from "../../lib/workflow/draft";
import type { DraftContent } from "../../lib/workflow/draft-schema";
import { automaticSavings } from "./automatic-savings";

describe("Automatic Savings", () => {
  it("requires setup before compilation", () => {
    expect(compileDraft(automaticSavings.draft).ok).toBe(false);
  });

  it("compiles and round-trips a same-asset savings workflow", () => {
    const draft: DraftContent = structuredClone(automaticSavings.draft);
    const vault = workflowRelease.vaults[84532];
    if (!vault || vault.eligibleTokens.length !== 1) throw new Error("Expected Base Sepolia savings release");
    const token = vault.eligibleTokens[0];
    const owner = "0x2222222222222222222222222222222222222222";
    if (!draft.trigger) throw new Error("Expected trigger");
    Object.assign(draft.trigger, { token, account: owner, decimals: "6" });
    Object.assign(draft.policies[0], { token, target: vault.address, decimals: "6", maxPerRun: "10", maxTotal: "100" });
    const calculation = draft.steps[1];
    if (calculation.kind !== "calculate" || calculation.right?.source !== "literal") throw new Error("Expected percentage");
    calculation.right.value = "1000";
    const result = compileDraft(draft);
    if (!result.ok) throw new Error(JSON.stringify(result.diagnostics));
    expect(decodeWorkflow(encodeWorkflow(result.workflow))).toEqual(result.workflow);
    expect(encodeWorkflowForDeployment(result.workflow, owner)).toBe(encodeWorkflow(result.workflow));
    draft.policies[0].token = "0x4444444444444444444444444444444444444444";
    expect(compileDraft(draft).ok).toBe(false);
  });
});
