import {
  isAddress, isAddressEqual, keccak256, maxUint256, parseAbi, zeroAddress, type Address, type PublicClient,
} from "viem";

import { testnets } from "../../config/chains";
import { lasnaChainId } from "../../config/workflow-release";
import type { TestnetChainId } from "../../lib/blockchain/client";
import { verifyWorkflowFactory } from "../../lib/blockchain/release";
import { workflowAbi, workflowFactoryAbi } from "../../lib/blockchain/workflow-v1-artifacts";
import { decodeWorkflow } from "../../lib/workflow/codec";
import { readExecutorBinding } from "./executor-binding";

type Reader = Pick<PublicClient, "getChainId" | "getCode" | "getBlockNumber" | "getLogs" | "getBalance" | "readContract">;
export type FlowClients = (chainId: TestnetChainId) => Reader;

const lifecycle = ["Pending", "Active", "Paused", "Ended"] as const;
export const ownerFlowPageSize = 6;
const recentOwnerEntries = 12n;
const createdEvent = workflowFactoryAbi.find((item) => item.type === "event" && item.name === "WorkflowCreated")!;
export type FoundFlow = Extract<Awaited<ReturnType<typeof readPublicFlow>>, { state: "found" }>;
const accounting = parseAbi([
  "function reserves(address account) view returns (uint256)",
  "function debt(address account) view returns (uint256)",
]);

export function publicFlowLocation(chainId: string, address: string, index?: string) {
  if (chainId !== String(lasnaChainId) || !isAddress(address) || isAddressEqual(address, zeroAddress)) return;
  if (index !== undefined && !/^(0|[1-9]\d{0,77})$/.test(index)) return;
  const parsed = index === undefined ? undefined : BigInt(index);
  if (parsed !== undefined && parsed > maxUint256) return;
  return { address, index: parsed };
}

export function publicFlowHref(address: Address, index?: bigint) {
  return `/flows/${lasnaChainId}/${address}${index === undefined ? "" : `?index=${index}`}`;
}

function registry(reader: Reader, factory: Address, owner: Address) {
  const contract = { address: factory, abi: workflowFactoryAbi } as const;
  return {
    count: () => reader.readContract({ ...contract, functionName: "workflowCount", args: [owner] }),
    at: (index: bigint) => reader.readContract({ ...contract, functionName: "workflowAt", args: [owner, index] }),
  };
}

async function summary(reader: Reader, address: Address) {
  const contract = { address, abi: workflowAbi } as const;
  const [status, requestedCount, lastRequestedAt, destination, executor] = await Promise.all([
    reader.readContract({ ...contract, functionName: "status" }),
    reader.readContract({ ...contract, functionName: "requestedCount" }),
    reader.readContract({ ...contract, functionName: "lastRequestedAt" }),
    reader.readContract({ ...contract, functionName: "destinationChainId" }),
    reader.readContract({ ...contract, functionName: "executor" }),
  ]);
  const state = lifecycle[status];
  if (!state) throw new Error("Unsupported workflow lifecycle.");
  return { state, requestedCount, lastRequestedAt, executor, destination };
}

function feeCalls(reader: Reader, chainId: TestnetChainId, address: Address) {
  const contract = { address: testnets[chainId].service, abi: accounting, args: [address] } as const;
  return [
    reader.getBalance({ address }),
    reader.readContract({ ...contract, functionName: "reserves" }),
    reader.readContract({ ...contract, functionName: "debt" }),
  ] as const;
}

export async function readFeeState(reader: Reader, chainId: TestnetChainId, address: Address) {
  if (await reader.getChainId() !== chainId) throw new Error("RPC network mismatch.");
  const [balance, reserves, debt] = await Promise.all(feeCalls(reader, chainId, address));
  return { chainId, balance, reserves, debt };
}

async function readListFeeAmounts(reader: Reader, chainId: TestnetChainId, address: Address) {
  if (await reader.getChainId() !== chainId) throw new Error("RPC network mismatch.");
  const [balance, reserves, debt] = await Promise.allSettled(feeCalls(reader, chainId, address));
  return {
    balance: balance.status === "fulfilled" ? balance.value : undefined,
    reserves: reserves.status === "fulfilled" ? reserves.value : undefined,
    debt: debt.status === "fulfilled" ? debt.value : undefined,
  };
}

export type ListFeeAmounts = Awaited<ReturnType<typeof readListFeeAmounts>>;
export type ListFunding = {
  lasna?: ListFeeAmounts;
  destination:
    | { state: "local" | "unbound" | "unsupported" | "unverified" }
    | { state: "bound"; chainId: 84532 | 1301; fees?: ListFeeAmounts; enabled?: boolean };
};

async function fees(client: FlowClients, identity: Pick<FoundFlow, "owner" | "address" | "view">): Promise<ListFunding> {
  const { address, view } = identity;
  const lasnaReader = client(lasnaChainId);
  const lasna = await readListFeeAmounts(lasnaReader, lasnaChainId, address).catch(() => undefined);
  const chain = Number(view.destination);
  if (view.destination === 0n) return { lasna, destination: { state: "local" } };
  if (chain !== 84532 && chain !== 1301) return { lasna, destination: { state: "unsupported" } };
  if (isAddressEqual(view.executor, zeroAddress)) return { lasna, destination: { state: "unbound" } };
  const reader = client(chain);
  const binding = await readConfig(lasnaReader, address, view.destination).then((config) =>
    readExecutorBinding(reader, { ...identity, ...config }, chain, view.executor)).catch(() => undefined);
  if (!binding) return { lasna, destination: { state: "unverified" } };
  const [feeAmounts, enabled] = await Promise.all([
    readListFeeAmounts(reader, chain, binding.address).catch(() => undefined),
    reader.readContract({ ...binding, functionName: "enabled" }).catch(() => undefined),
  ]);
  return { lasna, destination: { state: "bound", chainId: chain, fees: feeAmounts, enabled } };
}

export async function discoverOwnerFlows(client: FlowClients, owner: Address, before?: bigint) {
  const reader = client(lasnaChainId);
  const factory = await verifyWorkflowFactory(reader);
  const list = registry(reader, factory, owner);
  const total = await list.count();
  const end = before !== undefined && before < total ? before : total;
  const rows = [];
  let index = end;
  while (index > 0n && end - index < BigInt(ownerFlowPageSize)) {
    index -= 1n;
    let address: Address | undefined;
    try {
      const entry = await list.at(index);
      if (isAddressEqual(entry, zeroAddress)) throw new Error("Empty registry entry.");
      address = entry;
      const view = await summary(reader, address);
      rows.push({ index, address, view, funding: await fees(client, { owner, address, view }) });
    } catch {
      rows.push({ index, address, view: null, funding: null });
    }
  }
  return {
    rows,
    total,
    range: rows.length ? { first: total - end + 1n, last: total - index } : undefined,
    next: index > 0n ? index : undefined,
  };
}

async function isRegistered(reader: Reader, factory: Address, address: Address, owner: Address, index?: bigint) {
  const list = registry(reader, factory, owner);
  const count = await list.count();
  if (index !== undefined && index < count && isAddressEqual(await list.at(index), address)) return true;
  if (index !== undefined) return false;

  // Older entries open through the exact index from My Flows. For bare URLs,
  // check one bounded creation-log window, then the most recent owner entries.
  const block = await reader.getBlockNumber();
  const window = BigInt(testnets[lasnaChainId].logWindow);
  const logs = await workflowCreatedLogs(reader, factory, owner, address,
    block >= window ? block - window + 1n : 0n, block).catch(() => []);
  if (logs.length > 0) return true;
  for (let cursor = count; cursor > 0n && count - cursor < recentOwnerEntries; cursor -= 1n) {
    if (isAddressEqual(await list.at(cursor - 1n), address)) return true;
  }
  return false;
}

async function workflowCreatedLogs(reader: Pick<Reader, "getLogs">, factory: Address, owner: Address, workflow: Address,
  fromBlock: bigint, toBlock: bigint) {
  const logs = await reader.getLogs({
    address: factory, event: createdEvent, args: { owner, workflow },
    fromBlock, toBlock, strict: true,
  });
  return logs.filter((log) => isAddressEqual(log.address, factory) && isAddressEqual(log.args.owner, owner) &&
    isAddressEqual(log.args.workflow, workflow) && typeof log.blockNumber === "bigint" &&
    log.blockNumber >= fromBlock && log.blockNumber <= toBlock && log.blockHash && log.transactionHash && !log.removed);
}

export async function readWorkflowStartBlock(reader: Pick<Reader, "getLogs">, flow: FoundFlow, fromBlock: bigint, toBlock: bigint) {
  const logs = await workflowCreatedLogs(reader, flow.factory, flow.owner, flow.address, fromBlock, toBlock);
  const matches = logs.filter((log) => log.args.configHash === flow.configHash);
  const [first] = matches;
  if (first && matches.every((log) => log.blockHash === first.blockHash && log.transactionHash === first.transactionHash &&
    log.logIndex === first.logIndex && log.blockNumber === first.blockNumber)) return first.blockNumber ?? undefined;
}

export async function readPublicFlow(client: FlowClients, address: Address, index?: bigint) {
  const reader = client(lasnaChainId);
  const factory = await verifyWorkflowFactory(reader);
  const code = await reader.getCode({ address });
  if (!code || code === "0x") return { state: "unknown" as const };
  const contract = { address, abi: workflowAbi } as const;
  const owner = await reader.readContract({ ...contract, functionName: "owner" }).catch(() => undefined);
  if (!owner || !await isRegistered(reader, factory, address, owner, index)) {
    return { state: "unknown" as const };
  }

  const view = await summary(reader, address);
  const config = await readConfig(reader, address, view.destination);
  return { state: "found" as const, factory, owner, address, view,
    funding: { lasna: await readFeeState(reader, lasnaChainId, address).catch(() => undefined) }, ...config };
}

async function readConfig(reader: Reader, address: Address, destination: bigint) {
  const contract = { address, abi: workflowAbi } as const;
  const [config, configHash] = await Promise.all([
    reader.readContract({ ...contract, functionName: "config" }),
    reader.readContract({ ...contract, functionName: "configHash" }),
  ]);
  if (keccak256(config) !== configHash) throw new Error("On-chain config hash mismatch.");

  let workflow: ReturnType<typeof decodeWorkflow> | null;
  try {
    workflow = decodeWorkflow(config);
    if (BigInt(workflow.destinationChainId ?? 0) !== destination) workflow = null;
  } catch {
    workflow = null;
  }
  return { workflow, configHash };
}
