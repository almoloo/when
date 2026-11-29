import { describe, expect, it } from "vitest";
import { newDraftRecord } from "../../lib/storage/draft-record";
import { decodeWorkflow, encodeWorkflow } from "../../lib/workflow/codec";
import { compileDraft } from "../../lib/workflow/draft";
import { largeTransactionMonitor as template } from "./large-transaction-monitor";

const token = "0x1111111111111111111111111111111111111111";
const sender = "0x2222222222222222222222222222222222222222";

describe("Large Transaction Monitor", () => {
  it("keeps setup incomplete and creates independent V1 drafts", () => {
    const first = newDraftRecord("8c87b704-3cf3-497a-a46c-7d40c70a93bf", 1, template.draft);
    const second = newDraftRecord("73bb4b09-0d88-4ed0-8a06-3e84481d7451", 2, template.draft);
    expect(compileDraft(first.content)).toMatchObject({
      ok: false,
      diagnostics: expect.arrayContaining([
        { blockId: 1, field: "account", message: expect.any(String) },
        { blockId: 3, field: "right", message: expect.any(String) },
        { blockId: 5, field: "seconds", message: expect.any(String) },
      ]),
    });
    const compare = first.content.steps[1];
    if (compare.kind !== "compare" || compare.right?.source !== "literal") throw new Error("Expected threshold");
    compare.right.value = "100";
    expect(first.id).not.toBe(second.id);
    expect(second.content).toEqual(template.draft);
    expect(second.content.steps[1]).toMatchObject({ right: { value: null } });
  });

  it("validates and round-trips the filled recipe", () => {
    const draft = structuredClone(template.draft);
    Object.assign(draft.trigger, { token, account: sender, decimals: "6" });
    const [, compare, conditional] = draft.steps;
    if (compare.kind !== "compare" || conditional.kind !== "if" || conditional.then[0].kind !== "cooldown") {
      throw new Error("Expected monitor blocks");
    }
    Object.assign(compare.right, { value: "500.000001" });
    Object.assign(compare.right.asset, { token, decimals: "6" });
    Object.assign(conditional.then[0], { seconds: "300" });
    const result = compileDraft(draft);
    if (!result.ok) throw new Error(JSON.stringify(result.diagnostics));
    expect(result.workflow.steps.map(({ kind }) => kind)).toEqual(["getEventData", "compare", "if", "cooldown", "alert"]);
    expect(decodeWorkflow(encodeWorkflow(result.workflow))).toEqual(result.workflow);
  });
});
