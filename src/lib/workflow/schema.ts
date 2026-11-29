import { z } from "zod";

export const VERSION = 1;
export const MAX_BLOCKS = 24;
export const MAX_DEPTH = 3;
export const MAX_ACTIONS = 4;
export const MAX_POLICIES = 4;
export const MAX_CONFIG_BYTES = 16_384;
export const LASNA_CHAIN_ID = 5318007;

export const Opcode = {
  tokenReceived: 1,
  tokenSent: 2,
  tokenApproval: 3,
  scheduled: 4,
  contractEvent: 5,
  if: 6,
  compare: 7,
  cooldown: 8,
  getEventData: 9,
  calculate: 10,
  setVariable: 11,
  transfer: 12,
  deposit: 13,
  alert: 14,
  pause: 15,
} as const;

export const ValueKind = {
  uint: 1,
  address: 2,
  bool: 3,
  bytes32: 4,
  timestamp: 5,
  basisPoints: 6,
  amount: 7,
} as const;

const chain = z.union([z.literal(84532), z.literal(1301)]);
const word = z.string().regex(/^0x[0-9a-f]{64}$/).transform((value): `0x${string}` => `0x${value.slice(2)}`);
const address = z.string().regex(/^0x[0-9a-f]{40}$/i).transform((value): `0x${string}` => `0x${value.slice(2).toLowerCase()}`);
const nonzeroAddress = address.refine((value) => BigInt(value) !== 0n);
const u256 = z.string().regex(/^(0|[1-9][0-9]{0,77})$/, { abort: true }).refine((value) => BigInt(value) < 2n ** 256n);
const positive = u256.refine((value) => value !== "0");
const small = (min: number, max: number) => z.int().min(min).max(max);
const id = small(1, 65535);
const port = small(0, 7);
const zeroWord = `0x${"0".repeat(64)}`;
const eventField = z.strictObject({ kind: small(1, 4), indexed: z.boolean() });
export const assetSchema = z.strictObject({ chainId: chain, token: nonzeroAddress, decimals: small(0, 36) });

export const operandSchema = z.discriminatedUnion("source", [
  z.strictObject({ source: z.literal("output"), blockId: id, port }),
  z.strictObject({
    source: z.literal("literal"),
    kind: small(1, 7),
    value: word,
    asset: assetSchema.optional(),
  }).superRefine((literal, ctx) => {
    const value = BigInt(literal.value);
    const invalid = (literal.kind === ValueKind.amount) !== Boolean(literal.asset)
      || (literal.kind === ValueKind.address && value >= 2n ** 160n)
      || (literal.kind === ValueKind.bool && value > 1n)
      || (literal.kind === ValueKind.timestamp && value >= 2n ** 64n)
      || (literal.kind === ValueKind.basisPoints && value > 10_000n);
    if (invalid) ctx.addIssue({ code: "custom", message: "Invalid literal type, value or asset" });
  }),
]);

const tokenEvent = {
  chainId: chain,
  token: nonzeroAddress,
  decimals: small(0, 36),
  account: nonzeroAddress,
};

function block<const K extends keyof typeof Opcode, S extends z.ZodRawShape>(kind: K, params: S) {
  return z.strictObject({ id, kind: z.literal(kind), ...params });
}

export const triggerSchema = z.discriminatedUnion("kind", [
  block("tokenReceived", tokenEvent),
  block("tokenSent", tokenEvent),
  block("tokenApproval", { ...tokenEvent, spender: nonzeroAddress.nullable() }),
  block("scheduled", {
    start: small(1, Number.MAX_SAFE_INTEGER),
    interval: small(10, 2 ** 32 - 1),
    cron: z.union([z.literal(10), z.literal(100), z.literal(1000)]),
  }),
  block("contractEvent", {
    chainId: chain,
    emitter: nonzeroAddress,
    topic: word.refine((value) => value !== zeroWord),
    fields: z.array(eventField).max(8),
    filters: z.tuple([word.nullable(), word.nullable(), word.nullable()]),
  }),
]);

export const stepSchema = z.discriminatedUnion("kind", [
  block("if", { predicate: operandSchema, thenSize: small(1, MAX_BLOCKS), elseSize: small(0, MAX_BLOCKS) }),
  block("compare", { operator: small(0, 5), left: operandSchema, right: operandSchema }),
  block("cooldown", { seconds: small(1, 2 ** 32 - 1) }),
  block("getEventData", { port }),
  block("calculate", { operator: small(0, 4), left: operandSchema, right: operandSchema }),
  block("setVariable", { label: word.refine((value) => value !== zeroWord), value: operandSchema }),
  block("transfer", { policy: small(0, MAX_POLICIES - 1), amount: operandSchema }),
  block("deposit", { policy: small(0, MAX_POLICIES - 1), amount: operandSchema }),
  block("alert", { code: small(0, 2 ** 32 - 1), message: word, detail: operandSchema.nullable() }),
  block("pause", {}),
]);

const policy = z.strictObject({
  kind: z.enum(["transfer", "deposit"]),
  funding: z.enum(["allowance", "prefunded"]),
  token: nonzeroAddress,
  decimals: small(0, 36),
  target: nonzeroAddress,
  maxPerRun: positive,
  maxTotal: positive,
}).refine((value) => BigInt(value.maxPerRun) <= BigInt(value.maxTotal), "Per-run cap exceeds total cap");

export const workflowSchema = z.strictObject({
  version: z.literal(VERSION),
  trigger: triggerSchema,
  steps: z.array(stepSchema).min(1).max(MAX_BLOCKS - 1),
  destinationChainId: chain.nullable(),
  policies: z.array(policy).max(MAX_POLICIES),
});

export const draftSchema = z.strictObject({
  draftVersion: z.literal(1),
  content: z.json(),
});

export type Workflow = z.infer<typeof workflowSchema>;
export type Trigger = Workflow["trigger"];
export type Step = Workflow["steps"][number];
export type Operand = z.infer<typeof operandSchema>;
export type Asset = z.infer<typeof assetSchema>;
