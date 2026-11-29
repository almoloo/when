import { z } from "zod";
import { draftSchema, MAX_BLOCKS, MAX_DEPTH, MAX_POLICIES, type Opcode } from "./schema";

const input = z.string().nullable();
const id = z.int().min(1).max(65_535);
const asset = z.strictObject({ chainId: input, token: input, decimals: input });
const operand = z.discriminatedUnion("source", [
  z.strictObject({ source: z.literal("output"), blockId: id, port: z.int().min(0).max(7) }),
  z.strictObject({
    source: z.literal("literal"),
    kind: z.int().min(1).max(7),
    value: input,
    asset: asset.optional(),
  }),
]).nullable();

function node<const K extends keyof typeof Opcode, S extends z.ZodRawShape>(kind: K, fields: S) {
  return z.strictObject({ id, kind: z.literal(kind), ...fields });
}

const tokenEvent = { chainId: input, token: input, decimals: input, account: input };
const trigger = z.discriminatedUnion("kind", [
  node("tokenReceived", tokenEvent),
  node("tokenSent", tokenEvent),
  node("tokenApproval", { ...tokenEvent, spender: input }),
  node("scheduled", { start: input, interval: input, cron: input }),
  node("contractEvent", {
    chainId: input,
    emitter: input,
    topic: input,
    fields: z.array(z.strictObject({ kind: input, indexed: z.boolean() })).max(8),
    filters: z.tuple([input, input, input]),
  }),
]);

const binary = { operator: input, left: operand, right: operand };
const spend = { policy: input, amount: operand };
const step = z.discriminatedUnion("kind", [
  node("compare", binary),
  node("calculate", binary),
  node("cooldown", { seconds: input }),
  node("getEventData", { port: input }),
  node("setVariable", { label: input, value: operand }),
  node("transfer", spend),
  node("deposit", spend),
  node("alert", { code: input, message: input, detail: operand }),
  node("pause", {}),
]);

export type DraftStep = z.infer<typeof step> | {
  id: number;
  kind: "if";
  predicate: z.infer<typeof operand>;
  then: DraftStep[];
  otherwise: DraftStep[];
};

function branch(depth: number): z.ZodType<DraftStep[]> {
  if (depth === MAX_DEPTH) return z.array(step).max(MAX_BLOCKS - 1);
  const children = branch(depth + 1);
  const conditional = node("if", { predicate: operand, then: children, otherwise: children });
  return z.array(z.discriminatedUnion("kind", [...step.options, conditional])).max(MAX_BLOCKS - 1);
}

const policy = z.strictObject({
  kind: z.enum(["transfer", "deposit"]),
  funding: z.enum(["allowance", "prefunded"]).nullable(),
  token: input,
  decimals: input,
  target: input,
  maxPerRun: input,
  maxTotal: input,
});

export const draftContentSchema = z.strictObject({
  title: z.string(),
  trigger: trigger.nullable(),
  steps: branch(0),
  destinationChainId: input,
  policies: z.array(policy).max(MAX_POLICIES),
});

export const draftRecordSchema = draftSchema.extend({
  id: z.uuid(),
  createdAt: z.int().nonnegative(),
  updatedAt: z.int().nonnegative(),
  revision: z.int().positive(),
  content: draftContentSchema,
});

export type DraftContent = z.infer<typeof draftContentSchema>;
export type DraftRecord = z.infer<typeof draftRecordSchema>;
export type DraftOperand = NonNullable<z.infer<typeof operand>>;
export type DraftTrigger = z.infer<typeof trigger>;

export function blankDraft(): DraftContent {
  return { title: "Untitled Flow", trigger: null, steps: [], destinationChainId: null, policies: [] };
}
