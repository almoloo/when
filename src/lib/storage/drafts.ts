import Dexie, { type Table } from "dexie";
import { blankDraft, type DraftContent, type DraftRecord } from "../workflow/draft-schema";
import { createDraftId, newDraftRecord, readDraftRecord, reviseDraftRecord } from "./draft-record";

class DraftDatabase extends Dexie {
  readonly drafts: Table<unknown, string>;

  constructor() {
    super("when-drafts");
    this.version(1).stores({ drafts: "id" });
    this.drafts = this.table("drafts");
  }
}

let database: DraftDatabase | undefined;

function openDraftDatabase() {
  if (typeof window === "undefined") throw new Error("Drafts are available in the browser");
  return database ??= new DraftDatabase();
}

export async function listDrafts() {
  const stored = await openDraftDatabase().drafts.toArray();
  const drafts: DraftRecord[] = [];
  let unreadable = 0;
  for (const value of stored) {
    const result = readDraftRecord(value);
    if (result.status === "ready") drafts.push(result.record);
    else unreadable++;
  }
  drafts.sort((a, b) => b.updatedAt - a.updatedAt || a.id.localeCompare(b.id));
  return { drafts, unreadable };
}

export async function getDraft(id: string) {
  const value = await openDraftDatabase().drafts.get(id);
  return readDraftRecord(value);
}

export async function createDraft(content: DraftContent = blankDraft()) {
  const db = openDraftDatabase();
  const record = newDraftRecord(createDraftId(), Date.now(), content);
  await db.transaction("rw", db.drafts, () => db.drafts.add(record));
  return record;
}

export async function saveDraft(id: string, expectedRevision: number, content: DraftContent) {
  const db = openDraftDatabase();
  return db.transaction("rw", db.drafts, async () => {
    const value = await db.drafts.get(id);
    const result = reviseDraftRecord(value, expectedRevision, Date.now(), content);
    if (result.status === "saved") await db.drafts.put(result.record);
    return result;
  });
}
