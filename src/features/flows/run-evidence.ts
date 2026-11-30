import { decodeEventLog, type Address, type Hash, type Hex } from "viem";

import type { DestinationChainId } from "../../config/workflow-release";
import type { TestnetChainId } from "../../lib/blockchain/client";
import { actionExecutorAbi, workflowAbi } from "../../lib/blockchain/workflow-v1-artifacts";
import { executionId } from "../../lib/workflow/callback";
import { LASNA_CHAIN_ID, MAX_ACTIONS, ValueKind } from "../../lib/workflow/schema";

export const callbackRequestedEvent = workflowAbi.find((item) => item.type === "event" && item.name === "CallbackRequested")!;
export const executionCompletedEvent = actionExecutorAbi.find((item) => item.type === "event" && item.name === "ExecutionCompleted")!;
export const alertEvent = actionExecutorAbi.find((item) => item.type === "event" && item.name === "Alert")!;

export type BlockRange = { fromBlock: bigint; toBlock: bigint };
export type HistoryCoverage =
  | { state: "unscanned" }
  | { state: "unavailable"; reason: string }
  | { state: "partial" | "complete"; snapshot: bigint; ranges: readonly BlockRange[]; error?: string };

export type HistoryLog = {
  chainId: TestnetChainId;
  address: Address;
  transactionHash: Hash | null;
  blockHash: Hash | null;
  blockNumber: bigint | null;
  logIndex: number | null;
  removed?: boolean;
  topics: readonly Hex[];
  data: Hex;
};

export type LogRef = {
  chainId: TestnetChainId;
  transactionHash: Hash;
  blockHash: Hash;
  blockNumber: bigint;
  logIndex: number;
};

type Destination =
  | { state: "local-only" }
  | { state: "unverified"; chainId: DestinationChainId; coverage?: HistoryCoverage }
  | { state: "bound"; chainId: DestinationChainId; executor: Address; coverage: HistoryCoverage };

const word = /^0x[0-9a-f]{64}$/i;
const events = [callbackRequestedEvent, executionCompletedEvent, alertEvent] as const;

export function decodeHistoryEvent(topics: [Hex, Hex, Hex], data: Hex) {
  const [, , second] = topics;
  const decoded = decodeEventLog({ abi: events, topics, data, strict: true });
  switch (decoded.eventName) {
    case "CallbackRequested":
      return word.test(data) ? decoded : undefined;
    case "ExecutionCompleted":
      return word.test(data) && /^0x0{24}/.test(second) &&
        decoded.args.actionCount >= 1n && decoded.args.actionCount <= BigInt(MAX_ACTIONS) ? decoded : undefined;
    case "Alert":
      return data.length === 194 && /^0x0{56}/.test(second) &&
        BigInt(`0x${data.slice(66, 130)}`) <= BigInt(ValueKind.amount) ? decoded : undefined;
  }
}

function readEvents(logs: readonly HistoryLog[], chainId: TestnetChainId, address: Address) {
  const byIdentity = new Map<string, { log: LogRef; payload: string; decoded: ReturnType<typeof decodeEventLog<typeof events>> } | null>();
  for (const entry of logs) {
    if (entry.chainId !== chainId || typeof entry.address !== "string" || entry.address.toLowerCase() !== address.toLowerCase()) continue;
    if (typeof entry.transactionHash !== "string" || !word.test(entry.transactionHash) || entry.logIndex === null ||
        !Number.isSafeInteger(entry.logIndex) || entry.logIndex < 0) continue;
    const transactionHash = entry.transactionHash.toLowerCase() as Hash;
    const key = `${chainId}:${transactionHash}:${entry.logIndex}`;
    if (entry.removed === true) {
      byIdentity.set(key, null);
      continue;
    }
    if (typeof entry.blockHash !== "string" || !word.test(entry.blockHash) || typeof entry.blockNumber !== "bigint" || entry.blockNumber < 0n) continue;
    if (!Array.isArray(entry.topics) || entry.topics.length !== 3 ||
        !entry.topics.every((topic) => typeof topic === "string" && word.test(topic)) ||
        typeof entry.data !== "string") continue;
    const [selector, first, second] = entry.topics.map((topic) => topic.toLowerCase() as Hex);
    const data = entry.data.toLowerCase() as Hex;
    if (!/^0x(?:[0-9a-f]{64}){1,3}$/.test(data)) continue;

    const log = { chainId, transactionHash, blockHash: entry.blockHash.toLowerCase() as Hash,
      blockNumber: entry.blockNumber, logIndex: entry.logIndex };
    const payload = `${log.blockHash}:${log.blockNumber}:${selector}:${first}:${second}:${data}`;
    const previous = byIdentity.get(key);
    if (previous === null || previous?.payload === payload) continue;
    try {
      const decoded = decodeHistoryEvent([selector, first, second], data);
      if (!decoded) continue;
      byIdentity.set(key, previous ? null : { log, payload, decoded });
    } catch {
      // Unrecognized topics or invalid encoding do not supply evidence.
    }
  }
  return Array.from(byIdentity.values()).filter((entry) => entry !== null);
}

function byExecution<T extends { executionId: Hash }>(entries: readonly T[]) {
  const index = new Map<Hash, T | null>();
  for (const entry of entries) index.set(entry.executionId, index.has(entry.executionId) ? null : entry);
  return index;
}

export function correlateRunEvidence({ workflow, originChainId, destination, reactionCoverage, logs }: {
  workflow: Address;
  originChainId: TestnetChainId;
  destination: Destination;
  reactionCoverage: HistoryCoverage;
  logs: readonly HistoryLog[];
}) {
  const requests = destination.state === "local-only" ? [] : readEvents(logs, LASNA_CHAIN_ID, workflow).flatMap(({ log, decoded }) => {
    if (decoded.eventName !== "CallbackRequested") return [];
    const { executionId: id, originTxHash, originLogIndex } = decoded.args;
    if (id !== executionId(workflow, BigInt(originChainId), originTxHash, originLogIndex)) return [];
    return [{ executionId: id, origin: { chainId: originChainId, transactionHash: originTxHash, logIndex: originLogIndex }, reaction: log }];
  });
  const outcomes = destination.state === "bound" ? readEvents(logs, destination.chainId, destination.executor) : [];
  const completions = byExecution(outcomes.flatMap(({ log, decoded }) => {
    if (decoded.eventName !== "ExecutionCompleted" || decoded.args.workflow.toLowerCase() !== workflow.toLowerCase()) return [];
    return [{ executionId: decoded.args.executionId, actionCount: decoded.args.actionCount, log }];
  }));

  const alerts = new Map<Hash, { log: LogRef; code: number; message: Hex; detailKind: number; detail: Hex }[]>();
  for (const { log, decoded } of outcomes) {
    if (decoded.eventName !== "Alert") continue;
    const { executionId: id, ...args } = decoded.args;
    const matches = alerts.get(id) ?? [];
    matches.push({ ...args, log });
    alerts.set(id, matches);
  }

  const runs = Array.from(byExecution(requests).values()).flatMap((request) => {
    if (!request) return [];
    const completion = completions.get(request.executionId) ?? undefined;
    const matchingAlerts = (alerts.get(request.executionId) ?? []).filter(({ log }) => !completion || (
      log.transactionHash === completion.log.transactionHash && log.blockHash === completion.log.blockHash &&
      log.logIndex < completion.log.logIndex
    ));
    return [{ ...request, outcome: completion ? "completed" as const : "unobserved" as const, completion, alerts: matchingAlerts }];
  });
  return { reactionCoverage, destination, runs };
}

export type RunEvidence = ReturnType<typeof correlateRunEvidence>["runs"][number];
