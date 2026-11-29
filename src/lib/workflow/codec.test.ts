import { keccak256, stringToHex, toHex, zeroHash } from "viem";
import { describe, expect, it } from "vitest";
import pendingFixture from "../../../contracts/test/fixtures/pending-workflow-v1.json";
import fixture from "../../../contracts/test/fixtures/workflow-v1.json";
import { encodeCallback, executionId } from "./callback";
import { decodeWorkflow, encodeWorkflow, encodeWorkflowForDeployment, policyHash } from "./codec";
import { Opcode, ValueKind, type Operand, type Step, type Trigger, type Workflow } from "./schema";
import { validateWorkflow } from "./validate";

const token = "0x1111111111111111111111111111111111111111";
const wallet = "0x2222222222222222222222222222222222222222";
const target = "0x3333333333333333333333333333333333333333";
const asset = { chainId: 84532, token, decimals: 6 } as const;
const reference = (blockId: number, port = 0): Operand => ({ source: "output", blockId, port });
const literal = (kind: number, value: bigint): Operand => ({
  source: "literal",
  kind,
  value: toHex(value, { size: 32 }),
  ...(kind === ValueKind.amount ? { asset } : {}),
});
const alert: Step = { id: 30, kind: "alert", code: 7, message: stringToHex("Below threshold", { size: 32 }), detail: null };
const golden: Workflow = {
  version: 1,
  destinationChainId: 84532,
  trigger: { id: 9, kind: "tokenReceived", chainId: 84532, token, decimals: 6, account: wallet },
  steps: [
    { id: 11, kind: "compare", operator: 4, left: reference(9, 2), right: literal(ValueKind.amount, 100n) },
    { id: 15, kind: "if", predicate: reference(11), thenSize: 2, elseSize: 1 },
    { id: 24, kind: "calculate", operator: 4, left: reference(9, 2), right: literal(ValueKind.basisPoints, 500n) },
    { id: 25, kind: "deposit", policy: 0, amount: reference(24) },
    alert,
    { id: 31, kind: "pause" },
  ],
  policies: [{ kind: "deposit", funding: "allowance", token, decimals: 6, target, maxPerRun: "5000", maxTotal: "20000" }],
};

describe("Workflow V1 wire format", () => {
  it("matches the config stored by the pending factory child", () => {
    const config = encodeWorkflow(pendingFixture.workflow);
    expect(config).toBe(pendingFixture.config);
    expect(keccak256(config)).toBe(pendingFixture.configHash);
    expect(policyHash(pendingFixture.workflow)).toBe(pendingFixture.policyHash);
  });

  it("matches the shared config, identity and callback vectors", () => {
    const config = encodeWorkflow(golden);
    expect(config).toBe(fixture.config);
    expect(decodeWorkflow(config)).toEqual(golden);
    const hash = keccak256(config);
    expect(hash).toBe(fixture.configHash);
    expect(policyHash(golden)).toBe(fixture.policyHash);
    const id = executionId(wallet, 84532n, toHex(99n, { size: 32 }), 4n);
    expect(id).toBe(fixture.executionId);
    expect(encodeCallback(id, hash, true, [{
      opcode: Opcode.deposit, policy: 0, amount: 5n, alertCode: 0, message: zeroHash, detailKind: 0, detail: zeroHash,
    }])).toBe(fixture.callback);
  });

  it("round-trips remaining trigger shapes and data outputs", () => {
    const triggers: Trigger[] = [
      { id: 1, kind: "tokenSent", ...asset, account: wallet },
      { id: 1, kind: "tokenApproval", ...asset, account: wallet, spender: null },
      { id: 1, kind: "scheduled", start: 1_795_905_028, interval: 3_600, cron: 100 },
      {
        id: 1, kind: "contractEvent", chainId: 1301, emitter: target,
        topic: stringToHex("event", { size: 32 }), fields: [{ kind: ValueKind.uint, indexed: true }],
        filters: [zeroHash, null, null],
      },
    ];
    for (const trigger of triggers) {
      const config: Workflow = {
        version: 1, destinationChainId: 1301, trigger, policies: [],
        steps: [
          { id: 2, kind: "getEventData", port: 0 },
          { id: 3, kind: "setVariable", label: stringToHex("first", { size: 32 }), value: reference(2) },
          { id: 4, kind: "cooldown", seconds: 60 },
          { ...alert, detail: reference(3) },
        ],
      };
      expect(decodeWorkflow(encodeWorkflow(config))).toEqual(config);
    }
  });

  it("round-trips a cross-chain transfer with a fixed payout", () => {
    const config: Workflow = {
      ...golden,
      destinationChainId: 1301,
      steps: [{
        id: 4, kind: "transfer", policy: 0,
        amount: { source: "literal", kind: ValueKind.amount, value: toHex(42n, { size: 32 }), asset: { ...asset, chainId: 1301 } },
      }],
      policies: [{ ...golden.policies[0], kind: "transfer", funding: "prefunded" }],
    };
    expect(decodeWorkflow(encodeWorkflow(config))).toEqual(config);
  });

  it("checks verified routes before returning bytes for deployment", () => {
    const origin: Trigger = { id: 9, kind: "tokenReceived", ...asset, chainId: 1301, account: wallet };
    const scheduled: Trigger = { id: 9, kind: "scheduled", start: 1_795_905_028, interval: 60, cron: 10 };
    const config: Workflow = { ...golden, steps: [alert], policies: [] };
    const unichainOrigin = { ...config, trigger: origin };
    const unichainSchedule = { ...config, trigger: scheduled, destinationChainId: 1301 };
    expect(() => encodeWorkflowForDeployment(unichainOrigin, wallet)).toThrow(/unsupported/);
    expect(() => encodeWorkflowForDeployment(unichainSchedule, wallet)).toThrow(/unsupported/);
    expect(decodeWorkflow(encodeWorkflow(unichainOrigin))).toEqual(unichainOrigin);
    expect(encodeWorkflowForDeployment({ ...config, trigger: scheduled }, wallet))
      .toBe(encodeWorkflow({ ...config, trigger: scheduled }));
    const localOnly = { ...config, trigger: scheduled, destinationChainId: null, steps: [{ id: 2, kind: "pause" }] };
    expect(encodeWorkflowForDeployment(localOnly, wallet)).toBe(encodeWorkflow(localOnly));
    expect(encodeWorkflowForDeployment(golden, wallet)).toBe(fixture.config);
  });

  it("rejects owner-funded self-transfers during deployment preflight", () => {
    const config: Workflow = {
      ...golden,
      steps: [{ id: 4, kind: "transfer", policy: 0, amount: reference(9, 2) }],
      policies: [{ ...golden.policies[0], kind: "transfer", target: wallet }],
    };
    expect(() => encodeWorkflowForDeployment(config, wallet)).toThrow(/cannot pay its owner/);
    const prefunded: Workflow = { ...config, policies: [{ ...config.policies[0], funding: "prefunded" }] };
    expect(encodeWorkflowForDeployment(prefunded, wallet)).toBe(encodeWorkflow(prefunded));
  });

  it("rejects a branch reference from outside that branch", () => {
    const steps = golden.steps.map((step) => step.kind === "alert" ? { ...step, detail: reference(24) } : step);
    expect(() => validateWorkflow({ ...golden, steps })).toThrow(/out of scope/);
  });

  it("rejects invalid uint256, wrong units and unsupported versions", () => {
    expect(() => validateWorkflow({ ...golden, version: 2 })).toThrow(/version/);
    expect(() => validateWorkflow({ ...golden, policies: [{ ...golden.policies[0], maxTotal: "abc" }] })).toThrow(/maxTotal/);
    expect(() => validateWorkflow({ ...golden, destinationChainId: 1301 })).toThrow(/wrong token or units/);
  });

  it("rejects malformed or noncanonical bytes", () => {
    expect(() => decodeWorkflow("0x1234")).toThrow(/ABI/);
    expect(() => decodeWorkflow(`${encodeWorkflow(golden)}00`)).toThrow(/Noncanonical/);
  });
});
