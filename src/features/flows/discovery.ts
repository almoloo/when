import {
  isAddress, isAddressEqual, keccak256, maxUint256, parseAbi, zeroAddress, type Address, type PublicClient,
} from "viem";

import { testnets } from "../../config/chains";
import { lasnaChainId } from "../../config/workflow-release";
import type { TestnetChainId } from "../../lib/blockchain/client";
import { verifyWorkflowFactory } from "../../lib/blockchain/release";
import { actionExecutorAbi, workflowAbi, workflowFactoryAbi } from "../../lib/blockchain/workflow-v1-artifacts";
import { decodeWorkflow } from "../../lib/workflow/codec";

type Reader = Pick<PublicClient, "getChainId" | "getCode" | "getBlockNumber" | "getLogs" | "getBalance" | "readContract">;
export type FlowClients = (chainId: TestnetChainId) => Reader;

const lifecycle = ["Pending", "Active", "Paused", "Ended"] as const;
const pageSize = 6n;
const recentOwnerEntries = 12n;
const createdEvent = workflowFactoryAbi.find((item) => item.type === "event" && item.name === "WorkflowCreated")!;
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

async function feeState(reader: Reader, chainId: TestnetChainId, address: Address) {
  if (await reader.getChainId() !== chainId) throw new Error("RPC network mismatch.");
  const contract = { address: testnets[chainId].service, abi: accounting, args: [address] } as const;
  const [balance, reserves, debt] = await Promise.all([
    reader.getBalance({ address }),
    reader.readContract({ ...contract, functionName: "reserves" }),
    reader.readContract({ ...contract, functionName: "debt" }),
  ]);
  return { chainId, balance, reserves, debt };
}

async function fees(client: FlowClients, address: Address, view: Awaited<ReturnType<typeof summary>>) {
  // Limit series to one chain at a time. Each fee read has at most three concurrent requests.
  const [lasna] = await Promise.allSettled([feeState(client(lasnaChainId), lasnaChainId, address)]);
  const chain = Number(view.destination);
  const configured = chain === 84532 || chain === 1301;
  const hasExecutor = !isAddressEqual(view.executor, zeroAddress);
  let destination: Awaited<ReturnType<typeof feeState>> | null | undefined;
  let enabled: boolean | undefined;
  if (configured && hasExecutor) {
    const reader = client(chain);
    const results = await Promise.allSettled([
      feeState(reader, chain, view.executor),
      reader.readContract({ address: view.executor, abi: actionExecutorAbi, functionName: "enabled" }),
    ]);
    destination = results[0].status === "fulfilled" ? results[0].value : undefined;
    enabled = results[1].status === "fulfilled" ? results[1].value : undefined;
  } else if (view.destination === 0n || configured) {
    destination = null;
  }
  return { lasna: lasna.status === "fulfilled" ? lasna.value : undefined, destination, enabled };
}

export async function discoverOwnerFlows(client: FlowClients, owner: Address, before?: bigint) {
  const reader = client(lasnaChainId);
  const factory = await verifyWorkflowFactory(reader);
  const list = registry(reader, factory, owner);
  const total = await list.count();
  const end = before !== undefined && before < total ? before : total;
  const rows = [];
  let index = end;
  while (index > 0n && end - index < pageSize) {
    index -= 1n;
    let address: Address | undefined;
    try {
      const entry = await list.at(index);
      if (isAddressEqual(entry, zeroAddress)) throw new Error("Empty registry entry.");
      address = entry;
      const view = await summary(reader, address);
      rows.push({ index, address, view, funding: await fees(client, address, view) });
    } catch {
      rows.push({ index, address, view: null, funding: null });
    }
  }
  return { rows, total, next: index > 0n ? index : undefined };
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
  const logs = await reader.getLogs({
    address: factory, event: createdEvent, args: { owner, workflow: address },
    fromBlock: block >= window ? block - window + 1n : 0n, toBlock: block, strict: true,
  }).catch(() => []);
  if (logs.some((log) => isAddressEqual(log.address, factory) &&
      isAddressEqual(log.args.owner, owner) && isAddressEqual(log.args.workflow, address))) return true;
  for (let cursor = count; cursor > 0n && count - cursor < recentOwnerEntries; cursor -= 1n) {
    if (isAddressEqual(await list.at(cursor - 1n), address)) return true;
  }
  return false;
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
  const [config, configHash] = await Promise.all([
    reader.readContract({ ...contract, functionName: "config" }),
    reader.readContract({ ...contract, functionName: "configHash" }),
  ]);
  if (keccak256(config) !== configHash) throw new Error("On-chain config hash mismatch.");

  let workflow: ReturnType<typeof decodeWorkflow> | null;
  try {
    workflow = decodeWorkflow(config);
    if (BigInt(workflow.destinationChainId ?? 0) !== view.destination) workflow = null;
  } catch {
    workflow = null;
  }
  return { state: "found" as const, owner, address, view, funding: await fees(client, address, view), workflow, configHash };
}
