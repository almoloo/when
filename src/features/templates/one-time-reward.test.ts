import { describe, expect, it } from "vitest";
import { encodeAbiParameters, toEventSelector } from "viem";
import { decodeWorkflow, encodeWorkflowForDeployment } from "../../lib/workflow/codec";
import { compileDraft } from "../../lib/workflow/draft";
import type { DraftContent } from "../../lib/workflow/draft-schema";
import { ValueKind } from "../../lib/workflow/schema";
import { oneTimeReward } from "./one-time-reward";

const token = "0x1111111111111111111111111111111111111111";
const owner = "0x2222222222222222222222222222222222222222";
const recipient = "0x3333333333333333333333333333333333333333";
const emitter = "0x4444444444444444444444444444444444444444";
const accountFilter = encodeAbiParameters([{ type: "address" }], [owner]);

function configuredDraft() {
  const draft: DraftContent = structuredClone(oneTimeReward.draft);
  if (draft.trigger?.kind !== "contractEvent") throw new Error("Expected contract event trigger");
  const [payment] = draft.steps;
  if (payment.kind !== "transfer" || payment.amount?.source !== "literal") throw new Error("Expected fixed transfer");
  Object.assign(draft.trigger, {
    emitter,
    topic: "RewardEligible(address,uint256)",
    fields: [{ kind: String(ValueKind.address), indexed: true }, { kind: String(ValueKind.uint), indexed: false }],
    filters: [accountFilter, null, null],
  });
  Object.assign(draft.policies[0], { token, decimals: "6", target: recipient, maxPerRun: "0.000002", maxTotal: "0.000002" });
  Object.assign(payment.amount, { value: "0.000002", asset: { chainId: "84532", token, decimals: "6" } });
  return { draft, trigger: draft.trigger, amount: payment.amount };
}

describe("One-Time Reward", () => {
  it("blocks deployment while event and payout setup are missing", () => {
    expect(compileDraft(oneTimeReward.draft)).toMatchObject({
      ok: false,
      diagnostics: expect.arrayContaining([
        { blockId: 1, field: "emitter", message: expect.any(String) },
        { blockId: 1, field: "topic", message: expect.any(String) },
        { blockId: 2, field: "amount", message: expect.any(String) },
      ]),
    });
  });

  it("round-trips an indexed event filter and a prefunded fixed payout with terminal pause", () => {
    const { draft } = configuredDraft();
    const result = compileDraft(draft);
    if (!result.ok) throw new Error(JSON.stringify(result.diagnostics));
    const workflow = decodeWorkflow(encodeWorkflowForDeployment(result.workflow, owner));
    expect(workflow).toEqual(result.workflow);
    expect(workflow.trigger).toMatchObject({
      kind: "contractEvent", chainId: 84532, emitter,
      topic: toEventSelector("RewardEligible(address,uint256)"), filters: [accountFilter, null, null],
    });
    expect(workflow.policies).toEqual([
      { kind: "transfer", funding: "prefunded", token, decimals: 6, target: recipient, maxPerRun: "2", maxTotal: "2" },
    ]);
    expect(workflow.steps.map(({ kind }) => kind)).toEqual(["transfer", "pause"]);
  });

  it("rejects a signature with a dynamic field", () => {
    const { draft, trigger } = configuredDraft();
    trigger.topic = "RewardEligible(address,string)";
    expect(compileDraft(draft)).toMatchObject({
      ok: false,
      diagnostics: expect.arrayContaining([{ blockId: 1, field: "topic", message: expect.stringContaining("support") }]),
    });
  });

  it("rejects a zero payout so a matching event cannot end the draft without requesting payment", () => {
    const { draft, amount } = configuredDraft();
    amount.value = "0";
    expect(compileDraft(draft)).toMatchObject({
      ok: false,
      diagnostics: expect.arrayContaining([{ blockId: 2, field: "amount", message: expect.stringContaining("greater than zero") }]),
    });
  });
});
