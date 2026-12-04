import { isAddressEqual, numberToHex, toEventSelector, zeroAddress, type Address, type Hash, type Hex, type PublicClient } from "viem";
import { z } from "zod";

import { testnets } from "../../config/chains";
import { lasnaChainId, type DestinationChainId } from "../../config/workflow-release";
import { createWorkflowPublicClient, type TestnetChainId } from "../../lib/blockchain/client";
import { readWorkflowStartBlock, type FoundFlow } from "./discovery";
import { executionId } from "../../lib/workflow/callback";
import { readExecutorBinding } from "./executor-binding";
import {
  alertEvent, callbackRequestedEvent, correlateRunEvidence, decodeHistoryEvent, executionCompletedEvent,
  type BlockRange, type HistoryCoverage, type HistoryLog, type RunEvidence,
} from "./run-evidence";

type Reader = Pick<PublicClient, "getChainId" | "getBlockNumber" | "getLogs" | "getTransactionReceipt" | "readContract" | "request">;
type Clients = (chainId: TestnetChainId) => Reader;
type Scan = {
  snapshot?: bigint;
  lowerBound?: bigint;
  next?: bigint;
  ranges: BlockRange[];
  logs: HistoryLog[];
  error?: string;
};

const requestTopic = toEventSelector(callbackRequestedEvent);
const outcomeTopics = [toEventSelector(executionCompletedEvent), toEventSelector(alertEvent)];
const emptyScan = (): Scan => ({ ranges: [], logs: [] });
const errorMessage = "Couldn’t read this block range. Try again.";
const hash = z.custom<Hash>((value) => typeof value === "string" && /^0x[0-9a-f]{64}$/i.test(value));
const quantity = z.string().regex(/^0x(?:0|[1-9a-f][0-9a-f]{0,63})$/i).transform(BigInt);
const rpcLog = z.object({
  address: z.custom<Address>((value) => typeof value === "string" && /^0x[0-9a-f]{40}$/i.test(value)),
  transactionHash: hash,
  blockHash: hash,
  blockNumber: quantity,
  logIndex: quantity.transform(Number).refine(Number.isSafeInteger),
  topics: z.tuple([hash, hash, hash]),
  data: z.custom<`0x${string}`>((value) => typeof value === "string" && /^0x(?:[0-9a-f]{2})*$/i.test(value)),
  removed: z.boolean().optional(),
});
const rpcLogs = z.array(rpcLog);

export async function readOriginBlock(origin: RunEvidence["origin"], client: Clients = createWorkflowPublicClient) {
  const reader = client(origin.chainId);
  if (await reader.getChainId() !== origin.chainId) return;
  const receipt = await reader.getTransactionReceipt({ hash: origin.transactionHash });
  const transaction = origin.transactionHash.toLowerCase();
  if (receipt.status !== "success" || receipt.transactionHash.toLowerCase() !== transaction ||
      !hash.safeParse(receipt.blockHash).success || typeof receipt.blockNumber !== "bigint" || receipt.blockNumber < 0n) return;
  const match = receipt.logs.some((log) => !log.removed && Number.isSafeInteger(log.logIndex) &&
    BigInt(log.logIndex) === origin.logIndex && log.transactionHash?.toLowerCase() === transaction &&
    log.blockNumber === receipt.blockNumber && log.blockHash?.toLowerCase() === receipt.blockHash.toLowerCase());
  if (match) return receipt.blockNumber;
}

async function readPage(reader: Reader, chainId: TestnetChainId, address: Address, range: BlockRange, originChainId: TestnetChainId, id?: Hash): Promise<HistoryLog[]> {
  const selectors = chainId === lasnaChainId ? [requestTopic] : outcomeTopics;
  const logs = rpcLogs.parse(await reader.request({
    method: "eth_getLogs",
    params: [{ address, fromBlock: numberToHex(range.fromBlock), toBlock: numberToHex(range.toBlock),
      topics: [chainId === lasnaChainId ? requestTopic : outcomeTopics, ...(id ? [id] : [])] }],
  }, { retryCount: 0 }));
  if (logs.some((log) => !isAddressEqual(address, log.address) || log.blockNumber < range.fromBlock ||
      log.blockNumber > range.toBlock || !selectors.some((selector) => selector === log.topics[0].toLowerCase()))) {
    throw new Error("The RPC returned logs outside the requested filter.");
  }
  for (const log of logs) {
    if (log.removed) continue;
    const topics = log.topics.map((topic) => topic.toLowerCase() as Hex) as [Hex, Hex, Hex];
    const decoded = decodeHistoryEvent(topics, log.data.toLowerCase() as Hex);
    if (!decoded || (id && decoded.args.executionId !== id) ||
        (decoded.eventName === "CallbackRequested" &&
          decoded.args.executionId !== executionId(address, BigInt(originChainId), decoded.args.originTxHash, decoded.args.originLogIndex))) {
      throw new Error("The RPC returned invalid execution evidence.");
    }
  }
  logs.sort((a, b) => a.blockNumber === b.blockNumber ? b.logIndex - a.logIndex : a.blockNumber > b.blockNumber ? -1 : 1);
  return logs.map((log) => ({ ...log, chainId }));
}

const blockClock = z.object({ number: quantity, hash, timestamp: quantity });

async function readBlockClock(reader: Reader, blockNumber: bigint) {
  const block = blockClock.parse(await reader.request({
    method: "eth_getBlockByNumber", params: [numberToHex(blockNumber), false],
  }, { retryCount: 0 }));
  if (block.number !== blockNumber) throw new Error("The RPC returned a different block.");
  return { ...block, hash: block.hash.toLowerCase() };
}

async function deploymentBlock(reader: Reader, transactionHash: Hash, executor: Address) {
  const receipt = await reader.getTransactionReceipt({ hash: transactionHash });
  if (receipt.transactionHash.toLowerCase() === transactionHash.toLowerCase() && receipt.status === "success" &&
      receipt.to === null && receipt.contractAddress && isAddressEqual(executor, receipt.contractAddress) &&
      typeof receipt.blockNumber === "bigint" && receipt.blockNumber > 0n && hash.safeParse(receipt.blockHash).success) {
    return receipt.blockNumber;
  }
}

function coverage(scan: Scan): HistoryCoverage {
  if (scan.snapshot === undefined) return scan.error ? { state: "unavailable", reason: scan.error } : { state: "unscanned" };
  return {
    state: scan.lowerBound !== undefined && scan.next === undefined && !scan.error ? "complete" : "partial",
    snapshot: scan.snapshot, ranges: scan.ranges, error: scan.error,
  };
}

async function advanceScan(scan: Scan, reader: Reader, chainId: TestnetChainId, address: Address, {
  verify, startInRange, deploymentTx, originChainId,
}: {
  verify: () => Promise<unknown>;
  originChainId: TestnetChainId;
  startInRange?: (range: BlockRange) => Promise<bigint | undefined>;
  deploymentTx?: Hash;
}): Promise<Scan> {
  if (scan.snapshot === undefined) {
    try {
      await verify();
      const snapshot = await reader.getBlockNumber({ cacheTime: 0 });
      if (typeof snapshot !== "bigint" || snapshot < 1n) throw new Error("Invalid chain head.");
      const start = deploymentTx ? await deploymentBlock(reader, deploymentTx, address).catch(() => undefined) : undefined;
      const lowerBound = start !== undefined && start <= snapshot ? start : undefined;
      scan = { ...scan, snapshot, next: snapshot, lowerBound };
    } catch {
      return { ...scan, error: "Couldn’t verify this chain or read its history. Try again." };
    }
  }
  if (scan.next === undefined) return scan;

  const floor = scan.lowerBound ?? 1n;
  const windowStart = scan.next - BigInt(testnets[chainId].logWindow) + 1n;
  const range = { fromBlock: windowStart > floor ? windowStart : floor, toBlock: scan.next };
  try {
    const page = await readPage(reader, chainId, address, range, originChainId);
    const start = scan.lowerBound ?? await startInRange?.(range).catch(() => undefined);
    const fromBlock = start !== undefined && start > range.fromBlock ? start : range.fromBlock;
    return {
      snapshot: scan.snapshot,
      lowerBound: start,
      next: fromBlock > (start ?? 1n) ? fromBlock - 1n : undefined,
      ranges: [...scan.ranges, { ...range, fromBlock }],
      logs: [...scan.logs, ...page.filter((log) => log.blockNumber !== null && log.blockNumber >= fromBlock)],
    };
  } catch {
    return { ...scan, error: errorMessage };
  }
}

export function createRunHistory(flow: FoundFlow, {
  client = createWorkflowPublicClient, signal, executorDeploymentTx,
}: { client?: Clients; signal?: AbortSignal; executorDeploymentTx?: Hash } = {}) {
  if (!flow.workflow) return undefined;
  const originChainId = flow.workflow.trigger.kind === "scheduled" ? lasnaChainId : flow.workflow.trigger.chainId;
  const chain = flow.workflow.destinationChainId;
  const executor = flow.view.executor;
  const lasna = client(lasnaChainId);
  const destination = chain !== null && !isAddressEqual(executor, zeroAddress) ? client(chain) : undefined;
  let reactionScan = emptyScan();
  let destinationScan = emptyScan();
  let targetedScans = new Map<Hash, { logs: HistoryLog[]; ranges: BlockRange[] }>();
  let revision = 0;
  let pending: ReturnType<typeof read> | undefined;

  async function read(reset: boolean, current: () => boolean) {
    if (!current()) return;
    const reaction = chain === null ? emptyScan() : await advanceScan(reset ? emptyScan() : reactionScan, lasna, lasnaChainId, flow.address, {
      originChainId,
      verify: async () => {
        if (await lasna.getChainId() !== lasnaChainId) throw new Error("The RPC returned the wrong chain.");
      },
      startInRange: ({ fromBlock, toBlock }) => readWorkflowStartBlock(lasna, flow, fromBlock, toBlock),
    });
    if (!current()) return;
    const outcome = destination && chain !== null
      ? await advanceScan(reset ? emptyScan() : destinationScan, destination, chain, executor, {
        verify: () => readExecutorBinding(destination, flow, chain, executor), deploymentTx: executorDeploymentTx, originChainId,
      })
      : emptyScan();
    if (!current()) return;
    reactionScan = reaction;
    destinationScan = outcome;
    if (reset) targetedScans = new Map();
    return result();
  }

  function result() {
    const reaction = reactionScan;
    const outcome = destinationScan;
    return {
      ...correlateRunEvidence({ workflow: flow.address, originChainId, reactionCoverage: coverage(reaction),
        destination: destinationState(chain, executor, outcome), logs: [...reaction.logs, ...outcome.logs, ...Array.from(targetedScans.values(), (scan) => scan.logs).flat()] }),
      targetedRanges: new Map<Hash, readonly BlockRange[]>(Array.from(targetedScans, ([id, scan]) => [id, scan.ranges])),
      reactionCursor: reaction.next,
      destinationCursor: outcome.next,
      reactionStartBlock: reaction.lowerBound,
      destinationStartBlock: outcome.lowerBound,
    };
  }

  function run(reset: boolean) {
    if (pending && !reset) return pending;
    const request = ++revision;
    const current = () => request === revision && !signal?.aborted;
    // A refresh starts a fresh snapshot. Old windows and orphaned logs cannot survive it.
    const scan = () => read(reset, current);
    const result = pending ? pending.then(scan, scan) : scan();
    pending = result;
    const clear = () => { if (pending === result) pending = undefined; };
    void result.then(clear, clear);
    return result;
  }

  async function lookupOutcome(run: RunEvidence) {
    if (!destination || chain === null || pending || signal?.aborted) return;
    const currentRevision = revision;
    const current = () => currentRevision === revision && !signal?.aborted;
    await readExecutorBinding(destination, flow, chain, executor);
    const clock = await readBlockClock(lasna, run.reaction.blockNumber);
    if (clock.hash !== run.reaction.blockHash) throw new Error("Reaction block changed. Refresh history.");
    const head = await destination.getBlockNumber({ cacheTime: 0 });
    if (head < 1n) throw new Error("Invalid destination head.");
    // Bracket from the head to avoid querying distant history for a recent run.
    let low = head;
    let high = head;
    const target = clock.timestamp - 30n;
    for (let distance = 256n, i = 0; current() && i < 32; distance *= 2n, i += 1) {
      const probe = head > distance ? head - distance : 1n;
      if ((await readBlockClock(destination, probe)).timestamp < target) {
        low = probe + 1n;
        break;
      }
      high = probe;
      low = probe;
      if (probe === 1n) break;
      if (i === 31) throw new Error("Couldn’t bracket the destination time.");
    }
    for (let i = 0; current() && low < high && i < 40; i += 1) {
      const mid = (low + high) / 2n;
      if ((await readBlockClock(destination, mid)).timestamp < target) low = mid + 1n;
      else high = mid;
    }
    if (!current()) return;
    if (low !== high) throw new Error("Couldn’t locate a destination block near the reaction.");
    const width = BigInt(testnets[chain].logWindow);
    const logs: HistoryLog[] = [];
    const ranges: BlockRange[] = [];
    // Keep the targeted search bounded. A delayed outcome may still appear through ordinary pagination.
    for (let page = 0; current() && page < 4 && low <= head; page += 1) {
      const end = low + width - 1n;
      const toBlock = end > head ? head : end;
      const range = { fromBlock: low, toBlock };
      const found = await readPage(destination, chain, executor, range, originChainId, run.executionId);
      ranges.push(range);
      logs.push(...found);
      if (found.some((log) => !log.removed && log.topics[0].toLowerCase() === outcomeTopics[0])) break;
      low = toBlock + 1n;
    }
    if (!current()) return;
    targetedScans.set(run.executionId, { logs, ranges });
    return result();
  }

  return { loadMore: () => run(false), refresh: () => run(true), lookupOutcome };
}

function destinationState(chainId: DestinationChainId | null, executor: Address, scan: Scan) {
  if (chainId === null) return { state: "local-only" } as const;
  if (scan.snapshot === undefined) {
    return { state: "unverified", chainId, coverage: coverage(scan) } as const;
  }
  return { state: "bound", chainId, executor, coverage: coverage(scan) } as const;
}

export type HistoryResult = NonNullable<Awaited<ReturnType<NonNullable<ReturnType<typeof createRunHistory>>["loadMore"]>>>;
