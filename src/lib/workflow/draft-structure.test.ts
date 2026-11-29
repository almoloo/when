import { describe, expect, it } from "vitest";
import { addStep, moveStep, removeEventField, removeStep, replaceTrigger, stepKinds, triggerKinds } from "./draft-structure";
import { blankDraft, draftContentSchema, type DraftContent, type DraftStep } from "./draft-schema";
import { MAX_BLOCKS, ValueKind } from "./schema";

const root = (index: number) => ({ parentId: null, index });
const inside = (parentId: number, branch: "then" | "otherwise", index = 0) => ({ parentId, branch, index });
const condition = (id: number, then: DraftStep[] = [], otherwise: DraftStep[] = []): DraftStep => ({
  id, kind: "if", predicate: null, then, otherwise,
});
const cooldown = (id: number): DraftStep => ({ id, kind: "cooldown", seconds: "60" });
const notice = (id: number, source: number): DraftStep => ({
  id, kind: "alert", code: "1", message: "Notice", detail: { source: "output", blockId: source, port: 0 },
});

describe("editing workflow structure", () => {
  it("creates a valid editable shape for every block and a fresh trigger identity when replaced", () => {
    for (const kind of triggerKinds) {
      const result = replaceTrigger(blankDraft(), kind);
      if (!result.ok) throw new Error("Trigger could not be created");
      expect(draftContentSchema.parse(result.value).trigger?.kind).toBe(kind);
    }
    for (const kind of stepKinds) {
      const result = addStep(blankDraft(), kind, root(0));
      if (!result.ok) throw new Error("Step could not be created");
      expect(draftContentSchema.parse(result.value).steps[0].kind).toBe(kind);
    }
    const draft = { ...blankDraft(), trigger: { id: 1, kind: "scheduled", start: null, interval: null, cron: null } as const };
    const result = replaceTrigger({ ...draft, steps: [notice(2, 1)] }, "tokenSent");
    expect(result).toMatchObject({ ok: true, value: { trigger: { id: 3 }, steps: [notice(2, 1)] } });
  });

  it("moves a whole subtree between branches without changing IDs or references", () => {
    const subtree = condition(2, [notice(3, 1)]);
    const draft = { ...blankDraft(), steps: [cooldown(1), subtree, condition(4)] };
    const moved = moveStep(draft, 2, inside(4, "otherwise"));
    expect(moved).toEqual({
      ok: true, value: { ...draft, steps: [cooldown(1), condition(4, [], [subtree])] },
    });
    expect(draft.steps).toEqual([cooldown(1), subtree, condition(4)]);
  });

  it("interprets same-list positions before removal and preserves no-op moves", () => {
    const draft = { ...blankDraft(), steps: [cooldown(1), cooldown(2), cooldown(3)] };
    expect(moveStep(draft, 1, root(3))).toMatchObject({ ok: true, value: { steps: [cooldown(2), cooldown(3), cooldown(1)] } });
    expect(moveStep(draft, 3, root(0))).toMatchObject({ ok: true, value: { steps: [cooldown(3), cooldown(1), cooldown(2)] } });
    const declined = moveStep(draft, 2, root(2));
    expect(declined.ok && declined.value).toBe(draft);
    expect(moveStep(draft, 2, root(4))).toEqual({ ok: false, reason: "position" });
  });

  it("rejects missing, circular, out-of-range and too-deep targets", () => {
    const draft = { ...blankDraft(), steps: [condition(1, [condition(2, [condition(3)])]), condition(4, [condition(5)])] };
    expect(moveStep(draft, 1, inside(2, "then"))).toEqual({ ok: false, reason: "position" });
    expect(moveStep(draft, 4, inside(2, "then"))).toEqual({ ok: false, reason: "depth" });
    expect(addStep(draft, "if", inside(3, "then"))).toEqual({ ok: false, reason: "depth" });
    expect(addStep(draft, "alert", inside(3, "then"))).toMatchObject({ ok: true });
    expect(addStep(draft, "alert", inside(99, "then"))).toEqual({ ok: false, reason: "position" });
    expect(moveStep(draft, 99, root(0))).toEqual({ ok: false, reason: "missing" });
    expect(addStep(draft, "alert", root(-1))).toEqual({ ok: false, reason: "position" });
  });

  it("keeps a trigger slot available at the total block limit", () => {
    const steps = Array.from({ length: MAX_BLOCKS - 1 }, (_, index) => cooldown(index + 1));
    const full = { ...blankDraft(), steps };
    expect(addStep(full, "pause", root(0))).toEqual({ ok: false, reason: "limit" });
    expect(replaceTrigger(full, "scheduled")).toMatchObject({ ok: true, value: { trigger: { id: MAX_BLOCKS } } });
  });

  it("preserves dangling references when deleting a producer and reserves its ID", () => {
    const draft = { ...blankDraft(), steps: [cooldown(1), notice(2, 1)] };
    const removed = removeStep(draft, 1);
    if (!removed.ok) throw new Error("Expected removal to succeed");
    const added = addStep(removed.value, "compare", root(0));
    expect(added).toMatchObject({ ok: true, value: { steps: [{ id: 3 }, notice(2, 1)] } });
  });
});

describe("event port edits", () => {
  const literal = { source: "literal", kind: ValueKind.bool, value: "true" } as const;
  const ref = (port: number) => ({ source: "output" as const, blockId: 1, port });

  it("requires explicit field selection after replacing a trigger", () => {
    const draft: DraftContent = {
      ...blankDraft(),
      trigger: { id: 1, kind: "tokenSent", chainId: null, token: null, decimals: null, account: null },
      steps: [{ id: 2, kind: "if", predicate: literal, then: [
        { id: 3, kind: "getEventData", port: "1" },
        { id: 4, kind: "alert", code: "0", message: "Sent", detail: ref(1) },
      ], otherwise: [] }],
    };
    expect(replaceTrigger(draft, "tokenApproval")).toMatchObject({
      ok: true, value: { trigger: { id: 5 }, steps: [{ then: [{ port: null }, { detail: ref(1) }] }] },
    });
  });

  it("shifts surviving event ports and preserves an unresolved optional alert detail", () => {
    const draft: DraftContent = {
      ...blankDraft(),
      trigger: {
        id: 1, kind: "contractEvent", chainId: null, emitter: null, topic: null,
        fields: [{ kind: "1", indexed: true }, { kind: "1", indexed: false }, { kind: "1", indexed: false }],
        filters: [null, null, null],
      },
      steps: [{ id: 2, kind: "if", predicate: literal, then: [
        { id: 3, kind: "getEventData", port: "1" },
        { id: 4, kind: "alert", code: "0", message: "Removed", detail: ref(1) },
      ], otherwise: [
        { id: 5, kind: "getEventData", port: "2" },
        { id: 6, kind: "alert", code: "0", message: "Surviving", detail: ref(2) },
      ] }],
    };
    const result = removeEventField(draft, 1);
    expect(result).toMatchObject({
      ok: true, value: { steps: [{
        then: [{ port: null }, { detail: { ...ref(1), blockId: 7 } }],
        otherwise: [{ port: "1" }, { detail: ref(1) }],
      }] },
    });
    if (!result.ok) throw new Error(result.reason);
    expect(addStep(result.value, "pause", { parentId: null, index: 1 })).toMatchObject({
      ok: true, value: { steps: [{ id: 2 }, { id: 8 }] },
    });
  });
});
