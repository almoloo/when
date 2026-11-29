import { describe, expect, it } from "vitest";
import { availableOutputs, operandType, stepOutputs, triggerOutputs, type VisibleOutputs } from "./block-catalog";
import { compileDraft, draftLiteralError } from "./draft";
import { blankDraft, type DraftStep, type DraftTrigger } from "./draft-schema";
import { ValueKind, type Asset } from "./schema";
import { binaryLeftKinds, binaryRightType } from "./validate";

const token = "0xaabb000000000000000000000000000000000001";
const account = "0xaabb000000000000000000000000000000000002";
const trigger = { id: 1, kind: "tokenSent", chainId: "84532", token, account, decimals: "6" } satisfies DraftTrigger;
const literal = (kind: number, value: string) => ({ source: "literal" as const, kind, value });
const ref = (blockId: number, port: number) => ({ source: "output" as const, blockId, port });

describe("Typed editor operands", () => {
  it("preserves exact asset identity through event fields, variables and calculations", () => {
    const event = triggerOutputs(trigger);
    const asset: Asset = { chainId: 84532, token, decimals: 6 };
    expect(event[2]).toMatchObject({ kind: ValueKind.amount, asset });

    const scope: VisibleOutputs = new Map([
      [2, [{ ...event[2], source: "Same token" }]],
      [3, [{ ...event[2], asset: { ...asset, chainId: 1301 }, source: "Different chain" }]],
      [4, [{ ...event[2], asset: { ...asset, token: account }, source: "Different token" }]],
      [5, [{ ...event[2], asset: { ...asset, decimals: 18 }, source: "Different units" }]],
    ]);
    const left = operandType(ref(2, 0), scope);
    expect(availableOutputs(scope, undefined, binaryRightType("compare", 2, left)).map(({ blockId }) => blockId)).toEqual([2]);
    expect(availableOutputs(scope, binaryLeftKinds("calculate", 4)).map(({ blockId }) => blockId)).toEqual([2, 3, 4, 5]);
    expect(availableOutputs(scope, undefined, binaryRightType("calculate", 4, left))).toEqual([]);
    expect(stepOutputs({ id: 6, kind: "getEventData", port: "2" }, event, scope)[0]).toMatchObject({ asset });
    expect(stepOutputs({ id: 6, kind: "setVariable", label: "Amount", value: ref(2, 0) }, event, scope)[0]).toMatchObject({ asset });
    expect(stepOutputs({ id: 6, kind: "calculate", operator: "4", left: ref(2, 0), right: literal(ValueKind.basisPoints, "2500") }, event, scope)[0]).toMatchObject({ asset });
  });

  it("compiles every comparison and calculation operator with its expected input types", () => {
    const compare: DraftStep[] = Array.from({ length: 6 }, (_, operator) => ({
      id: 2 + operator, kind: "compare", operator: String(operator),
      left: literal(ValueKind.uint, "2"), right: literal(ValueKind.uint, "1"),
    }));
    const calculate: DraftStep[] = Array.from({ length: 5 }, (_, operator) => ({
      id: 8 + operator, kind: "calculate", operator: String(operator),
      left: ref(1, 2),
      right: operator < 2
        ? { ...literal(ValueKind.amount, "1.000001"), asset: { chainId: "84532", token, decimals: "6" } }
        : literal(operator === 4 ? ValueKind.basisPoints : ValueKind.uint, operator === 4 ? "2500" : "2"),
    }));
    expect(compileDraft({ ...blankDraft(), trigger, steps: [...compare, ...calculate, { id: 13, kind: "pause" }] })).toMatchObject({ ok: true });
    expect(binaryLeftKinds("compare", 2)).not.toContain(ValueKind.address);
    expect(binaryLeftKinds("calculate", 2)).not.toContain(ValueKind.basisPoints);
    expect(binaryRightType("calculate", 4, undefined)).toEqual({ kind: ValueKind.basisPoints });
  });

  it("rejects malformed literals without rounding or coercion", () => {
    expect(draftLiteralError(literal(ValueKind.basisPoints, "10001"))).toMatch(/10,000/);
    expect(draftLiteralError(literal(ValueKind.basisPoints, "0.5"))).toMatch(/whole number/);
    expect(draftLiteralError(literal(ValueKind.timestamp, "18446744073709551616"))).toMatch(/uint64/);
    expect(draftLiteralError({
      ...literal(ValueKind.amount, "0.0000001"), asset: { chainId: "84532", token, decimals: "6" },
    })).toMatch(/at most 6 decimal places/);
  });
});
