import { encodeEventTopics, numberToHex, toEventSelector, toHex, zeroAddress, zeroHash } from "viem";
import { describe, expect, it, vi } from "vitest";

import { testnets } from "../../config/chains";
import type { TestnetChainId } from "../../lib/blockchain/client";
import { checkedParams } from "../../lib/server/rpc-policy";
import { executionId } from "../../lib/workflow/callback";
import { policyHash } from "../../lib/workflow/codec";
import { LASNA_CHAIN_ID, type Workflow } from "../../lib/workflow/schema";
import type { FoundFlow } from "./discovery";
import { createRunHistory, readOriginBlock } from "./history-reads";
import { alertEvent, callbackRequestedEvent, executionCompletedEvent } from "./run-evidence";

const owner = "0x1111111111111111111111111111111111111111";
const child = "0x2222222222222222222222222222222222222222";
const executor = "0x3333333333333333333333333333333333333333";
const factory = "0x4444444444444444444444444444444444444444";
const word = (value: bigint) => toHex(value, { size: 32 });
const workflow: Workflow = {
  version: 1, destinationChainId: 84532,
  trigger: { id: 1, kind: "scheduled", cron: 10, interval: 10, start: 1_795_949_212 },
  steps: [{ id: 2, kind: "alert", code: 7, message: zeroHash, detail: null }], policies: [],
};

function fixture() {
  const flow: FoundFlow = {
    state: "found", owner, address: child, factory, workflow, configHash: zeroHash,
    view: { state: "Active", requestedCount: 3n, lastRequestedAt: 0n, destination: 84532n, executor },
    funding: { lasna: undefined },
  };
  const fields: Record<string, unknown> = {
    owner, workflow: child, configHash: zeroHash, policyHash: policyHash(workflow), proxy: testnets[84532].service,
  };
  const reader = (chainId: TestnetChainId, head: bigint) => ({
    getChainId: vi.fn().mockResolvedValue(chainId), getBlockNumber: vi.fn().mockResolvedValue(head),
    getLogs: vi.fn().mockResolvedValue([]), getTransactionReceipt: vi.fn(),
    readContract: vi.fn().mockImplementation(async ({ functionName }) => fields[functionName]),
    request: vi.fn().mockImplementation(async ({ method, params }) => {
      if (!checkedParams(chainId, method, params)) throw new Error("Rejected by RPC policy");
      return [];
    }),
  });
  const lasna = reader(LASNA_CHAIN_ID, 300n);
  const base = reader(84532, 1_000n);
  return { flow, fields, lasna, base, client: vi.fn((chainId: TestnetChainId) => chainId === LASNA_CHAIN_ID ? lasna : base) };
}

function requestLog(block: bigint, index: number) {
  const originTxHash = word(60n);
  const id = executionId(child, BigInt(LASNA_CHAIN_ID), originTxHash, BigInt(index));
  return {
    address: child, transactionHash: word(100n), blockHash: word(block), blockNumber: numberToHex(block),
    logIndex: numberToHex(index), data: word(BigInt(index)), removed: false,
    topics: encodeEventTopics({ abi: [callbackRequestedEvent], args: { executionId: id, originTxHash } }),
  };
}

function completionLog(request: ReturnType<typeof requestLog>) {
  return {
    ...request, address: executor, blockHash: word(950n), blockNumber: numberToHex(950n), data: word(1n),
    topics: encodeEventTopics({ abi: [executionCompletedEvent], args: { executionId: request.topics[1] ?? zeroHash, workflow: child } }),
  };
}

function creation(blockNumber: bigint) {
  return { address: factory, blockNumber, blockHash: word(blockNumber), transactionHash: word(91n), removed: false,
    args: { owner, workflow: child, configHash: zeroHash } };
}

describe("bounded V1 history", () => {
  it("uses independent fixed snapshots and inclusive numeric windows accepted by the existing proxy", async () => {
    const { flow, client, lasna, base } = fixture();
    const history = createRunHistory(flow, { client })!;
    const first = await history.loadMore();
    expect(first).toMatchObject({
      reactionCoverage: { state: "partial", snapshot: 300n, ranges: [{ fromBlock: 181n, toBlock: 300n }] },
      destination: { state: "bound", coverage: { state: "partial", snapshot: 1000n, ranges: [{ fromBlock: 801n, toBlock: 1000n }] } },
      reactionCursor: 180n, destinationCursor: 800n, runs: [],
    });
    expect(lasna.request.mock.calls[0][0]).toEqual({ method: "eth_getLogs", params: [{
      address: child, fromBlock: "0xb5", toBlock: "0x12c", topics: [toEventSelector(callbackRequestedEvent)],
    }] });
    expect(base.request.mock.calls[0][0]).toEqual({ method: "eth_getLogs", params: [{
      address: executor, fromBlock: "0x321", toBlock: "0x3e8", topics: [[toEventSelector(executionCompletedEvent), toEventSelector(alertEvent)]],
    }] });
    lasna.getBlockNumber.mockResolvedValue(500n);
    const second = await history.loadMore();
    expect(second).toMatchObject({ reactionCursor: 60n, destinationCursor: 600n,
      reactionCoverage: { snapshot: 300n, ranges: [{ fromBlock: 181n, toBlock: 300n }, { fromBlock: 61n, toBlock: 180n }] } });
    expect(lasna.getBlockNumber).toHaveBeenCalledTimes(1);
    expect(base.getBlockNumber).toHaveBeenCalledTimes(1);
  });

  it("finds a selected outcome outside the destination cursor without claiming coverage for the gap", async () => {
    const { flow, client, lasna, base } = fixture();
    base.getBlockNumber.mockResolvedValue(10_000n);
    const request = requestLog(250n, 0);
    lasna.request.mockResolvedValueOnce([request]).mockResolvedValueOnce({
      number: numberToHex(250), hash: request.blockHash, timestamp: numberToHex(9_480),
    });
    base.request.mockImplementation(async ({ method, params }) => {
      if (!checkedParams(84532, method, params)) throw new Error("Rejected by RPC policy");
      if (method === "eth_getBlockByNumber") {
        if (BigInt(params[0]) < 8_000n) throw new Error("Provider cannot serve distant historical blocks");
        return { number: params[0], hash: zeroHash, timestamp: params[0] };
      }
      const [filter] = params;
      return filter.topics[1] === request.topics[1] && BigInt(filter.fromBlock) <= 9_450n && BigInt(filter.toBlock) >= 9_450n
        ? [{ ...completionLog(request), blockHash: word(9_450n), blockNumber: numberToHex(9_450) }] : [];
    });
    const history = createRunHistory(flow, { client })!;
    const first = (await history.loadMore())!;
    expect(first.runs[0].outcome).toBe("unobserved");
    const result = await history.lookupOutcome(first.runs[0]);
    expect(result).toMatchObject({ destination: first.destination, destinationCursor: 9_800n, reactionCursor: 180n,
      runs: [{ outcome: "completed", completion: { log: { blockNumber: 9_450n } } }] });
    expect(result?.targetedRanges.get(first.runs[0].executionId)).toEqual([{ fromBlock: 9_450n, toBlock: 9_649n }]);
    expect(base.request.mock.calls.filter(([request]) => request.method === "eth_getLogs")).toHaveLength(2);
    expect(base.request.mock.calls.length).toBeLessThan(20);
  });

  it("records the bounded no-match pages for the selected request without changing scan coverage", async () => {
    const { flow, client, lasna, base } = fixture();
    base.getBlockNumber.mockResolvedValue(10_000n);
    const request = requestLog(250n, 0);
    lasna.request.mockResolvedValueOnce([request]).mockResolvedValueOnce({
      number: numberToHex(250), hash: request.blockHash, timestamp: numberToHex(9_230),
    });
    base.request.mockImplementation(async ({ method, params }) => method === "eth_getBlockByNumber"
      ? { number: params[0], hash: zeroHash, timestamp: params[0] } : []);
    const history = createRunHistory(flow, { client })!;
    const first = (await history.loadMore())!;
    const id = first.runs[0].executionId;
    const result = await history.lookupOutcome(first.runs[0]);
    expect(result).toMatchObject({ destination: first.destination, destinationCursor: first.destinationCursor,
      runs: [{ executionId: id, outcome: "unobserved" }] });
    expect(result?.targetedRanges.get(id)).toEqual([
      { fromBlock: 9_200n, toBlock: 9_399n }, { fromBlock: 9_400n, toBlock: 9_599n },
      { fromBlock: 9_600n, toBlock: 9_799n }, { fromBlock: 9_800n, toBlock: 9_999n },
    ]);
    expect((await history.refresh())?.targetedRanges.size).toBe(0);
  });

  it("leaves a range with malformed event evidence retryable", async () => {
    const { flow, client, lasna } = fixture();
    const request = requestLog(250n, 0);
    const history = createRunHistory(flow, { client })!;
    lasna.request.mockResolvedValueOnce([{ ...request, data: "0x" }]);
    expect(await history.loadMore()).toMatchObject({ reactionCursor: 300n,
      reactionCoverage: { state: "partial", ranges: [], error: expect.any(String) }, runs: [] });
    lasna.request.mockResolvedValueOnce([request]);
    expect(await history.loadMore()).toMatchObject({ reactionCursor: 180n, runs: [{ outcome: "unobserved" }] });
  });

  it("stops independently at verified chain-local start blocks even when the destination bound is pages older", async () => {
    const { flow, client, lasna, base } = fixture();
    const hash = word(70n);
    lasna.getLogs.mockResolvedValueOnce([]).mockResolvedValueOnce([creation(110n)]);
    base.getTransactionReceipt.mockResolvedValue({ status: "success", to: null, contractAddress: executor,
      blockNumber: 750n, blockHash: word(750n), transactionHash: hash });
    const history = createRunHistory(flow, { client, executorDeploymentTx: hash })!;
    expect(await history.loadMore()).toMatchObject({ destinationStartBlock: 750n, destinationCursor: 800n });
    expect(await history.loadMore()).toMatchObject({
      reactionStartBlock: 110n, destinationStartBlock: 750n, reactionCursor: undefined, destinationCursor: undefined,
      reactionCoverage: { state: "complete", ranges: [{ fromBlock: 181n, toBlock: 300n }, { fromBlock: 110n, toBlock: 180n }] },
      destination: { coverage: { state: "complete", ranges: [{ fromBlock: 801n, toBlock: 1000n }, { fromBlock: 750n, toBlock: 800n }] } },
    });
    expect(lasna.getLogs).toHaveBeenLastCalledWith(expect.objectContaining({ address: factory, fromBlock: 61n, toBlock: 180n, args: { owner, workflow: child } }));
    await history.loadMore();
    expect(lasna.request).toHaveBeenCalledTimes(2);
    expect(base.request).toHaveBeenCalledTimes(2);
  });

  it("keeps unknown bounds partial and ignores a receipt for an unrelated deployment", async () => {
    const { flow, client, lasna, base } = fixture();
    const hash = word(70n);
    lasna.getBlockNumber.mockResolvedValue(5n);
    lasna.getLogs.mockResolvedValue([{ ...creation(3n), removed: true }]);
    base.getTransactionReceipt.mockResolvedValue({ status: "success", to: null, contractAddress: child,
      transactionHash: hash, blockNumber: 999n, blockHash: word(999n) });
    const history = createRunHistory(flow, { client, executorDeploymentTx: hash })!;
    expect(await history.loadMore()).toMatchObject({
      reactionStartBlock: undefined, reactionCursor: undefined, destinationStartBlock: undefined,
      reactionCoverage: { state: "partial", ranges: [{ fromBlock: 1n, toBlock: 5n }] }, destinationCursor: 800n,
    });
    await history.loadMore();
    expect(lasna.request).toHaveBeenCalledTimes(1);
  });

  it("keeps failed gaps retryable as the other source advances", async () => {
    const { flow, client, lasna, base } = fixture();
    const request = requestLog(220n, 0);
    const history = createRunHistory(flow, { client })!;
    lasna.request.mockResolvedValueOnce([request]);
    base.request.mockResolvedValueOnce([{ ...completionLog(request), blockNumber: "0x2" }]).mockResolvedValueOnce([completionLog(request)]);
    expect(await history.loadMore()).toMatchObject({ reactionCursor: 180n, destinationCursor: 1000n,
      runs: [{ outcome: "unobserved" }], destination: { coverage: { ranges: [], error: expect.any(String) } } });
    expect(await history.loadMore()).toMatchObject({ reactionCursor: 60n, destinationCursor: 800n, runs: [{ outcome: "completed" }] });
    expect(base.request.mock.calls[1][0]).toEqual(base.request.mock.calls[0][0]);
  });

  it("returns unavailable coverage and retries an executor binding before querying its events", async () => {
    const { flow, client, fields, base } = fixture();
    fields.workflow = owner;
    const history = createRunHistory(flow, { client })!;
    expect(await history.loadMore()).toMatchObject({ destination: { state: "unverified", coverage: { state: "unavailable" } } });
    expect(base.request).not.toHaveBeenCalled();
    fields.workflow = child;
    expect(await history.loadMore()).toMatchObject({ destination: { state: "bound" }, destinationCursor: 800n });
  });

  it("orders and deduplicates logs in the same block and drops removed and replaced evidence on refresh", async () => {
    const { flow, client, lasna, base } = fixture();
    const first = requestLog(300n, 0);
    const second = requestLog(300n, 1);
    lasna.request.mockResolvedValueOnce([first, second, first]);
    base.request.mockResolvedValueOnce([completionLog(first)]);
    const history = createRunHistory(flow, { client })!;
    expect((await history.loadMore())?.runs.map(({ reaction, outcome }) => [reaction.logIndex, outcome]))
      .toEqual([[1, "unobserved"], [0, "completed"]]);
    lasna.getBlockNumber.mockResolvedValue(305n);
    lasna.request.mockResolvedValueOnce([{ ...first, removed: true }, first, { ...second, blockHash: word(92n) }]);
    expect(await history.refresh()).toMatchObject({ reactionCoverage: { snapshot: 305n, ranges: [{ fromBlock: 186n, toBlock: 305n }] },
      runs: [{ reaction: { blockHash: word(92n), logIndex: 1 }, outcome: "unobserved" }] });
  });

  it("serializes a refresh, suppresses superseded scans and ignores reads after disposal", async () => {
    const { flow, client, lasna, base } = fixture();
    const started = Promise.withResolvers<void>();
    const stale = Promise.withResolvers<unknown[]>();
    lasna.request.mockImplementationOnce(() => { started.resolve(); return stale.promise; });
    const abort = new AbortController();
    const history = createRunHistory(flow, { client, signal: abort.signal })!;
    const first = history.loadMore();
    await started.promise;
    expect(history.loadMore()).toBe(first);
    const refresh = history.refresh();
    stale.resolve([requestLog(300n, 0)]);
    await expect(first).resolves.toBeUndefined();
    expect(await refresh).toMatchObject({ runs: [] });
    expect(base.request).toHaveBeenCalledTimes(1);
    abort.abort();
    await expect(history.loadMore()).resolves.toBeUndefined();
    expect(lasna.request).toHaveBeenCalledTimes(2);
  });

  it("does no log reads for local-only flows and does not scan an unbound destination", async () => {
    const { flow, client, lasna, base } = fixture();
    const local = { ...flow, workflow: { ...workflow, destinationChainId: null, steps: [{ id: 2, kind: "pause" }] } } satisfies FoundFlow;
    expect(await createRunHistory(local, { client })?.loadMore()).toMatchObject({ destination: { state: "local-only" }, runs: [] });
    expect(lasna.request).not.toHaveBeenCalled();
    flow.view.executor = zeroAddress;
    expect(await createRunHistory(flow, { client })?.loadMore()).toMatchObject({ destination: { state: "unverified" } });
    expect(base.request).not.toHaveBeenCalled();
  });
});

describe("origin receipt evidence", () => {
  const origin = { chainId: 84532, transactionHash: word(80n), logIndex: 3n } as const;
  const receipt = { status: "success", transactionHash: origin.transactionHash, blockHash: word(81n), blockNumber: 88n } as const;
  const matching = { logIndex: 3, transactionHash: receipt.transactionHash, blockHash: receipt.blockHash, blockNumber: receipt.blockNumber };

  it("resolves the log only in its successful receipt on the referenced chain", async () => {
    const { base, client } = fixture();
    base.getTransactionReceipt.mockResolvedValue({ ...receipt, logs: [matching] });
    await expect(readOriginBlock(origin, client)).resolves.toBe(88n);
    expect(client).toHaveBeenCalledWith(84532);
    expect(base.getTransactionReceipt).toHaveBeenCalledWith({ hash: origin.transactionHash });
  });

  it("withholds links when the chain, transaction, or mined log cannot be matched", async () => {
    const { base, client } = fixture();
    for (const unmatched of [
      { ...receipt, status: "reverted", logs: [matching] },
      { ...receipt, transactionHash: zeroHash, logs: [matching] },
      { ...receipt, logs: [{ ...matching, logIndex: 4 }] },
      { ...receipt, logs: [{ ...matching, blockHash: zeroHash }] },
      { ...receipt, logs: [{ ...matching, removed: true }] },
    ]) {
      base.getTransactionReceipt.mockResolvedValueOnce(unmatched);
      await expect(readOriginBlock(origin, client)).resolves.toBeUndefined();
    }
    base.getChainId.mockResolvedValueOnce(LASNA_CHAIN_ID);
    await expect(readOriginBlock(origin, client)).resolves.toBeUndefined();
    expect(base.getTransactionReceipt).toHaveBeenCalledTimes(5);
  });
});
