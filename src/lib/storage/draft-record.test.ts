import { describe, expect, it, vi } from "vitest";
import { blankDraft } from "../workflow/draft-schema";
import { createDraftId, newDraftRecord, readDraftRecord, reviseDraftRecord } from "./draft-record";

const id = "8c87b704-3cf3-497a-a46c-7d40c70a93bf";

it("creates a valid UUID v4 without crypto.randomUUID", () => {
  const getRandomValues = vi.fn((bytes: Uint8Array) => {
    bytes.fill(0xff);
    bytes[0] = 0;
    return bytes;
  });
  vi.stubGlobal("crypto", { getRandomValues });

  try {
    const draftId = createDraftId();
    expect(draftId).toBe("00ffffff-ffff-4fff-bfff-ffffffffffff");
    expect(newDraftRecord(draftId, 100, blankDraft()).id).toBe(draftId);
    expect(getRandomValues).toHaveBeenCalledOnce();
  } finally {
    vi.unstubAllGlobals();
  }
});

describe("draft record revisions", () => {
  it("creates a revision and saves a new snapshot without mutating the previous one", () => {
    const content = blankDraft();
    const original = newDraftRecord(id, 100, content);
    const saved = reviseDraftRecord(original, 1, 150, { ...content, title: "Savings" });
    expect(original).toMatchObject({ revision: 1, content: { title: "Untitled Flow" } });
    expect(saved).toMatchObject({
      status: "saved",
      record: { id, revision: 2, createdAt: 100, updatedAt: 150, content: { title: "Savings" } },
    });
  });

  it("rejects a stale update and preserves newer content", () => {
    const content = blankDraft();
    const original = newDraftRecord(id, 100, content);
    const firstSave = reviseDraftRecord(original, 1, 200, { ...content, title: "Other tab" });
    if (firstSave.status !== "saved") throw new Error("Expected the first save to succeed");
    expect(reviseDraftRecord(firstSave.record, 1, 300, content)).toEqual({ status: "conflict" });
    expect(firstSave.record.content.title).toBe("Other tab");
  });

  it("distinguishes missing and unreadable data and refuses to replace either", () => {
    const content = blankDraft();
    const original = newDraftRecord(id, 100, content);
    for (const unreadable of [null, { ...original, draftVersion: 2 }, { ...original, content: { title: "Broken" } }]) {
      expect(readDraftRecord(unreadable)).toEqual({ status: "unsupported" });
      expect(reviseDraftRecord(unreadable, 1, 200, content)).toEqual({ status: "unsupported" });
    }
    expect(readDraftRecord(undefined)).toEqual({ status: "missing" });
    expect(reviseDraftRecord(undefined, 1, 200, content)).toEqual({ status: "missing" });
  });
});
