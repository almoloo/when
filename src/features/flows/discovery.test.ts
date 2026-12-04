import { keccak256, maxUint256, zeroAddress, zeroHash } from "viem";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { testnets } from "../../config/chains";
import { verifyWorkflowFactory } from "../../lib/blockchain/release";
import { encodeWorkflow, policyHash } from "../../lib/workflow/codec";
import { draftFromWorkflow } from "../../lib/workflow/draft";
import type { Workflow } from "../../lib/workflow/schema";
import { discoverOwnerFlows, publicFlowHref, publicFlowLocation, readFeeState, readPublicFlow, readPublicFlowDetails } from "./discovery";

vi.mock("../../lib/blockchain/release", () => ({ verifyWorkflowFactory: vi.fn() }));

const owner = "0x1111111111111111111111111111111111111111";
const other = "0x2222222222222222222222222222222222222222";
const factory = "0x3333333333333333333333333333333333333333";
const child = "0x4444444444444444444444444444444444444444";
const workflow: Workflow = {
  version: 1, destinationChainId: null, policies: [],
  trigger: { id: 1, kind: "scheduled", cron: 10, interval: 10, start: 1795949212 },
  steps: [{ id: 2, kind: "pause" }],
};

function clients() {
  const encoded = encodeWorkflow(workflow);
  const fields: Record<string, unknown> = {
    owner, status: 2, requestedCount: 3n, lastRequestedAt: 42n, destinationChainId: 0n,
    executor: zeroAddress, workflowCount: 1n, config: encoded, configHash: keccak256(encoded), reserves: 0n, debt: 1n,
  };
  const reader = {
    getChainId: vi.fn().mockResolvedValue(5318007),
    getCode: vi.fn().mockResolvedValue("0x6001"),
    getBlockNumber: vi.fn().mockResolvedValue(200n),
    getLogs: vi.fn().mockResolvedValue([]),
    getBalance: vi.fn().mockResolvedValue(2n),
    readContract: vi.fn().mockImplementation(async ({ functionName }) => functionName === "workflowAt" ? child : fields[functionName]),
  };
  return { reader, fields, client: vi.fn(() => reader) };
}

beforeEach(() => vi.mocked(verifyWorkflowFactory).mockResolvedValue(factory));

describe("workflow discovery", () => {
  it("scopes registry reads to the selected owner and paginates newest first", async () => {
    const { client, reader, fields } = clients();
    fields.workflowCount = 8n;
    const first = await discoverOwnerFlows(client, owner);
    expect(first.rows.map((row) => row.index)).toEqual([7n, 6n, 5n, 4n, 3n, 2n]);
    expect(first.next).toBe(2n);
    expect(first.range).toEqual({ first: 1n, last: 6n });
    expect(first.rows[0]).toMatchObject({ view: { state: "Paused", requestedCount: 3n }, funding: { lasna: { debt: 1n } } });
    const second = await discoverOwnerFlows(client, owner, first.next);
    expect(second.rows.map((row) => row.index)).toEqual([1n, 0n]);
    expect(second.next).toBeUndefined();
    expect(second.range).toEqual({ first: 7n, last: 8n });
    const calls = reader.readContract.mock.calls.map(([call]) => call)
      .filter(({ functionName }) => functionName === "workflowCount" || functionName === "workflowAt");
    expect(calls.every(({ address, args }) => address === factory && args[0] === owner)).toBe(true);
  });

  it("derives exact page ordinals even when the owner count exceeds number precision", async () => {
    const { client, fields } = clients();
    const total = 2n ** 80n;
    fields.workflowCount = total;
    const page = await discoverOwnerFlows(client, owner, 2n);
    expect(page.range).toEqual({ first: total - 1n, last: total });
    fields.workflowCount = 0n;
    expect((await discoverOwnerFlows(client, owner)).range).toBeUndefined();
  });

  it("keeps partial rows and preserves lifecycle when a funding read fails", async () => {
    const { client, reader, fields } = clients();
    fields.workflowCount = 2n;
    reader.readContract.mockResolvedValueOnce(2n).mockRejectedValueOnce(new Error("RPC unavailable"));
    reader.getBalance.mockRejectedValueOnce(new Error("RPC unavailable"));
    const page = await discoverOwnerFlows(client, owner);
    expect(page.range).toEqual({ first: 1n, last: 2n });
    expect(page.rows[0]).toMatchObject({ index: 1n, view: null });
    expect(page.rows[1]).toMatchObject({ index: 0n, address: child, view: { state: "Paused" } });
    expect(page.rows[1].funding).toEqual({
      lasna: { balance: undefined, reserves: 0n, debt: 1n }, destination: { state: "local" },
    });
  });

  it("withholds owner-list destination permission until the chain and executor are bound", async () => {
    const lasna = clients();
    const base = clients();
    const destination: Workflow = { ...workflow, destinationChainId: 84532,
      steps: [{ id: 2, kind: "alert", code: 1, message: zeroHash, detail: null }] };
    const config = encodeWorkflow(destination);
    const configHash = keccak256(config);
    Object.assign(lasna.fields, { destinationChainId: 84532n, executor: other, config, configHash });
    Object.assign(base.fields, { workflow: child, configHash, proxy: testnets[84532].service, policyHash: policyHash(destination), enabled: false });
    const client = (chainId: number) => chainId === 84532 ? base.reader : lasna.reader;
    const permissionReads = () => base.reader.readContract.mock.calls.filter(([call]) => call.functionName === "enabled");
    expect((await discoverOwnerFlows(client, owner)).rows[0].funding?.destination).toEqual({ state: "unverified" });
    expect(permissionReads()).toHaveLength(0);
    expect(base.reader.getBalance).not.toHaveBeenCalled();
    base.reader.getChainId.mockResolvedValue(84532);
    base.fields.workflow = other;
    expect((await discoverOwnerFlows(client, owner)).rows[0].funding?.destination).toEqual({ state: "unverified" });
    expect(permissionReads()).toHaveLength(0);
    expect(base.reader.getBalance).not.toHaveBeenCalled();
    base.fields.workflow = child;
    expect((await discoverOwnerFlows(client, owner)).rows[0].funding?.destination).toEqual({
      state: "bound", chainId: 84532, enabled: false, fees: { balance: 2n, reserves: 0n, debt: 1n },
    });
    base.reader.getBalance.mockRejectedValueOnce(new Error("RPC unavailable"));
    const read = base.reader.readContract.getMockImplementation()!;
    base.reader.readContract.mockImplementation((call) => call.functionName === "enabled"
      ? Promise.reject(new Error("Permission unavailable")) : read(call));
    expect((await discoverOwnerFlows(client, owner)).rows[0].funding?.destination).toEqual({
      state: "bound", chainId: 84532, enabled: undefined, fees: { balance: undefined, reserves: 0n, debt: 1n },
    });
  });

  it("keeps all fee reads mandatory for details and owner actions", async () => {
    const { reader } = clients();
    reader.getBalance.mockRejectedValueOnce(new Error("Balance unavailable"));
    await expect(readFeeState(reader, 5318007, child)).rejects.toThrow("Balance unavailable");
    await expect(readFeeState(reader, 5318007, child)).resolves.toEqual({
      chainId: 5318007, balance: 2n, reserves: 0n, debt: 1n,
    });
  });

  it("requires the exact registry entry for an indexed direct link", async () => {
    const { client, reader } = clients();
    await expect(readPublicFlow(client, other, 0n)).resolves.toEqual({ state: "unknown" });
    expect(reader.getLogs).not.toHaveBeenCalled();
    const verified = await readPublicFlow(client, child, 0n);
    expect(verified).toMatchObject({ state: "found", owner, workflow });
    if (verified.state !== "found" || !verified.workflow) throw new Error("Expected V1 workflow");
    const draft = draftFromWorkflow(verified.workflow, "Cloned Flow");
    expect(draft.steps[0].kind).toBe("pause");
    expect(draft.trigger?.kind).toBe("scheduled");
  });

  it("bounds public creation-log evidence and rejects unknown contracts", async () => {
    const { client, reader, fields } = clients();
    fields.workflowCount = 100n;
    await expect(readPublicFlow(client, other)).resolves.toEqual({ state: "unknown" });
    expect(reader.getLogs).toHaveBeenCalledWith(expect.objectContaining({
      address: factory, fromBlock: 81n, toBlock: 200n, args: { owner, workflow: other },
    }));
    expect(reader.readContract.mock.calls.filter(([call]) => call.functionName === "workflowAt")).toHaveLength(12);
    reader.getCode.mockResolvedValueOnce("0x");
    await expect(readPublicFlow(client, child)).resolves.toEqual({ state: "unknown" });
  });

  it("distinguishes a failed details ownership read from a verified registry rejection", async () => {
    const { client, reader } = clients();
    reader.readContract.mockRejectedValueOnce(new Error("RPC unavailable"));
    await expect(readPublicFlowDetails(client, child, 0n)).rejects.toThrow("RPC unavailable");
    await expect(readPublicFlowDetails(client, other, 0n)).resolves.toEqual({ state: "unknown" });
  });

  it("only treats a failed creation-log read as inconclusive when the registry fallback is bounded", async () => {
    const { client, reader, fields } = clients();
    reader.getLogs.mockRejectedValue(new Error("Creation logs unavailable"));
    await expect(readPublicFlowDetails(client, other)).resolves.toEqual({ state: "unknown" });
    fields.workflowCount = 100n;
    await expect(readPublicFlowDetails(client, other)).rejects.toThrow("Creation logs unavailable");
    await expect(readPublicFlowDetails(client, child)).resolves.toMatchObject({ state: "found" });
  });

  it("keeps basic metadata for unsupported versions but rejects corrupt config hashes", async () => {
    const { client, fields } = clients();
    fields.config = "0x1234";
    fields.configHash = keccak256("0x1234");
    await expect(readPublicFlow(client, child, 0n)).resolves.toMatchObject({ state: "found", workflow: null });
    fields.configHash = zeroHash;
    await expect(readPublicFlow(client, child, 0n)).rejects.toThrow("hash mismatch");
  });

  it("shows a verified summary when config transport fails without weakening the strict reader", async () => {
    const { client, reader, fields } = clients();
    const read = reader.readContract.getMockImplementation()!;
    reader.readContract.mockImplementation((call) => call.functionName === "config"
      ? Promise.reject(new Error("Config read unavailable")) : read(call));
    await expect(readPublicFlowDetails(client, child, 0n)).resolves.toMatchObject({
      state: "partial", address: child, owner, workflow: null, funding: { lasna: { balance: 2n } },
    });
    await expect(readPublicFlow(client, child, 0n)).rejects.toThrow("Config read unavailable");
    await expect(readPublicFlowDetails(client, other, 0n)).resolves.toEqual({ state: "unknown" });
    reader.readContract.mockImplementation(read);
    fields.configHash = zeroHash;
    await expect(readPublicFlowDetails(client, child, 0n)).rejects.toThrow("hash mismatch");
  });

  it("preserves display fee fields when a separate field fails on the details route", async () => {
    const { client, reader } = clients();
    reader.getBalance.mockRejectedValueOnce(new Error("Balance unavailable"));
    await expect(readPublicFlowDetails(client, child, 0n)).resolves.toMatchObject({
      state: "found", funding: { lasna: { chainId: 5318007, balance: undefined, reserves: 0n, debt: 1n } },
    });
    reader.getBalance.mockRejectedValueOnce(new Error("Balance unavailable"));
    await expect(readPublicFlow(client, child, 0n)).resolves.toMatchObject({
      state: "found", funding: { lasna: undefined },
    });
  });

  it("accepts only a Lasna workflow URL and a bounded canonical index", () => {
    expect(publicFlowHref(child, 0n)).toBe(`/flows/5318007/${child}?index=0`);
    expect(publicFlowLocation("5318007", child, "0")).toEqual({ address: child, index: 0n });
    for (const index of ["-1", "1e2", "01", "1".repeat(79), (maxUint256 + 1n).toString()]) {
      expect(publicFlowLocation("5318007", child, index)).toBeUndefined();
    }
    expect(publicFlowLocation("84532", child)).toBeUndefined();
    expect(publicFlowLocation("5318007", zeroAddress)).toBeUndefined();
  });
});
