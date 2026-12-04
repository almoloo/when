import { toHex, zeroAddress, zeroHash } from "viem";
import { describe, expect, it, vi } from "vitest";

import { testnets } from "../../config/chains";
import { policyHash } from "../../lib/workflow/codec";
import { ValueKind, type Workflow } from "../../lib/workflow/schema";
import type { FoundFlow } from "./discovery";
import { readPermissions } from "./permission-reads";

const owner = "0x1111111111111111111111111111111111111111";
const child = "0x2222222222222222222222222222222222222222";
const executor = "0x3333333333333333333333333333333333333333";
const token = "0x4444444444444444444444444444444444444444" as const;
const recipient = "0x5555555555555555555555555555555555555555";
const configHash = zeroHash;
const workflow: Workflow = {
  version: 1, destinationChainId: 84532,
  trigger: { id: 1, kind: "scheduled", cron: 10, interval: 10, start: 1_795_949_212 },
  steps: [...[0, 1].map((policy) => ({
    id: policy + 2, kind: "transfer" as const, policy,
    amount: { source: "literal" as const, kind: ValueKind.amount, value: toHex(1n, { size: 32 }),
      asset: { chainId: 84532 as const, token, decimals: 6 } },
  })), { id: 4, kind: "pause" }],
  policies: [
    { kind: "transfer", funding: "allowance", token, target: recipient, decimals: 6, maxPerRun: "100", maxTotal: "1000" },
    { kind: "transfer", funding: "prefunded", token, target: recipient, decimals: 6, maxPerRun: "500", maxTotal: "1500" },
  ],
};

function fixture() {
  const flow: FoundFlow = {
    state: "found", factory: recipient, owner, address: child, workflow, configHash,
    view: { state: "Paused", destination: 84532n, executor, requestedCount: 1n, lastRequestedAt: 0n },
    funding: { lasna: undefined },
  };
  const fields: Record<string, unknown> = {
    owner, workflow: child, proxy: testnets[84532].service, configHash, policyHash: policyHash(workflow),
    oneShotRequired: true, enabled: false, decimals: 6, allowance: 0n, balanceOf: 30n, reserves: 20n, debt: 40n,
  };
  const reader = {
    getChainId: vi.fn().mockResolvedValue(84532), getBalance: vi.fn().mockResolvedValue(10n),
    getCode: vi.fn(), getBlockNumber: vi.fn(), getLogs: vi.fn(),
    readContract: vi.fn().mockImplementation(async ({ functionName, args }) => {
      if (functionName === "remainingBudget") return args[0] === 0n ? 0n : 700n;
      if (!Object.hasOwn(fields, functionName)) throw new Error("Fixture read failed");
      return fields[functionName];
    }),
  };
  return { flow, fields, reader, client: vi.fn(() => reader) };
}

describe("public permission readbacks", () => {
  it("keeps disabled execution, zero allowance, prefunded funds, budget, and fees distinct", async () => {
    const { client, flow, reader, fields } = fixture();
    await expect(readPermissions(client, flow)).resolves.toMatchObject({
      state: "verified", chainId: 84532, enabled: false, oneShot: true,
      policies: [{ funds: 0n, remaining: 0n, decimalsVerified: true }, { funds: 30n, remaining: 700n, decimalsVerified: true }],
      fees: { chainId: 84532, balance: 10n, reserves: 20n, debt: 40n },
    });
    expect(client).toHaveBeenCalledWith(84532);
    expect(reader.readContract).toHaveBeenCalledWith(expect.objectContaining({ address: token, functionName: "allowance", args: [owner, executor] }));
    expect(reader.readContract).toHaveBeenCalledWith(expect.objectContaining({ address: token, functionName: "balanceOf", args: [executor] }));
    fields.enabled = true;
    await expect(readPermissions(client, flow)).resolves.toMatchObject({ enabled: true, policies: [{ funds: 0n }, { funds: 30n }] });
  });

  it("withholds readbacks on wrong chain or executor binding mismatch", async () => {
    const { client, flow, fields, reader } = fixture();
    reader.getChainId.mockResolvedValueOnce(1301);
    await expect(readPermissions(client, flow)).resolves.toEqual({ state: "unavailable" });
    expect(reader.readContract).not.toHaveBeenCalled();
    fields.policyHash = configHash;
    await expect(readPermissions(client, flow)).resolves.toEqual({ state: "unavailable" });
    expect(reader.getBalance).not.toHaveBeenCalled();
    expect(reader.readContract.mock.calls.some(([call]) => call.functionName === "allowance")).toBe(false);
  });

  it("preserves independent partial reads and treats mismatched decimals and one-shot as unverified", async () => {
    const { client, flow, fields, reader } = fixture();
    delete fields.enabled;
    delete fields.allowance;
    delete fields.debt;
    reader.getBalance.mockRejectedValueOnce(new Error("Balance unavailable"));
    fields.decimals = 8;
    fields.oneShotRequired = false;
    await expect(readPermissions(client, flow)).resolves.toMatchObject({
      state: "verified", enabled: undefined, oneShot: undefined,
      fees: { chainId: 84532, balance: undefined, reserves: 20n, debt: undefined },
      policies: [{ funds: undefined, remaining: 0n, decimalsVerified: false }, { funds: 30n, remaining: 700n, decimalsVerified: false }],
    });
  });

  it("handles local workflows, unsupported configs, and absent executor without destination requests", async () => {
    const { client, flow } = fixture();
    await expect(readPermissions(client, { ...flow, workflow: null })).resolves.toEqual({ state: "unavailable" });
    await expect(readPermissions(client, { ...flow, workflow: { ...workflow, destinationChainId: null } })).resolves.toEqual({ state: "local" });
    await expect(readPermissions(client, { ...flow, view: { ...flow.view, executor: zeroAddress } })).resolves.toEqual({ state: "unbound", chainId: 84532 });
    expect(client).not.toHaveBeenCalled();
  });
});
