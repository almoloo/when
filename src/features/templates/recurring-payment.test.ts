import { describe, expect, it } from "vitest";
import { decodeWorkflow, encodeWorkflowForDeployment } from "../../lib/workflow/codec";
import { compileDraft } from "../../lib/workflow/draft";
import type { DraftContent } from "../../lib/workflow/draft-schema";
import { recurringPayment } from "./recurring-payment";

const token = "0x1111111111111111111111111111111111111111";
const owner = "0x2222222222222222222222222222222222222222";
const recipient = "0x3333333333333333333333333333333333333333";

function configuredDraft() {
  const draft: DraftContent = structuredClone(recurringPayment.draft);
  if (draft.trigger?.kind !== "scheduled") throw new Error("Expected scheduled trigger");
  const [payment] = draft.steps;
  if (payment.kind !== "transfer" || payment.amount?.source !== "literal") throw new Error("Expected fixed transfer");
  Object.assign(draft.trigger, { start: "1795910000", interval: "60", cron: "10" });
  Object.assign(draft.policies[0], { token, decimals: "6", target: recipient, maxPerRun: "0.000002", maxTotal: "0.000004" });
  Object.assign(payment.amount, { value: "0.000002", asset: { chainId: "84532", token, decimals: "6" } });
  return { draft, trigger: draft.trigger };
}

describe("Recurring Payment", () => {
  it("requires a schedule and payment amount before activation", () => {
    expect(compileDraft(recurringPayment.draft)).toMatchObject({
      ok: false,
      diagnostics: expect.arrayContaining([
        { blockId: 1, field: "start", message: expect.any(String) },
        { blockId: 1, field: "interval", message: expect.any(String) },
        { blockId: 1, field: "cron", message: expect.any(String) },
        { blockId: 2, field: "amount", message: expect.any(String) },
      ]),
    });
  });

  it("round-trips the prefunded payment on the Lasna-to-Base Sepolia route", () => {
    const { draft } = configuredDraft();
    const result = compileDraft(draft);
    if (!result.ok) throw new Error(JSON.stringify(result.diagnostics));
    expect(decodeWorkflow(encodeWorkflowForDeployment(result.workflow, owner))).toEqual(result.workflow);
    expect(result.workflow.trigger).toEqual({ id: 1, kind: "scheduled", start: 1_795_910_000, interval: 60, cron: 10 });
    expect(result.workflow.policies).toEqual([
      { kind: "transfer", funding: "prefunded", token, decimals: 6, target: recipient, maxPerRun: "2", maxTotal: "4" },
    ]);
  });

  it.each([["start", "0"], ["interval", "9"], ["cron", "11"]] as const)("rejects an invalid %s", (field, value) => {
    const { draft, trigger } = configuredDraft();
    trigger[field] = value;
    expect(compileDraft(draft)).toMatchObject({
      ok: false,
      diagnostics: expect.arrayContaining([{ blockId: 1, field, message: expect.any(String) }]),
    });
  });
});
