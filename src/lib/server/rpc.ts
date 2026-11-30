import { z } from "zod";

import { testnets } from "../../config/chains";
import type { TestnetChainId } from "../blockchain/client";
import { checkedParams, parseRpcRequest } from "./rpc-policy";

const maxRequestBytes = 40 * 1024;
const maxResponseBytes = 1024 * 1024;
const upstreamTimeoutMs = 5_000;
const maxInFlight = 6;
const requestsPerMinute = 120;

const upstreamUrl = z.url({ protocol: /^https$/ }).refine((value) => {
  const url = new URL(value);
  return !url.username && !url.password && !url.hash;
});

const upstreamResponse = z.strictObject({
  jsonrpc: z.literal("2.0"),
  id: z.literal(1),
  result: z.unknown(),
});

function rpcError(id: string | number | null, code: number, message: string, status = 200) {
  return Response.json({ jsonrpc: "2.0", id, error: { code, message } }, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

async function readJson(message: Request | Response, limit: number) {
  const declaredSize = message.headers.get("content-length");
  if (declaredSize && Number(declaredSize) > limit) {
    await message.body?.cancel();
    throw new RangeError("Body too large");
  }
  const reader = message.body?.getReader();
  if (!reader) throw new SyntaxError("Missing body");

  try {
    let size = 0;
    const chunks: Uint8Array[] = [];
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        await reader.cancel();
        throw new RangeError("Body too large");
      }
      chunks.push(value);
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)) as unknown;
  } finally {
    reader.releaseLock();
  }
}

// Ethereum wire fields used by receipt reconciliation, history and fee reads.
const resultKeys = new Set([
  "accessList", "address", "authorizationList", "baseFeePerBlobGas", "baseFeePerGas",
  "blobGasPrice", "blobGasUsed", "blobGasUsedRatio", "blobVersionedHashes", "blockHash",
  "blockNumber", "blockTimestamp", "blockTimestampMs", "chainId", "contractAddress", "cumulativeGasUsed", "daFootprintGasScalar", "data",
  "depositNonce", "depositReceiptVersion", "difficulty", "effectiveGasPrice", "excessBlobGas",
  "extraData", "from", "gas", "gasLimit", "gasPrice", "gasUsed", "gasUsedRatio", "hash",
  "input", "l1BaseFeeScalar", "l1BlobBaseFee", "l1BlobBaseFeeScalar", "l1Fee", "l1FeeScalar",
  "l1GasPrice", "l1GasUsed", "logIndex", "logs", "logsBloom", "maxFeePerBlobGas", "maxFeePerGas",
  "maxPriorityFeePerGas", "miner", "mixHash", "nonce", "number", "oldestBlock", "operatorFeeConstant",
  "operatorFeeScalar", "parentBeaconBlockRoot", "parentHash", "r", "receiptsRoot", "removed",
  "requestsHash", "reward", "root", "s", "sha3Uncles", "size", "sourceHash", "stateRoot", "status",
  "storageKeys", "timestamp", "to", "topics", "totalDifficulty", "transactionHash",
  "transactionIndex", "transactions", "transactionsRoot", "type", "uncles", "v", "validatorIndex",
  "value", "withdrawals", "withdrawalsRoot", "amount", "index", "mint", "yParity",
]);

type RpcValue = null | number | boolean | string | RpcValue[] | { [key: string]: RpcValue };

// Keep recognized chain fields and discard provider-specific extensions such as
// Lasna's receipt error details. Reject unexpected data in recognized fields.
function cleanRpcValue(value: unknown, depth = 0, field?: string): RpcValue {
  if (depth > 10) throw new Error("Invalid RPC result depth");
  if (value === null || typeof value === "number" || typeof value === "boolean") return value;
  if (typeof value === "string") {
    if (/^0x[\da-f]*$/i.test(value) || (field === "l1FeeScalar" && /^\d{1,20}(?:\.\d{1,20})?$/.test(value))) {
      return value;
    }
  } else if (Array.isArray(value)) {
    return value.map((entry) => cleanRpcValue(entry, depth + 1));
  } else if (value && typeof value === "object") {
    const result: { [key: string]: RpcValue } = {};
    for (const [key, entry] of Object.entries(value)) {
      if (resultKeys.has(key)) result[key] = cleanRpcValue(entry, depth + 1, key);
    }
    return result;
  }
  throw new Error("Invalid RPC result field");
}

const nullableObjects = new Set(["eth_getTransactionReceipt", "eth_getTransactionByHash", "eth_getBlockByNumber"]);
function cleanRpcResult(method: string, value: unknown) {
  if (method === "eth_getLogs" && Array.isArray(value)) return cleanRpcValue(value);
  if (nullableObjects.has(method) || method === "eth_feeHistory") {
    if (value === null && nullableObjects.has(method)) return null;
    if (value && typeof value === "object" && !Array.isArray(value)) return cleanRpcValue(value);
  } else if (typeof value === "string" && /^0x[\da-f]*$/i.test(value)) {
    return value;
  }
  throw new Error("Invalid RPC result");
}

type Upstreams = Partial<Record<TestnetChainId, string>>;

export function createRpcProxy(
  upstreams: () => Upstreams,
  { fetchUpstream = fetch, now = Date.now, timeoutMs = upstreamTimeoutMs } = {},
) {
  const limits = new Map<TestnetChainId, { inFlight: number; tokens: number; updatedAt: number }>();

  return async function proxy(request: Request, chainParam: string) {
    if (!Object.hasOwn(testnets, chainParam)) return rpcError(null, -32602, "Unsupported network.", 404);
    const chainId = Number(chainParam) as TestnetChainId;
    if (request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() !== "application/json") {
      return rpcError(null, -32600, "Expected a JSON request.", 415);
    }

    let input: unknown;
    try {
      input = await readJson(request, maxRequestBytes);
    } catch (error) {
      if (error instanceof RangeError) return rpcError(null, -32600, "RPC request is too large.", 413);
      return rpcError(null, -32700, "Invalid JSON.", 400);
    }

    const parsed = parseRpcRequest(input);
    if (!parsed.success) return rpcError(null, -32600, "Invalid JSON-RPC request.", 400);
    const { id, method } = parsed.data;
    const params = checkedParams(chainId, method, parsed.data.params);
    if (!params) return rpcError(id, -32602, "Unsupported RPC method or parameters.", 400);

    const upstream = upstreamUrl.safeParse(upstreams()[chainId]);
    if (!upstream.success) return rpcError(id, -32000, "RPC is unavailable for this network.", 503);

    const timestamp = now();
    const limit = limits.get(chainId) ?? { inFlight: 0, tokens: requestsPerMinute, updatedAt: timestamp };
    limit.tokens = Math.min(requestsPerMinute,
      limit.tokens + Math.max(0, timestamp - limit.updatedAt) * requestsPerMinute / 60_000);
    limit.updatedAt = timestamp;
    limits.set(chainId, limit);
    if (limit.tokens < 1 || limit.inFlight >= maxInFlight) {
      return rpcError(id, -32005, "RPC is busy. Try again shortly.", 429);
    }
    limit.tokens -= 1;
    limit.inFlight += 1;

    const signal = AbortSignal.timeout(timeoutMs);
    try {
      const response = await fetchUpstream(upstream.data, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
        cache: "no-store",
        redirect: "error",
        signal,
      });
      if (!response.ok) {
        await response.body?.cancel();
        return rpcError(id, -32000, "RPC provider could not complete the request.", 502);
      }

      const payload = upstreamResponse.safeParse(await readJson(response, maxResponseBytes));
      if (!payload.success) {
        return rpcError(id, -32000, "RPC provider could not complete the request.", 502);
      }
      return Response.json({ jsonrpc: "2.0", id, result: cleanRpcResult(method, payload.data.result) }, {
        headers: { "Cache-Control": "no-store" },
      });
    } catch {
      if (signal.aborted) return rpcError(id, -32000, "RPC provider timed out.", 504);
      return rpcError(id, -32000, "RPC provider could not complete the request.", 502);
    } finally {
      limit.inFlight -= 1;
    }
  };
}
