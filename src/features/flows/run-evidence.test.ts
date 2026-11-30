import { encodeAbiParameters, encodeEventTopics, toHex, zeroHash, type Hex } from "viem";
import { describe, expect, it } from "vitest";

import { executionId } from "../../lib/workflow/callback";
import { LASNA_CHAIN_ID } from "../../lib/workflow/schema";
import { alertEvent, callbackRequestedEvent, correlateRunEvidence, executionCompletedEvent, type HistoryLog } from "./run-evidence";

const workflow = "0x1111111111111111111111111111111111111111";
const executor = "0x2222222222222222222222222222222222222222";
const other = "0x3333333333333333333333333333333333333333";
const originTxHash = toHex(99n, { size: 32 });
const originLogIndex = 2n ** 60n;
const id = executionId(workflow, 84532n, originTxHash, originLogIndex);
const uintWord = (value: bigint) => toHex(value, { size: 32 });

const request: HistoryLog = {
  chainId: LASNA_CHAIN_ID, address: workflow, blockHash: uintWord(1n), blockNumber: 123n,
  transactionHash: uintWord(20n), logIndex: 1,
  topics: encodeEventTopics({ abi: [callbackRequestedEvent], args: { executionId: id, originTxHash } }) as Hex[],
  data: uintWord(originLogIndex),
};
const completion: HistoryLog = {
  chainId: 1301, address: executor, blockHash: uintWord(2n), blockNumber: 456n,
  transactionHash: uintWord(20n), logIndex: 1,
  topics: encodeEventTopics({ abi: [executionCompletedEvent], args: { executionId: id, workflow } }) as Hex[],
  data: uintWord(2n),
};
const alert: HistoryLog = {
  ...completion, logIndex: 0,
  topics: encodeEventTopics({ abi: [alertEvent], args: { executionId: id, code: 7 } }) as Hex[],
  data: encodeAbiParameters([{ type: "bytes32" }, { type: "uint8" }, { type: "bytes32" }], [zeroHash, 0, zeroHash]),
};
const input = {
  workflow, originChainId: 84532,
  reactionCoverage: { state: "partial", snapshot: 130n, ranges: [{ fromBlock: 100n, toBlock: 130n }] },
  destination: { state: "bound", chainId: 1301, executor, coverage: { state: "unavailable", reason: "RPC timed out" } },
} as const;
const correlate = (...logs: HistoryLog[]) => correlateRunEvidence({ ...input, logs });

describe("V1 run evidence", () => {
  it("matches the origin reference, Lasna request and bound destination by execution ID", () => {
    const history = correlate(alert, completion, request);
    expect(history.runs).toMatchObject([{
      executionId: id,
      origin: { chainId: 84532, transactionHash: originTxHash, logIndex: originLogIndex },
      reaction: { chainId: LASNA_CHAIN_ID, blockNumber: 123n, transactionHash: request.transactionHash, logIndex: 1 },
      outcome: "completed",
      completion: { actionCount: 2n, log: { chainId: 1301, transactionHash: completion.transactionHash } },
      alerts: [{ code: 7, log: { chainId: 1301, logIndex: 0 } }],
    }]);
    expect(history.reactionCoverage).toEqual(input.reactionCoverage);
    expect(history.destination).toEqual(input.destination);
  });

  it("rejects requests with the wrong source, child or origin identity", () => {
    expect(correlate(
      { ...request, chainId: 84532 }, { ...request, address: other }, { ...request, data: uintWord(1n) },
      { ...request, topics: [request.topics[0], id, zeroHash] },
    ).runs).toEqual([]);
    expect(correlateRunEvidence({ ...input, originChainId: 1301, logs: [request] }).runs).toEqual([]);
    expect(correlateRunEvidence({ ...input, workflow: other, logs: [{ ...request, address: other }] }).runs).toEqual([]);
  });

  it("rejects outcomes from another chain, executor, workflow or execution", () => {
    const wrongWorkflow = encodeEventTopics({ abi: [executionCompletedEvent], args: { executionId: id, workflow: other } }) as Hex[];
    const wrongExecution = encodeEventTopics({ abi: [executionCompletedEvent], args: { executionId: zeroHash, workflow } }) as Hex[];
    expect(correlate(request,
      { ...completion, logIndex: 2, chainId: 84532 }, { ...completion, logIndex: 3, address: other },
      { ...completion, logIndex: 4, topics: wrongWorkflow }, { ...completion, logIndex: 5, topics: wrongExecution },
      { ...alert, logIndex: 6, address: other }, { ...alert, logIndex: 7, chainId: 84532 },
      { ...alert, logIndex: 8, topics: [alert.topics[0], zeroHash, alert.topics[2]] },
    ).runs).toMatchObject([{ outcome: "unobserved", completion: undefined, alerts: [] }]);
    expect(correlate(completion, alert).runs).toEqual([]);
  });

  it("ignores malformed and unmined logs and impossible V1 completion counts", () => {
    const invalid: HistoryLog[] = [
      { ...request, blockNumber: null }, { ...request, blockHash: null }, { ...request, transactionHash: null },
      { ...request, logIndex: -1 }, { ...request, data: "0x12" }, { ...request, topics: request.topics.slice(0, 2) },
      { ...request, topics: [zeroHash, id, originTxHash] }, { ...request, data: `${request.data}${"00".repeat(32)}` },
    ];
    for (const log of invalid) expect(correlate(log).runs).toEqual([]);
    expect(correlate(request, { ...completion, data: uintWord(0n) }, { ...completion, logIndex: 2, data: uintWord(5n) },
      { ...alert, data: uintWord(7n) },
    ).runs).toMatchObject([{ outcome: "unobserved", alerts: [] }]);
  });

  it("deduplicates identical chain log identities and discards removed or conflicting copies", () => {
    const duplicate = correlate(request, request, completion, completion, alert, alert).runs;
    expect(duplicate).toHaveLength(1);
    expect(duplicate[0].alerts).toHaveLength(1);
    expect(correlate({ ...request, removed: true }, request).runs).toEqual([]);
    expect(correlate(request, { ...request, blockHash: uintWord(111n) }).runs).toEqual([]);
    expect(correlate(request, { ...request, logIndex: 2 }).runs).toEqual([]);
    expect(correlate(request, completion, { ...completion, removed: true }, alert, { ...alert, removed: true }).runs)
      .toMatchObject([{ outcome: "unobserved", alerts: [] }]);
    expect(correlate(request, completion, { ...completion, transactionHash: uintWord(89n) }).runs)
      .toMatchObject([{ outcome: "unobserved" }]);
  });

  it("reports independently observed alerts without inferring completion, and scopes alerts to the completion transaction when present", () => {
    expect(correlate(request, alert).runs).toMatchObject([{ outcome: "unobserved", completion: undefined, alerts: [{ code: 7 }] }]);
    expect(correlate(request, completion, { ...alert, transactionHash: uintWord(75n) }, { ...alert, logIndex: 2 }).runs)
      .toMatchObject([{ outcome: "completed", alerts: [] }]);
    expect(correlate(request, completion, alert, { ...alert, removed: true }).runs)
      .toMatchObject([{ outcome: "completed", alerts: [] }]);
  });

  it("keeps absent results unobserved even with complete destination coverage", () => {
    const destination = { ...input.destination, coverage: { state: "complete", snapshot: 500n, ranges: [{ fromBlock: 400n, toBlock: 500n }] } } as const;
    expect(correlateRunEvidence({ ...input, destination, logs: [request] }).runs)
      .toMatchObject([{ outcome: "unobserved", completion: undefined, alerts: [] }]);
    expect(correlateRunEvidence({ ...input, destination, logs: [] }).runs).toEqual([]);
  });

  it("distinguishes a local-only flow from a flow whose executor could not be verified", () => {
    const logs = [request, completion, alert];
    expect(correlateRunEvidence({ ...input, logs, destination: { state: "local-only" } })).toMatchObject({
      destination: { state: "local-only" }, runs: [],
    });
    expect(correlateRunEvidence({ ...input, logs, destination: { state: "unverified", chainId: 1301 } })).toMatchObject({
      destination: { state: "unverified" }, runs: [{ outcome: "unobserved", alerts: [] }],
    });
  });
});
