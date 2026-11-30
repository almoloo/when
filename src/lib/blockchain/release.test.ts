import { keccak256, zeroAddress, type Address, type Hex } from "viem";
import { describe, expect, it, vi } from "vitest";

import { lasnaChainId, type WorkflowRelease } from "../../config/workflow-release";
import { createWorkflowPublicClient, workflowChain } from "./client";
import { verifySavingsVault, verifyWorkflowFactory } from "./release";

const { factoryCode, vaultCode } = vi.hoisted(() => ({
  factoryCode: "0x6001",
  vaultCode: "0x6002",
} as const));

vi.mock("./workflow-v1-artifacts", () => ({
  workflowFactoryRuntimeHash: keccak256(factoryCode),
  savingsVaultRuntimeHash: keccak256(vaultCode),
}));

const factory: Address = "0x0000000000000000000000000000000000000001";
const vault: Address = "0x0000000000000000000000000000000000000002";
const token: Address = "0x0000000000000000000000000000000000000003";
const release: WorkflowRelease = {
  factory,
  vaults: { 84532: { address: vault, eligibleTokens: [token] } },
};

function reader(chainId: number, code?: Hex) {
  return {
    getChainId: vi.fn().mockResolvedValue(chainId),
    getCode: vi.fn().mockResolvedValue(code),
  };
}

describe("Workflow V1 release", () => {
  it("uses the app RPC transport for configured testnets", () => {
    for (const chainId of [lasnaChainId, 84532, 1301] as const) {
      const client = createWorkflowPublicClient(chainId);
      expect(client.chain.id).toBe(chainId);
      expect(client.transport.url).toBe(`/api/rpc/${chainId}`);
      expect(client.ccipRead).toBe(false);
    }
    expect(workflowChain(lasnaChainId).contracts?.multicall3).toBeUndefined();
  });

  it("rejects missing, malformed or zero addresses before reading from RPC", async () => {
    const client = reader(lasnaChainId);
    await expect(verifyWorkflowFactory(client, { vaults: {} })).rejects.toThrow("No valid Workflow Factory");
    for (const address of [zeroAddress, "0x01"] as const) {
      await expect(verifyWorkflowFactory(client, { ...release, factory: address })).rejects.toThrow("No valid");
    }
    await expect(verifySavingsVault(client, 1301, token, release)).rejects.toThrow("No valid Savings Vault");
    expect(client.getChainId).not.toHaveBeenCalled();
    expect(client.getCode).not.toHaveBeenCalled();
  });

  it("verifies the factory chain and requires an exact runtime hash", async () => {
    const wrongChain = reader(84532, factoryCode);
    await expect(verifyWorkflowFactory(wrongChain, release)).rejects.toThrow("wrong chain");
    expect(wrongChain.getCode).not.toHaveBeenCalled();
    for (const code of [undefined, "0x", vaultCode] as const) {
      await expect(verifyWorkflowFactory(reader(lasnaChainId, code), release)).rejects.toThrow("pinned release");
    }
    const client = reader(lasnaChainId, factoryCode);
    await expect(verifyWorkflowFactory(client, release)).resolves.toBe(factory);
    expect(client.getCode).toHaveBeenCalledWith({ address: factory });
  });

  it("requires the pinned vault runtime and an eligible token on the requested chain", async () => {
    await expect(verifySavingsVault(reader(84532, factoryCode), 84532, token, release)).rejects.toThrow("pinned release");
    await expect(verifySavingsVault(reader(84532, vaultCode), 84532, factory, release)).rejects.toThrow("ineligible");
    await expect(verifySavingsVault(reader(84532, vaultCode), 84532, token, release)).resolves.toBe(vault);
  });
});
