import { decodeFunctionData, encodeFunctionData, encodeEventTopics, numberToHex, erc20Abi, zeroAddress, zeroHash } from "viem";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { testnets } from "../../config/chains";
import { actionExecutorAbi } from "../../lib/blockchain/workflow-v1-artifacts";
import { policyHash } from "../../lib/workflow/codec";
import { ValueKind, type Workflow } from "../../lib/workflow/schema";
import { readPublicFlow } from "./discovery";
import { exactAmount, ownerActionOptions, planOwnerAction, prepareReviewedOwnerAction, verifyOwnerReceipt, type OwnerCall, type OwnerOperation } from "./owner-actions";

vi.mock(import("./discovery"), async (original) => ({ ...await original(), readPublicFlow: vi.fn() }));

const owner = "0x1111111111111111111111111111111111111111";
const child = "0x2222222222222222222222222222222222222222";
const executor = "0x3333333333333333333333333333333333333333";
const token = "0x4444444444444444444444444444444444444444";
const factory = "0x5555555555555555555555555555555555555555";
const hash = `0x${"a".repeat(64)}` as const;

describe("reviewed owner network transition", () => {
  it.each([
    ["pause", 5318007], ["fundLasna", 5318007], ["disableExecutor", 84532],
    ["withdrawToken", 1301], ["revokeAllowance", 84532],
  ] as const)("checks %s on its reviewed chain %i", async (kind, chainId) => {
    const call: OwnerCall = { kind, chainId, target: executor, data: "0x1234", value: "0" };
    const quote = { call, fee: 10n };
    const order: string[] = [];
    await expect(prepareReviewedOwnerAction(quote, async () => { order.push("switch"); },
      () => true, async () => { order.push("refresh"); return quote; })).resolves.toEqual(quote);
    expect(order).toEqual(["switch", "refresh"]);
  });

  it("stops on switch rejection, stale review, changed transaction or higher fee", async () => {
    const call: OwnerCall = { kind: "withdrawToken", chainId: 84532, target: executor, data: "0x1234", value: "0", amount: "1", recipient: owner };
    const quote = { call, fee: 10n };
    const refresh = vi.fn().mockResolvedValue(quote);
    await expect(prepareReviewedOwnerAction(quote, async () => { throw new Error("declined"); }, () => true, refresh)).rejects.toThrow("declined");
    await expect(prepareReviewedOwnerAction(quote, async () => {}, () => false, refresh)).rejects.toThrow("changed");
    expect(refresh).not.toHaveBeenCalled();
    await expect(prepareReviewedOwnerAction(quote, async () => {}, () => true,
      async () => ({ call: { ...call, amount: "2" }, fee: 10n }))).rejects.toThrow("changed");
    await expect(prepareReviewedOwnerAction(quote, async () => {}, () => true,
      async () => ({ call, fee: 11n }))).rejects.toThrow("changed");
  });
});
const workflow: Workflow = {
  version: 1, destinationChainId: 84532,
  trigger: { id: 1, kind: "scheduled", cron: 10, interval: 10, start: 1_795_949_212 },
  steps: [{ id: 2, kind: "transfer", policy: 0, amount: {
    source: "literal", kind: ValueKind.amount, value: `0x${"0".repeat(63)}1`,
    asset: { chainId: 84532, token, decimals: 6 },
  } }],
  policies: [{ kind: "transfer", funding: "allowance", token, decimals: 6, target: child, maxPerRun: "1", maxTotal: "2" }],
};

type StrictFlow = Extract<Awaited<ReturnType<typeof readPublicFlow>>, { state: "found" }>;

function fixture(state: StrictFlow["view"]["state"] = "Active") {
  const flow: StrictFlow = {
    state: "found", factory, owner, address: child, workflow, configHash: zeroHash,
    view: { state, destination: 84532n, executor, requestedCount: 0n, lastRequestedAt: 0n },
    funding: {
      lasna: { chainId: 5318007, balance: 10n, reserves: 20n, debt: 0n },
    },
  };
  const stateByMethod: Record<string, unknown> = {
    owner, workflow: child, proxy: testnets[84532].service, configHash: zeroHash,
    policyHash: policyHash(workflow), enabled: true, decimals: 6, balanceOf: 15n, allowance: 2n, reserves: 20n, debt: 0n,
  };
  const reader = {
    getChainId: vi.fn().mockResolvedValue(84532), getBalance: vi.fn().mockResolvedValue(10n),
    getCode: vi.fn(), getBlockNumber: vi.fn(), getLogs: vi.fn(),
    readContract: vi.fn().mockImplementation(async ({ functionName }) => stateByMethod[functionName]),
  };
  return { flow, reader, stateByMethod, client: vi.fn(() => reader) };
}

beforeEach(() => vi.clearAllMocks());

describe("owner operations", () => {
  it("checks verified owner and lifecycle before allowing writes", async () => {
    const { flow, client, stateByMethod } = fixture();
    vi.mocked(readPublicFlow).mockResolvedValue(flow);
    await expect(planOwnerAction(client, { address: child }, executor, { kind: "pause", amount: "" })).rejects.toThrow("verified owner");
    await expect(planOwnerAction(client, { address: child }, owner, { kind: "pause", amount: "" })).resolves.toMatchObject({
      target: child, chainId: 5318007, value: "0",
    });
    expect(ownerActionOptions(flow)).not.toContain("withdrawLasna");
    flow.view.state = "Paused";
    stateByMethod.enabled = false;
    await expect(planOwnerAction(client, { address: child }, owner, { kind: "resume", amount: "" })).rejects.toThrow("before resuming");
    stateByMethod.enabled = true;
    await expect(planOwnerAction(client, { address: child }, owner, { kind: "resume", amount: "" })).resolves.toMatchObject({
      kind: "resume", target: child, chainId: 5318007,
    });
  });

  it("withdraws contract balances only, with disabled executor permission for recovery", async () => {
    const { flow, client, stateByMethod } = fixture("Pending");
    flow.view.executor = zeroAddress;
    vi.mocked(readPublicFlow).mockResolvedValue(flow);
    const source = { address: child, pendingExecutor: executor } as const;
    const enable = { kind: "enablePendingExecutor", amount: "" } as const;
    await expect(planOwnerAction(client, source, owner, enable)).rejects.toThrow("already enabled");
    await expect(planOwnerAction(client, source, owner, { kind: "withdrawLasna", amount: "0.000000000000000011" }))
      .rejects.toThrow("exceeds the Lasna contract balance");
    await expect(planOwnerAction(client, source, owner, { kind: "withdrawExecutor", amount: "0.000000000000000010" }))
      .rejects.toThrow("Disable the executor");
    stateByMethod.enabled = false;
    const enableCall = await planOwnerAction(client, source, owner, enable);
    expect(decodeFunctionData({ abi: actionExecutorAbi, data: enableCall.data })).toEqual({
      functionName: "setEnabled", args: [true],
    });
    flow.view.state = "Paused";
    await expect(planOwnerAction(client, source, owner, enable)).rejects.toThrow("unavailable");
    flow.view.state = "Pending";
    await expect(planOwnerAction(client, source, owner, { kind: "withdrawExecutor", amount: "0.000000000000000010" }))
      .resolves.toMatchObject({ target: executor, recipient: owner, amount: "10" });
    await expect(planOwnerAction(client, source, owner, { kind: "withdrawToken", amount: "0.00001", token }))
      .resolves.toMatchObject({ target: executor, recipient: owner, asset: token, amount: "10" });
  });

  it("revokes only the allowance of the verified executor and an eligible policy token", async () => {
    const { flow, client, stateByMethod } = fixture();
    vi.mocked(readPublicFlow).mockResolvedValue(flow);
    await expect(planOwnerAction(client, { address: child }, owner, { kind: "revokeAllowance", amount: "", token: child }))
      .rejects.toThrow("spending policy");
    const revoke = await planOwnerAction(client, { address: child }, owner, { kind: "revokeAllowance", amount: "", token });
    expect(decodeFunctionData({ abi: erc20Abi, data: revoke.data })).toEqual({ functionName: "approve", args: [executor, 0n] });
    stateByMethod.policyHash = hash;
    await expect(planOwnerAction(client, { address: child }, owner, { kind: "disableExecutor", amount: "" }))
      .rejects.toThrow("binding could not be verified");
  });

  it("verifies a revocation receipt and its zero-allowance readback", async () => {
    const { flow, reader, client, stateByMethod } = fixture();
    vi.mocked(readPublicFlow).mockResolvedValue(flow);
    const call = await planOwnerAction(client, { address: child }, owner, { kind: "revokeAllowance", amount: "", token });
    const operation: OwnerOperation = { ...call, version: 1, key: "", attemptId: "", owner, child, nonce: 8, state: "submitted" };
    const tx = { hash, from: owner, to: token, blockHash: zeroHash, nonce: 8, input: call.data, value: 0n };
    const rpc = {
      ...reader, getTransaction: vi.fn().mockResolvedValue(tx),
      getTransactionReceipt: vi.fn().mockResolvedValue({
        transactionHash: hash, from: owner, to: token, blockHash: zeroHash, blockNumber: 3n, status: "success",
      }),
    };
    await expect(verifyOwnerReceipt(rpc, operation, hash)).rejects.toThrow("still nonzero");
    stateByMethod.allowance = 0n;
    await expect(verifyOwnerReceipt(rpc, operation, hash)).resolves.toMatchObject({ state: "confirmed", hash });
    rpc.getTransaction.mockResolvedValueOnce({ ...tx, nonce: 9 });
    await expect(verifyOwnerReceipt(rpc, operation, hash)).rejects.toThrow("differs");
  });

  it("preserves exact units and rejects rounded or malformed amounts", () => {
    expect(exactAmount("0.000001", 6)).toBe(1n);
    for (const invalid of ["", "1e3", "0", "-1", "0.0000009"]) expect(() => exactAmount(invalid, 6)).toThrow();
  });

  it.each(["eip7702", "eip1559"])("recovers a saved %s relayed disable only with the matching event and readback", async (type) => {
    const { flow, client, reader, stateByMethod } = fixture();
    vi.mocked(readPublicFlow).mockResolvedValue(flow);
    const call = await planOwnerAction(client, { address: child }, owner, { kind: "disableExecutor", amount: "" });
    const operation: OwnerOperation = {
      ...call, version: 1, key: "", attemptId: "", owner, child, nonce: 8, state: "submitted", hash,
    };
    const relayer = "0x5555555555555555555555555555555555555555";
    const relayTarget = "0x6666666666666666666666666666666666666666";
    const tx = { hash, blockHash: zeroHash, type, chainId: 84532, from: relayer, to: relayTarget, nonce: 42 };
    const event = {
      address: executor,
      topics: encodeEventTopics({ abi: actionExecutorAbi, eventName: "PermissionChanged" }),
      data: zeroHash,
      removed: false,
    };
    const receipt = {
      transactionHash: hash, blockHash: zeroHash, blockNumber: 3n,
      from: relayer, to: relayTarget, status: "success", logs: [event],
    };
    const rpc = {
      ...reader, getTransaction: vi.fn().mockResolvedValue(tx), getTransactionReceipt: vi.fn().mockResolvedValue(receipt),
    };
    stateByMethod.enabled = false;
    await expect(verifyOwnerReceipt(rpc, operation, hash)).resolves.toMatchObject({ state: "confirmed", hash });
    rpc.getTransaction.mockResolvedValueOnce({ ...tx, chainId: 1301 });
    await expect(verifyOwnerReceipt(rpc, operation, hash)).rejects.toThrow("differs");
    await expect(verifyOwnerReceipt(rpc, { ...operation, hash: undefined }, hash)).rejects.toThrow("differs");
    await expect(verifyOwnerReceipt(rpc, { ...operation, kind: "withdrawExecutor" }, hash)).rejects.toThrow("differs");
    rpc.getTransactionReceipt.mockResolvedValueOnce({ ...receipt, status: "reverted" });
    await expect(verifyOwnerReceipt(rpc, operation, hash)).rejects.toThrow("differs");
    rpc.getTransactionReceipt.mockResolvedValueOnce({ ...receipt, logs: [{ ...event, address: token }] });
    await expect(verifyOwnerReceipt(rpc, operation, hash)).rejects.toThrow("does not show");
    stateByMethod.owner = relayer;
    await expect(verifyOwnerReceipt(rpc, operation, hash)).rejects.toThrow("binding or permission state");
    stateByMethod.owner = owner;
    stateByMethod.enabled = true;
    await expect(verifyOwnerReceipt(rpc, operation, hash)).rejects.toThrow("binding or permission state");

    const enable: OwnerOperation = {
      ...operation, kind: "enablePendingExecutor",
      data: encodeFunctionData({ abi: actionExecutorAbi, functionName: "setEnabled", args: [true] }),
    };
    await expect(verifyOwnerReceipt(rpc, enable, hash)).rejects.toThrow(type === "eip7702" ? "does not show" : "differs");
    rpc.getTransactionReceipt.mockResolvedValueOnce({
      ...receipt, logs: [{ ...event, data: numberToHex(1, { size: 32 }) }],
    });
    if (type === "eip7702") {
      await expect(verifyOwnerReceipt(rpc, enable, hash)).resolves.toMatchObject({ state: "confirmed", hash });
    } else {
      await expect(verifyOwnerReceipt(rpc, enable, hash)).rejects.toThrow("differs");
    }
  });
});
