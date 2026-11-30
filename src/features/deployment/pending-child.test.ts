import { encodeEventTopics, encodeFunctionData, zeroAddress, zeroHash } from "viem";
import { describe, expect, it, vi } from "vitest";

import { workflowFactoryAbi, workflowFactoryRuntimeHash } from "../../lib/blockchain/workflow-v1-artifacts";
import { creationCall, creationKey, verifyCreation, type PendingCreation } from "./pending-child";

const owner = "0x1111111111111111111111111111111111111111";
const factory = "0x2222222222222222222222222222222222222222";
const child = "0x3333333333333333333333333333333333333333";
const hash = `0x${"4".repeat(64)}` as const;
const configHash = `0x${"5".repeat(64)}` as const;

const intent: PendingCreation = {
  version: 1, draftId: "draft", key: creationKey("draft", owner), attemptId: "uuid",
  release: workflowFactoryRuntimeHash, chainId: 5318007, owner, factory,
  config: "0x1234", configHash, policyHash: zeroHash, destination: null, value: "60000000000000000",
  executorFunding: "0", assets: [], nonce: 7, operation: { state: "submitting" },
};
const args = { owner, workflow: child, configHash } as const;
const topics = encodeEventTopics({ abi: workflowFactoryAbi, eventName: "WorkflowCreated", args });
const data = "0x";

const tx = {
  hash, blockHash: zeroHash, from: owner, to: factory, nonce: 7, value: BigInt(intent.value),
  input: encodeFunctionData(creationCall(intent)),
};
const receipt = {
  transactionHash: hash, blockHash: zeroHash, blockNumber: 42n, status: "success", from: owner, to: factory,
  logs: [{ address: factory, topics, data }],
};

function workflowReads(entry: typeof child | typeof factory = child) {
  return {
    owner, configHash, policyHash: zeroHash, status: 0, executor: zeroAddress, workflowCount: 1n,
    workflowAt: entry,
  } as Record<string, unknown>;
}

function reader() {
  return {
    getChainId: vi.fn().mockResolvedValue(intent.chainId),
    getTransaction: vi.fn().mockResolvedValue(tx),
    getTransactionReceipt: vi.fn().mockResolvedValue(receipt),
    readContract: vi.fn().mockImplementation(async ({ functionName }) => workflowReads()[functionName]),
  };
}

describe("pending creation receipt recovery", () => {
  it("recovers an exact replacement with no saved hash and verifies the registry at the receipt block", async () => {
    const rpc = reader();
    await expect(verifyCreation(rpc, intent, hash)).resolves.toEqual({ state: "confirmed", hash, child, registryIndex: "0" });
    expect(rpc.readContract).toHaveBeenCalledWith(expect.objectContaining({
      address: factory, functionName: "workflowAt", args: [owner, 0n], blockNumber: 42n,
    }));
  });

  it("does not accept the same config hash from another nonce or an unrelated sender", async () => {
    const rpc = reader();
    for (const replacement of [{ ...tx, nonce: 8 }, { ...tx, from: child }, { ...tx, input: "0x" }]) {
      rpc.getTransaction.mockResolvedValueOnce(replacement);
      await expect(verifyCreation(rpc, intent, hash)).rejects.toThrow("does not match");
    }
    expect(rpc.readContract).not.toHaveBeenCalled();
  });

  it("requires the factory to emit the creation and the child to be registered and pending", async () => {
    const rpc = reader();
    rpc.getTransactionReceipt.mockResolvedValueOnce({ ...receipt, logs: [{ ...receipt.logs[0], address: child }] });
    await expect(verifyCreation(rpc, intent, hash)).rejects.toThrow("expected factory creation event");
    rpc.readContract.mockImplementation(async ({ functionName }) => workflowReads(factory)[functionName]);
    await expect(verifyCreation(rpc, intent, hash)).rejects.toThrow("factory registry");
  });

  it("accepts a matching revert or an exact wallet self-send cancellation as terminal", async () => {
    const rpc = reader();
    rpc.getTransactionReceipt.mockResolvedValueOnce({ ...receipt, status: "reverted", logs: [] });
    await expect(verifyCreation(rpc, intent, hash)).resolves.toEqual({ state: "reverted", hash });
    rpc.getTransaction.mockResolvedValueOnce({ ...tx, to: owner, value: 0n, input: "0x" });
    rpc.getTransactionReceipt.mockResolvedValueOnce({ ...receipt, to: owner, logs: [] });
    await expect(verifyCreation(rpc, intent, hash)).resolves.toEqual({ state: "cancelled", hash });
    expect(rpc.readContract).not.toHaveBeenCalled();
  });
});
