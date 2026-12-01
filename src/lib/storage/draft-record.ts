import { draftRecordSchema, type DraftContent, type DraftRecord } from "../workflow/draft-schema";

export type DraftRead =
  | { status: "ready"; record: DraftRecord }
  | { status: "missing" | "unsupported" };

export function createDraftId(): string {
  // getRandomValues is available on HTTP LAN origins where randomUUID is unavailable.
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join("-");
}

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
