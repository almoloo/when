import { isHex, stringToHex, toEventSelector, toHex, zeroHash } from "viem";
import { describe, expect, it } from "vitest";
import pending from "../../../contracts/test/fixtures/pending-workflow-v1.json";
import golden from "../../../contracts/test/fixtures/workflow-v1.json";
import { decodeWorkflow, encodeWorkflow } from "./codec";
import { blankDraft, draftRecordSchema, type DraftContent, type DraftStep, type DraftTrigger } from "./draft-schema";
import { compileDraft, diagnoseDraftTrigger, draftFromWorkflow } from "./draft";
import { ValueKind } from "./schema";

const address = "0xaabb000000000000000000000000000000000001";
const ref = (blockId: number, port = 0) => ({ source: "output" as const, blockId, port });
function decodeFixture(config: string) {
  if (!isHex(config, { strict: true })) throw new Error("Expected hex fixture");
  return decodeWorkflow(config);
}

const pendingDraft = () => draftFromWorkflow(decodeFixture(pending.config));

describe("Workflow V1 drafts", () => {
  it("stores an incomplete draft and reports what it needs to compile", () => {
    const record = {
      id: "8c87b704-3cf3-497a-a46c-7d40c70a93bf",
      revision: 1,
      createdAt: 1,
      updatedAt: 1,
      draftVersion: 1,
      content: blankDraft(),
    };
    const stored = draftRecordSchema.parse(JSON.parse(JSON.stringify(record)));
    expect(stored).toEqual(record);
    expect(compileDraft(stored.content)).toEqual({
      ok: false,
      diagnostics: [
        { field: "trigger", message: "Choose a trigger" },
        { field: "steps", message: "Add at least one block after the trigger" },
      ],
    });
    expect(draftRecordSchema.safeParse({ ...record, draftVersion: 2 }).success).toBe(false);
    expect(draftRecordSchema.safeParse({ ...record, content: { ...record.content, steps: [{ kind: "unknown" }] } }).success)
      .toBe(false);
  });

  it.each([["golden", golden.config], ["pending", pending.config]])("preserves %s fixture bytes", (_, config) => {
    const draft = draftFromWorkflow(decodeFixture(config));
    const result = compileDraft(draft);
    expect(result.ok).toBe(true);
    if (result.ok) expect(encodeWorkflow(result.workflow)).toBe(config);
  });

  it("counts nested branch descendants and preserves references and IDs", () => {
    const draft = draftFromWorkflow(decodeFixture(golden.config));
    const outer = draft.steps[1];
    if (outer.kind !== "if") throw new Error("Expected fixture condition");
    outer.otherwise = [{ id: 42, kind: "if", predicate: ref(11), then: outer.otherwise, otherwise: [] }];
    const result = compileDraft(draft);
    if (!result.ok) return;
    expect(result.workflow.steps).toMatchObject([
      { id: 11 },
      { id: 15, thenSize: 2, elseSize: 2, predicate: ref(11) },
      { id: 24 },
      { id: 25 },
      { id: 42, thenSize: 1, elseSize: 0 },
      { id: 30 },
      { id: 31 },
    ]);
    expect(draftFromWorkflow(result.workflow)).toEqual(draft);

    outer.otherwise = [{ id: 42, kind: "if", predicate: ref(11), then: [], otherwise: [] }];
    expect(compileDraft(draft)).toMatchObject({
      ok: false,
      diagnostics: [{ blockId: 42, field: "then" }],
    });
  });

  it("locates duplicate IDs and stale output references on the consuming blocks", () => {
    const draft = pendingDraft();
    draft.steps.push({ id: 30, kind: "pause" });
    expect(compileDraft(draft)).toMatchObject({
      ok: false, diagnostics: [{ blockId: 30, field: "id" }],
    });

    draft.steps = [{ id: 30, kind: "alert", code: "7", message: "Notice", detail: ref(99, 2) }];
    expect(compileDraft(draft)).toMatchObject({
      ok: false, diagnostics: [{ blockId: 30, field: "detail", message: expect.stringMatching(/99:2.*out of scope/) }],
    });
  });

  it("converts exact decimal amounts, mixed-case addresses and UTF-8 message words", () => {
    const draft = pendingDraft();
    const trigger = draft.trigger;
    if (trigger?.kind !== "tokenReceived") throw new Error("Expected fixture trigger");
    trigger.account = "0xAAbB000000000000000000000000000000000001";
    draft.steps = [
      {
        id: 40, kind: "transfer", policy: "0",
        amount: { source: "literal", kind: ValueKind.amount, value: "0.000001", asset: {
          chainId: "84532", decimals: "6", token: trigger.token,
        } },
      },
      {
        id: 41, kind: "alert", code: "7", message: "Café",
        detail: { source: "literal", kind: ValueKind.address, value: trigger.account },
      },
    ];
    draft.policies = [{
      kind: "transfer", funding: "prefunded", token: trigger.token, decimals: "6", target: address,
      maxPerRun: "1.500001", maxTotal: "10",
    }];
    const result = compileDraft(draft);
    expect(result).toMatchObject({
      ok: true,
      workflow: {
        trigger: { account: address },
        steps: [
          { amount: { value: toHex(1n, { size: 32 }) } },
          { message: stringToHex("Café", { size: 32 }), detail: { value: toHex(BigInt(address), { size: 32 }) } },
        ],
        policies: [{ maxPerRun: "1500001", maxTotal: "10000000" }],
      },
    });
    if (result.ok) {
      const restored = draftFromWorkflow(result.workflow);
      expect(compileDraft(restored)).toEqual(result);
    }

    draft.policies[0].maxPerRun = "0.0000001";
    expect(compileDraft(draft)).toMatchObject({
      ok: false,
      diagnostics: [{ field: "policies.0.maxPerRun", message: expect.stringContaining("6 decimal places") }],
    });
  });

  it("identifies malformed literal input without rounding amounts or truncating text", () => {
    const draft = pendingDraft();
    const alert: DraftStep = {
      id: 42, kind: "alert", code: "7", message: "é".repeat(17),
      detail: { source: "literal", kind: ValueKind.amount, value: "0.0000001", asset: {
        chainId: "84532", token: address, decimals: "6",
      } },
    };
    draft.steps = [alert];
    expect(compileDraft(draft)).toMatchObject({
      ok: false,
      diagnostics: [
        { blockId: 42, field: "message", message: expect.stringContaining("32 UTF-8 bytes") },
        { blockId: 42, field: "detail", message: expect.stringContaining("6 decimal places") },
      ],
    });
  });

  it("distinguishes an explicit zero topic from an inactive filter", () => {
    const draft: DraftContent = {
      ...pendingDraft(),
      trigger: {
        id: 9, kind: "contractEvent", chainId: "84532", emitter: address, topic: `0x${"AA".repeat(32)}`,
        fields: [{ kind: String(ValueKind.uint), indexed: true }], filters: [zeroHash, null, null],
      },
      steps: [{ id: 30, kind: "alert", code: "0", message: zeroHash, detail: ref(9) }],
    };
    const result = compileDraft(draft);
    expect(result).toMatchObject({
      ok: true, workflow: { trigger: { topic: `0x${"aa".repeat(32)}`, filters: [zeroHash, null, null] } },
    });
  });

  it("keeps unsupported routes readable and prevents compiling them for deployment", () => {
    const workflow = decodeFixture(pending.config);
    const draft = draftFromWorkflow({
      ...workflow,
      trigger: { id: 9, kind: "tokenReceived", chainId: 1301, decimals: 6, token: address, account: address },
    });
    expect(draft.trigger).toMatchObject({ chainId: "1301" });
    expect(compileDraft(draft)).toMatchObject({ ok: false, diagnostics: [{ field: "route" }] });
  });
});

describe("Trigger settings", () => {
  const token = { id: 9, chainId: "84532", token: address, account: address, decimals: "6" };
  const event = {
    id: 9, kind: "contractEvent", chainId: "84532", emitter: address, topic: "Test( uint256, bool )",
    fields: [{ kind: "1", indexed: true }, { kind: "3", indexed: true }],
    filters: [zeroHash, null, null],
  } satisfies DraftTrigger;
  const scheduled = { id: 9, kind: "scheduled", start: "1795905028", interval: "10", cron: "1000" } satisfies DraftTrigger;
  const triggers: DraftTrigger[] = [
    { ...token, kind: "tokenSent" },
    { ...token, kind: "tokenReceived" },
    { ...token, kind: "tokenApproval", spender: null },
    scheduled,
    event,
  ];

  it.each(triggers)("round-trips $kind through JSON and the V1 codec", (trigger) => {
    const draft: DraftContent = {
      ...blankDraft(), trigger, destinationChainId: "84532",
      steps: [{ id: 30, kind: "alert", code: "0", message: "Done", detail: null }],
    };
    const result = compileDraft(JSON.parse(JSON.stringify(draft)));
    if (!result.ok) throw new Error(JSON.stringify(result.diagnostics));
    const bytes = encodeWorkflow(result.workflow);
    expect(compileDraft(draftFromWorkflow(decodeWorkflow(bytes)))).toEqual(result);
    if (trigger.kind === "contractEvent") {
      expect(result.workflow.trigger).toMatchObject({
        topic: toEventSelector("Test(uint256,bool)"), filters: [zeroHash, null, null],
      });
    }
  });

  it("reports unsupported signatures, mismatched declarations, and invalid or orphaned filters", () => {
    for (const [topic, message] of [
      ["Test(string)", "support uint256"],
      ["Test(bool,uint256)", "declaration order"],
    ]) {
      expect(diagnoseDraftTrigger({ ...event, topic }, null)).toContainEqual({
        blockId: 9, field: "topic", message: expect.stringContaining(message),
      });
    }
    expect(diagnoseDraftTrigger({ ...event, filters: ["0x0", null, null] }, null)).toContainEqual({
      blockId: 9, field: "filters.0", message: expect.stringContaining("32-byte hex"),
    });
    expect(diagnoseDraftTrigger({ ...event, filters: [null, null, zeroHash] }, null)).toContainEqual({
      blockId: 9, field: "filters", message: "Filter targets a missing topic",
    });
  });

  it("checks schedule thresholds and routes independently of downstream blocks", () => {
    expect(diagnoseDraftTrigger({ ...scheduled, interval: "9" }, null)).toContainEqual({
      blockId: 9, field: "interval", message: expect.any(String),
    });
    expect(diagnoseDraftTrigger(scheduled, "1301")).toContainEqual({
      blockId: 9, field: "route", message: expect.any(String),
    });
    expect(diagnoseDraftTrigger({ ...event, chainId: "1301" }, null)).toContainEqual({
      blockId: 9, field: "route", message: expect.any(String),
    });
  });
});
