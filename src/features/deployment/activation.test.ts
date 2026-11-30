import { encodeEventTopics, keccak256, numberToHex, parseEther, stringToHex, toHex, zeroAddress, zeroHash } from "viem";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { testnets } from "../../config/chains";
import { verifyWorkflowFactory } from "../../lib/blockchain/release";
import { workflowAbi, workflowFactoryRuntimeHash } from "../../lib/blockchain/workflow-v1-artifacts";
import { ValueKind, type Workflow } from "../../lib/workflow/schema";
import { nextActivationStep, verifyActivationOperation, type ActivationOperation } from "./activation";
import { verifyCreation, type PendingCreation } from "./pending-child";
import { deploymentIntent } from "./plan";

vi.mock("../../lib/blockchain/release", () => ({
  verifyWorkflowFactory: vi.fn(),
  verifySavingsVault: vi.fn(),
}));
vi.mock("./pending-child", () => ({ verifyCreation: vi.fn() }));

const owner = "0x1111111111111111111111111111111111111111";
const factory = "0x2222222222222222222222222222222222222222";
const child = "0x3333333333333333333333333333333333333333";
const executor = "0x4444444444444444444444444444444444444444";
const token = "0x5555555555555555555555555555555555555555";
const recipient = "0x6666666666666666666666666666666666666666";
const hash = keccak256("0x1234");

const local: Workflow = {
  version: 1, destinationChainId: null, policies: [],
  trigger: { id: 1, kind: "scheduled", cron: 10, interval: 10, start: 1795949212 },
  steps: [{ id: 2, kind: "pause" }],
};

const transfer: Workflow = {
  ...local, destinationChainId: 84532,
  steps: [{ id: 2, kind: "transfer", policy: 0, amount: {
    source: "literal", kind: ValueKind.amount, value: toHex(1n, { size: 32 }),
    asset: { chainId: 84532, token, decimals: 6 },
  } }],
  policies: [{ kind: "transfer", funding: "prefunded", token, decimals: 6, target: recipient, maxPerRun: "5", maxTotal: "10" }],
};

function creation(workflow = local): PendingCreation {
  const intent = deploymentIntent(workflow, owner);
  return {
    version: 1, draftId: "draft", key: "draft:owner", attemptId: "id", release: workflowFactoryRuntimeHash,
    chainId: 5318007, factory, owner, config: intent.config, configHash: intent.configHash, policyHash: intent.policyHash,
    destination: intent.destination, value: intent.lasnaFunding.toString(), executorFunding: intent.executorFunding.toString(),
    nonce: 8, assets: [], operation: { state: "confirmed", hash, child },
  };
}

function clients(record: PendingCreation) {
  const lasna = {
    getChainId: vi.fn().mockResolvedValue(5318007),
    getCode: vi.fn().mockResolvedValue("0x6001"),
    getBalance: vi.fn().mockResolvedValue(parseEther("0.06")),
    getTransaction: vi.fn(),
    getTransactionReceipt: vi.fn(),
    readContract: vi.fn().mockImplementation(async ({ functionName }) => {
      const reads: Record<string, unknown> = { status: 0, executor: zeroAddress, reserves: 0n, debt: 0n };
      return reads[functionName];
    }),
  };
  const base = {
    ...lasna,
    getChainId: vi.fn().mockResolvedValue(84532),
    getBalance: vi.fn().mockResolvedValue(parseEther("0.0001")),
    readContract: vi.fn(),
  };
  const destinationReads: Record<string, unknown> = {
    owner, workflow: child, proxy: testnets[84532].service, configHash: record.configHash,
    policyHash: record.policyHash, vault: zeroAddress, enabled: true, oneShotRequired: false,
    reserves: 0n, debt: 0n, decimals: 6, allowance: 0n,
  };
  base.readContract.mockImplementation(async ({ functionName, args }) => (
    functionName === "balanceOf" ? (args[0] === executor ? 0n : 1_000n) : destinationReads[functionName]
  ));
  return { lasna, base, destinationReads, client: vi.fn((chain: number) => chain === 5318007 ? lasna : base) };
}

beforeEach(() => {
  vi.mocked(verifyWorkflowFactory).mockResolvedValue(factory);
  vi.mocked(verifyCreation).mockResolvedValue({ state: "confirmed", hash, child });
});

describe("funding and activation", () => {
  it("clears Lasna debt and tops up the buffer before a local-only activation", async () => {
    const record = creation();
    const { client, lasna } = clients(record);
    lasna.readContract.mockResolvedValueOnce(0).mockResolvedValueOnce(zeroAddress)
      .mockResolvedValueOnce(0n).mockResolvedValueOnce(2n);
    await expect(nextActivationStep(record, client)).resolves.toMatchObject({
      kind: "lasnaFunding", chainId: 5318007, value: "2", target: child,
    });
    await expect(nextActivationStep(record, client)).resolves.toMatchObject({
      kind: "activate", to: child, target: zeroAddress, chainId: 5318007,
    });
    expect(client.mock.calls.every(([chain]) => chain === 5318007)).toBe(true);
  });

  it("requires the confirmed executor, then prefunds only the missing token amount", async () => {
    const record = creation(transfer);
    const { client, destinationReads } = clients(record);
    const step = await nextActivationStep(record, client);
    expect(step).toMatchObject({ kind: "deployExecutor", chainId: 84532, value: "100000000000000" });
    record.activation = { revision: 1, operations: [{ ...step, nonce: 2, state: "confirmed", executor }] };
    await expect(nextActivationStep(record, client)).resolves.toMatchObject({
      kind: "prefund", to: token, target: executor, amount: "10",
    });
    destinationReads.policyHash = zeroHash;
    await expect(nextActivationStep(record, client)).rejects.toThrow("executor bindings differ");
  });

  it("quotes an exact allowance to the authenticated executor", async () => {
    const record = creation({ ...transfer, policies: [{ ...transfer.policies[0], funding: "allowance" }] });
    const { client, destinationReads } = clients(record);
    const step = await nextActivationStep(record, client);
    record.activation = { revision: 1, operations: [{ ...step, nonce: 2, state: "confirmed", executor }] };
    await expect(nextActivationStep(record, client)).resolves.toMatchObject({
      kind: "allowance", to: token, target: executor, amount: "10",
    });
    destinationReads.allowance = 10n;
    await expect(nextActivationStep(record, client)).resolves.toMatchObject({ kind: "activate", target: executor });
  });

  it("verifies activation by calldata, receipt, Active status, executor and subscription evidence", async () => {
    const record = creation();
    const { client, lasna } = clients(record);
    const step = await nextActivationStep(record, client);
    const operation: ActivationOperation = { ...step, nonce: 13, state: "submitting" };
    lasna.getTransaction.mockResolvedValue({ hash, blockHash: zeroHash, from: owner, to: child, nonce: 13, input: step.data, value: 0n });
    const lifecycle = encodeEventTopics({
      abi: workflowAbi, eventName: "LifecycleChanged", args: { executor: zeroAddress },
    });
    lasna.getTransactionReceipt.mockResolvedValue({
      transactionHash: hash, blockHash: zeroHash, blockNumber: 42n, from: owner, to: child, status: "success",
      logs: [
        { address: child, topics: lifecycle, data: numberToHex(1, { size: 32 }) },
        { address: testnets[5318007].service, topics: [
          keccak256(stringToHex("Subscribe(address,uint256,address,uint256,uint256,uint256,uint256)")),
          numberToHex(BigInt(child), { size: 32 }),
        ], data: "0x" },
      ],
    });
    await expect(verifyActivationOperation(record, operation, hash, lasna)).rejects.toThrow("did not verify activation");
    lasna.readContract.mockResolvedValueOnce(1).mockResolvedValueOnce(zeroAddress);
    await expect(verifyActivationOperation(record, operation, hash, lasna)).resolves.toMatchObject({
      state: "confirmed", hash, subscriptionReceipt: true,
    });
    lasna.getTransaction.mockResolvedValueOnce({ hash, blockHash: zeroHash, from: owner, to: child, nonce: 14 });
    await expect(verifyActivationOperation(record, operation, hash, lasna)).rejects.toThrow("does not belong");
  });
});
