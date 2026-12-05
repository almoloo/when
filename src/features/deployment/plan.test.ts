import { parseEther, toHex, zeroHash, type Address } from "viem";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { verifySavingsVault, verifyWorkflowFactory } from "../../lib/blockchain/release";
import { ValueKind, type Step, type Workflow } from "../../lib/workflow/schema";
import { deploymentIntent, InsufficientNativeBalanceError, reviewDeployment } from "./plan";

vi.mock("../../lib/blockchain/release", () => ({
  verifyWorkflowFactory: vi.fn(),
  verifySavingsVault: vi.fn(),
}));

const owner = "0x2222222222222222222222222222222222222222";
const token = "0x1111111111111111111111111111111111111111";
const target = "0x3333333333333333333333333333333333333333";
const factory = "0x4444444444444444444444444444444444444444";
const child = "0x5555555555555555555555555555555555555555";
const scheduled: Workflow = {
  version: 1, destinationChainId: null, policies: [],
  trigger: { id: 1, kind: "scheduled", cron: 10, interval: 10, start: 1795949212 },
  steps: [{ id: 2, kind: "pause" }],
};
const alert: Workflow = {
  ...scheduled,
  destinationChainId: 84532,
  steps: [{ id: 2, kind: "alert", code: 7, message: zeroHash, detail: null }],
};
const transfer: Workflow = {
  ...scheduled,
  destinationChainId: 1301,
  trigger: { id: 1, kind: "tokenReceived", chainId: 84532, token, decimals: 6, account: owner },
  steps: [{ id: 2, kind: "transfer", policy: 0, amount: {
    source: "literal", kind: ValueKind.amount, value: toHex(1n, { size: 32 }),
    asset: { chainId: 1301, token, decimals: 6 },
  } }],
  policies: [{ kind: "transfer", token, decimals: 6, target, funding: "prefunded", maxPerRun: "10", maxTotal: "20" }],
};

function reader(chainId: number) {
  return {
    getChainId: vi.fn().mockResolvedValue(chainId),
    getCode: vi.fn().mockResolvedValue("0x1234"),
    getBalance: vi.fn().mockResolvedValue(parseEther("1")),
    getGasPrice: vi.fn().mockResolvedValue(2n),
    estimateGas: vi.fn().mockResolvedValue(1_500_000n),
    estimateContractGas: vi.fn().mockResolvedValue(2_500_000n),
    simulateContract: vi.fn().mockResolvedValue({ result: child }),
    readContract: vi.fn().mockImplementation(async ({ functionName }) => functionName === "decimals" ? 6 : 200n),
  };
}

function clients() {
  const readers = { 5318007: reader(5318007), 84532: reader(84532), 1301: reader(1301) };
  return { readers, client: vi.fn((id: keyof typeof readers) => readers[id]) };
}

beforeEach(() => {
  vi.mocked(verifyWorkflowFactory).mockResolvedValue(factory);
  vi.mocked(verifySavingsVault).mockResolvedValue(target);
});

describe("deployment review", () => {
  it("groups exact allowance and prefund by token while keeping native fee funding separate", () => {
    const first = transfer.steps[0] as Extract<Step, { kind: "transfer" }>;
    const workflow: Workflow = {
      ...transfer,
      steps: [first, { ...first, id: 3, policy: 1 }],
      policies: [...transfer.policies, { ...transfer.policies[0], funding: "allowance", maxTotal: "30" }],
    };
    const plan = deploymentIntent(workflow, owner);
    expect(plan.assets).toEqual([{ token, decimals: 6, allowance: 30n, prefund: 20n }]);
    expect(plan.lasnaFunding).toBe(parseEther("0.06"));
    expect(plan.executorFunding).toBe(parseEther("0.0001"));
  });

  it("skips destination checks for local workflows and estimates both deployments for an alert", async () => {
    const { client, readers } = clients();
    const local = await reviewDeployment(scheduled, owner, client);
    expect(local.destinationQuote).toBeNull();
    expect(client.mock.calls).toEqual([[5318007]]);
    const quotedAlert = await reviewDeployment(alert, owner, client);
    expect(quotedAlert.destinationQuote?.estimatedGasFee).toBe(3_000_000n);
    expect(readers[5318007].estimateContractGas).toHaveBeenCalledWith(expect.objectContaining({
      address: factory, account: owner, value: parseEther("0.06"),
    }));
    expect(readers[84532].estimateGas).toHaveBeenCalledWith(expect.objectContaining({
      account: owner, value: parseEther("0.0001"),
    }));
  });

  it("blocks unsupported routes and missing or mismatched native setup", async () => {
    expect(() => deploymentIntent({ ...alert, destinationChainId: 1301 }, owner)).toThrow("unsupported");
    const { client, readers } = clients();
    vi.mocked(verifyWorkflowFactory).mockRejectedValueOnce(new Error("Factory release missing"));
    await expect(reviewDeployment(alert, owner, client)).rejects.toThrow("Factory release missing");
    readers[5318007].getBalance.mockResolvedValueOnce(0n);
    await expect(reviewDeployment(alert, owner, client)).rejects.toThrow("Insufficient Lasna");
    readers[84532].getChainId.mockResolvedValueOnce(1);
    await expect(reviewDeployment(alert, owner, client)).rejects.toThrow("wrong chain");
    readers[84532].getCode.mockResolvedValueOnce("0x");
    await expect(reviewDeployment(alert, owner, client)).rejects.toThrow("Official callback proxy has no contract code");
  });

  it("reports native funding, estimated gas, required balance and shortfall", async () => {
    const { client, readers } = clients();
    readers[5318007].getBalance.mockResolvedValueOnce(parseEther("0.2206"));
    readers[5318007].getGasPrice.mockResolvedValueOnce(100_000_000_000n);

    const result = reviewDeployment(scheduled, owner, client);
    await expect(result).rejects.toMatchObject<Partial<InsufficientNativeBalanceError>>({
      label: "Lasna lREACT",
      asset: "lREACT",
      balance: parseEther("0.2206"),
      funding: parseEther("0.06"),
      estimatedGasFee: parseEther("0.25"),
      requiredBalance: parseEther("0.31"),
      shortfall: parseEther("0.0894"),
    });
  });

  it.each(["allowance", "prefunded"] as const)("checks decimals and balance for %s token funding", async (funding) => {
    const { client, readers } = clients();
    const workflow: Workflow = { ...transfer, policies: [{ ...transfer.policies[0], funding }] };
    readers[84532].readContract.mockResolvedValueOnce(18);
    await expect(reviewDeployment(workflow, owner, client)).rejects.toThrow("Origin token decimals");
    readers[1301].readContract.mockResolvedValueOnce(18);
    await expect(reviewDeployment(workflow, owner, client)).rejects.toThrow("decimals on-chain are 18");
    readers[1301].readContract.mockResolvedValueOnce(6).mockResolvedValueOnce(19n);
    await expect(reviewDeployment(workflow, owner, client)).rejects.toThrow("Insufficient destination token balance");
    const plan = await reviewDeployment(workflow, owner, client);
    expect(plan.assets[0][funding === "allowance" ? "allowance" : "prefund"]).toBe(20n);
  });

  it("requires a release vault that accepts the policy token and matches its fixed target", async () => {
    const { client } = clients();
    const step = transfer.steps[0] as Extract<Step, { kind: "transfer" }>;
    const deposit: Workflow = {
      ...transfer, steps: [{ ...step, kind: "deposit" }],
      policies: [{ ...transfer.policies[0], kind: "deposit" }],
    };
    vi.mocked(verifySavingsVault).mockRejectedValueOnce(new Error("Token is ineligible"));
    await expect(reviewDeployment(deposit, owner, client)).rejects.toThrow("ineligible");
    vi.mocked(verifySavingsVault).mockResolvedValueOnce(child as Address);
    await expect(reviewDeployment(deposit, owner, client)).rejects.toThrow("draft vault does not match");
    await expect(reviewDeployment(deposit, owner, client)).resolves.toMatchObject({ vault: target });
  });
});
