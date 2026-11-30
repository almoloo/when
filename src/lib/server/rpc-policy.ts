import {
  decodeAbiParameters, encodeAbiParameters, erc20Abi, parseAbi, toFunctionSelector, isAddressEqual,
  type Abi, type AbiFunction, type AbiParameter, type Address, type Hex,
} from "viem";
import { z } from "zod";

import { testnets } from "../../config/chains";
import type { TestnetChainId } from "../blockchain/client";
import {
  actionExecutorAbi, actionExecutorBytecode, savingsVaultAbi, workflowAbi, workflowFactoryAbi,
} from "../blockchain/workflow-v1-artifacts";

const quantity = z.string().regex(/^0x(?:0|[1-9a-fA-F][0-9a-fA-F]{0,63})$/, { abort: true });
const address = z.string().regex(/^0x[\da-f]{40}$/i);
const hash = z.string().regex(/^0x[\da-f]{64}$/i);
const data = z.string().max(36_000).regex(/^0x(?:[\da-f]{2})*$/i);
const block = z.union([quantity, z.enum(["latest", "pending", "earliest", "safe", "finalized"])]);
const maxSimulationGas = 5_000_000n;
const transaction = z.strictObject({
  from: address.optional(),
  to: address.optional(),
  data: data.optional(),
  value: quantity.optional(),
  gas: quantity.refine((value) => BigInt(value) <= maxSimulationGas).optional(),
});

const requestEnvelope = z.strictObject({
  jsonrpc: z.literal("2.0"),
  id: z.union([z.int(), z.string().min(1).max(64)]),
  method: z.string().max(48),
  params: z.array(z.unknown()).max(3).default([]),
});

const topic = z.union([hash, z.array(hash).min(1).max(4)]);
const logParams = z.tuple([z.strictObject({
  address: z.union([address, z.array(address).min(1).max(4)]),
  fromBlock: quantity,
  toBlock: quantity,
  topics: z.tuple([
    topic,
  ], topic.nullable()).refine((topics) => topics.length <= 4),
})]);

const reads = new Map<string, AbiFunction>();
const writes = new Map<string, AbiFunction>();
const supportedAbis: readonly Abi[] = [
  workflowFactoryAbi, workflowAbi, actionExecutorAbi, savingsVaultAbi,
  erc20Abi.filter((item) => ["balanceOf", "allowance", "decimals", "approve", "transfer"].includes(item.name)),
  parseAbi([
    "function debt(address) view returns (uint256)",
    "function reserves(address) view returns (uint256)",
    "function depositTo(address) payable",
  ]),
];
const simulatedWrites = new Set([
  "create", "activate", "pause", "resume", "withdrawNative", "setEnabled", "withdrawToken", "approve", "transfer", "depositTo",
]);
for (const abi of supportedAbis) {
  for (const item of abi) {
    if (item.type !== "function") continue;
    if (item.stateMutability === "view" || item.stateMutability === "pure") {
      reads.set(toFunctionSelector(item), item);
    } else if (simulatedWrites.has(item.name)) {
      writes.set(toFunctionSelector(item), item);
    }
  }
}

const accountingMethods = new Set(["debt", "reserves", "depositTo"]);
const executorConstructor = actionExecutorAbi.find((item) => item.type === "constructor");

// Canonical arguments keep the proxy's accepted simulations aligned with the pinned ABIs.
function hasCanonicalArguments(inputs: readonly AbiParameter[], args: Hex) {
  if ((args.length - 2) % 64 !== 0) return false;
  try {
    return encodeAbiParameters(inputs, decodeAbiParameters(inputs, args)) === args.toLowerCase();
  } catch {
    return false;
  }
}

const schemas: Partial<Record<string, z.ZodType<unknown[]>>> = {
  eth_chainId: z.tuple([]),
  eth_blockNumber: z.tuple([]),
  eth_gasPrice: z.tuple([]),
  eth_maxPriorityFeePerGas: z.tuple([]),
  eth_feeHistory: z.tuple([
    quantity.refine((value) => BigInt(value) > 0n && BigInt(value) <= 10n),
    block,
    z.array(z.number().min(0).max(100)).max(5).refine((values) => (
      values.every((value, index) => index === 0 || value >= values[index - 1])
    )),
  ]),
  eth_getBalance: z.tuple([address, block]),
  eth_getCode: z.tuple([address, block]),
  eth_getTransactionCount: z.tuple([address, block]),
  eth_getTransactionReceipt: z.tuple([hash]),
  eth_getTransactionByHash: z.tuple([hash]),
  eth_getBlockByNumber: z.tuple([block, z.boolean()]),
};

export function parseRpcRequest(input: unknown) {
  return requestEnvelope.safeParse(input);
}

export function checkedParams(chainId: TestnetChainId, method: string, params: unknown[]): unknown[] | undefined {
  if (method === "eth_getLogs") {
    const parsed = logParams.safeParse(params);
    if (!parsed.success) return;
    const [{ fromBlock, toBlock }] = parsed.data;
    const width = BigInt(toBlock) - BigInt(fromBlock) + 1n;
    if (width > 0n && width <= BigInt(testnets[chainId].logWindow)) return parsed.data;
    return;
  }

  if (method === "eth_call" || method === "eth_estimateGas") {
    if (params.length < 1 || params.length > 2) return;
    const tx = transaction.safeParse(params[0]);
    const at = block.safeParse(params[1] ?? "latest");
    if (!tx.success || !at.success || (params.length === 2 && params[1] == null)) return;
    const { to, from, data: calldata = "0x" } = tx.data;
    if (!to) {
      if (chainId === 5318007 || !from || !calldata.toLowerCase().startsWith(actionExecutorBytecode)) return;
      if (!executorConstructor || !hasCanonicalArguments(
        executorConstructor.inputs, `0x${calldata.slice(actionExecutorBytecode.length)}`,
      )) return;
    } else if (calldata === "0x") {
      if (!from || method !== "eth_estimateGas") return;
    } else {
      const selector = calldata.slice(0, 10).toLowerCase();
      const operation = reads.get(selector) ?? (from ? writes.get(selector) : undefined);
      if (!operation || !hasCanonicalArguments(operation.inputs, `0x${calldata.slice(10)}`)) return;
      if (accountingMethods.has(operation.name) && !isAddressEqual(to as Address, testnets[chainId].service)) return;
    }
    const boundedTx = { ...tx.data, gas: tx.data.gas ?? `0x${maxSimulationGas.toString(16)}` };
    return params.length === 2 || method === "eth_call" ? [boundedTx, at.data] : [boundedTx];
  }

  const schema = Object.hasOwn(schemas, method) ? schemas[method] : undefined;
  const parsed = schema?.safeParse(params);
  return parsed?.success ? parsed.data : undefined;
}
