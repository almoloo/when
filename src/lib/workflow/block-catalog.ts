import type { DraftOperand, DraftStep, DraftTrigger } from "./draft-schema";
import { sameType, type ValueType } from "./validate";
import { assetSchema, ValueKind, type Asset, type Opcode } from "./schema";

export type DraftBlock = DraftTrigger | DraftStep;

export const blockCatalog = {
  tokenReceived: { label: "Token Received", category: "Trigger" },
  tokenSent: { label: "Token Sent", category: "Trigger" },
  tokenApproval: { label: "Token Approval", category: "Trigger" },
  scheduled: { label: "Scheduled Trigger", category: "Trigger" },
  contractEvent: { label: "Contract Event", category: "Trigger" },
  if: { label: "If / Otherwise", category: "Logic" },
  compare: { label: "Compare Values", category: "Logic" },
  cooldown: { label: "Cooldown", category: "Logic" },
  getEventData: { label: "Get Event Data", category: "Data" },
  calculate: { label: "Calculate", category: "Data" },
  setVariable: { label: "Set Variable", category: "Data" },
  transfer: { label: "Transfer Token", category: "Action" },
  deposit: { label: "Deposit to Vault", category: "Action" },
  alert: { label: "Create Alert", category: "Action" },
  pause: { label: "Pause Automation", category: "Action" },
} as const satisfies Record<keyof typeof Opcode, { label: string; category: "Trigger" | "Logic" | "Data" | "Action" }>;

export const comparisons = ["Equals", "Does not equal", "Greater than", "At least", "Less than", "At most"] as const;
export const calculations = ["Add", "Subtract", "Multiply", "Divide", "Scale by basis points"] as const;

const valueLabels = new Map<number, string>([
  [ValueKind.uint, "Whole number"],
  [ValueKind.address, "Address"],
  [ValueKind.bool, "Boolean"],
  [ValueKind.bytes32, "32-byte value"],
  [ValueKind.timestamp, "Timestamp"],
  [ValueKind.basisPoints, "Basis points"],
  [ValueKind.amount, "Token amount"],
]);

export function valueLabel(kind: number | string | null | undefined) {
  return valueLabels.get(Number(kind));
}

export type DisplayOutput = { label: string; kind?: number; asset?: Asset };
export type BlockOutput = DisplayOutput & { source: string };
export type VisibleOutputs = ReadonlyMap<number, readonly BlockOutput[]>;

export function choiceIndex(value: string | null) {
  return value !== null && /^\d+$/.test(value) ? Number(value) : -1;
}

export function draftAsset({ chainId, token, decimals }: { chainId: string | null; token: string | null; decimals: string | null }) {
  const result = assetSchema.safeParse({ chainId: choiceIndex(chainId), token, decimals: choiceIndex(decimals) });
  return result.success ? result.data : undefined;
}

export function triggerOutputs(trigger: DraftTrigger | null): DisplayOutput[] {
  if (!trigger) return [];
  switch (trigger.kind) {
    case "scheduled":
      return [
        { label: "Reaction timestamp", kind: ValueKind.timestamp },
        { label: "Tick block", kind: ValueKind.uint },
      ];
    case "contractEvent":
      return trigger.fields.map(({ kind }, index) => ({
        label: `Event field ${index + 1}`,
        kind: valueLabel(kind) ? Number(kind) : undefined,
      }));
    case "tokenApproval":
      return [
        { label: "Owner", kind: ValueKind.address },
        { label: "Spender", kind: ValueKind.address },
        { label: "Amount", kind: ValueKind.amount, asset: draftAsset(trigger) },
      ];
    default:
      return [
        { label: "From", kind: ValueKind.address },
        { label: "To", kind: ValueKind.address },
        { label: "Amount", kind: ValueKind.amount, asset: draftAsset(trigger) },
      ];
  }
}

export function operandType(operand: DraftOperand | null, visible: VisibleOutputs) {
  if (operand?.source === "literal") return { kind: operand.kind, asset: operand.asset ? draftAsset(operand.asset) : undefined };
  if (operand?.source === "output") {
    const output = visible.get(operand.blockId)?.[operand.port];
    if (output?.kind !== undefined) return { kind: output.kind, asset: output.asset };
  }
}

export function matchesOperandType(type: ValueType | undefined, kinds?: readonly number[], expected?: ValueType) {
  if (!type || (kinds && !kinds.includes(type.kind))) return false;
  if (type.kind === ValueKind.amount && !type.asset) return false;
  return !expected || sameType(type, expected);
}

export function availableOutputs(visible: VisibleOutputs, kinds?: readonly number[], expected?: ValueType) {
  return [...visible].flatMap(([blockId, outputs]) => outputs.flatMap((output, port) =>
    output.kind !== undefined && matchesOperandType({ kind: output.kind, asset: output.asset }, kinds, expected)
      ? [{ blockId, port, output }]
      : [],
  ));
}

export function stepOutputs(step: DraftStep, event: readonly DisplayOutput[], visible: VisibleOutputs): DisplayOutput[] {
  switch (step.kind) {
    case "compare":
      return [{ label: "Result", kind: ValueKind.bool }];
    case "getEventData": {
      const output = event[choiceIndex(step.port)];
      return output ? [output] : [];
    }
    case "calculate":
      return [{ label: "Result", ...operandType(step.left, visible) }];
    case "setVariable":
      return [{ label: "Value", ...operandType(step.value, visible) }];
    default:
      return [];
  }
}
