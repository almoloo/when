import { draftRecordSchema, type DraftContent, type DraftRecord } from "../workflow/draft-schema";

export type DraftRead =
  | { status: "ready"; record: DraftRecord }
  | { status: "missing" | "unsupported" };

export function readDraftRecord(value: unknown): DraftRead {
  if (value === undefined) return { status: "missing" };
  const result = draftRecordSchema.safeParse(value);
  return result.success ? { status: "ready", record: result.data } : { status: "unsupported" };
}

export function newDraftRecord(id: string, now: number, content: DraftContent): DraftRecord {
  return draftRecordSchema.parse({ id, createdAt: now, updatedAt: now, revision: 1, draftVersion: 1, content });
}

export function reviseDraftRecord(value: unknown, expectedRevision: number, now: number, content: DraftContent) {
  const read = readDraftRecord(value);
  if (read.status !== "ready") return read;
  if (read.record.revision !== expectedRevision) return { status: "conflict" } as const;
  return {
    status: "saved",
    record: draftRecordSchema.parse({
      ...read.record,
      updatedAt: Math.max(now, read.record.updatedAt),
      revision: read.record.revision + 1,
      content,
    }),
  } as const;
}
