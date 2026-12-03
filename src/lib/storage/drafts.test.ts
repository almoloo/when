import { afterEach, describe, expect, it, vi } from "vitest";
import { blankDraft } from "../workflow/draft-schema";

const database = vi.hoisted(() => ({
  toArray: vi.fn(),
  add: vi.fn(),
}));

vi.mock("dexie", () => ({
  default: class {
    version() { return { stores: () => undefined }; }
    table() { return database; }
    transaction(_mode: string, _table: unknown, operation: () => unknown) { return operation(); }
  },
}));

import { createDraft, listDrafts } from "./drafts";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

describe("draft storage failures", () => {
  it("propagates a read error and can read again on retry", async () => {
    vi.stubGlobal("window", {});
    database.toArray.mockRejectedValueOnce(new Error("unavailable")).mockResolvedValueOnce([]);
    await expect(listDrafts()).rejects.toThrow("unavailable");
    await expect(listDrafts()).resolves.toEqual({ drafts: [], unreadable: 0 });
    expect(database.toArray).toHaveBeenCalledTimes(2);
  });

  it("propagates a write error and creates a draft on retry", async () => {
    vi.stubGlobal("window", {});
    database.add.mockRejectedValueOnce(new Error("quota exceeded")).mockResolvedValueOnce(undefined);
    await expect(createDraft(blankDraft())).rejects.toThrow("quota exceeded");
    await expect(createDraft(blankDraft())).resolves.toMatchObject({ content: { title: "Untitled Flow" } });
    expect(database.add).toHaveBeenCalledTimes(2);
  });
});
