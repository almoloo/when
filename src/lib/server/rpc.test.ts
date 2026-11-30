import { createPublicClient, encodeDeployData, encodeFunctionData, http, numberToHex, zeroAddress, type Hex } from "viem";
import { afterEach, describe, expect, it, vi } from "vitest";

import { testnets } from "../../config/chains";
import {
  actionExecutorAbi, actionExecutorBytecode, workflowFactoryAbi,
} from "../blockchain/workflow-v1-artifacts";
import { createRpcProxy } from "./rpc";

const upstream = "https://provider.example/v1/test-private-token";
const owner = "0x0000000000000000000000000000000000000001";
const eventTopic = `0x${"f".repeat(64)}` as Hex;
const secret = "test-private-token";

function rpc(method: string, params: unknown[] = [], id: string | number = "client-1") {
  return { jsonrpc: "2.0", id, method, params };
}

function request(body: unknown) {
  return new Request("https://when.example/api/rpc/5318007", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "private browser header",
      Cookie: "session=private",
    },
    body: JSON.stringify(body),
  });
}

function success(result: unknown, id = 1) {
  return Response.json({ jsonrpc: "2.0", id, result });
}

function proxyWith(fetchUpstream = vi.fn<typeof fetch>().mockImplementation(async () => success("0x1"))) {
  return createRpcProxy(() => ({ 5318007: upstream, 84532: upstream, 1301: upstream }), { fetchUpstream });
}

afterEach(() => vi.unstubAllGlobals());

describe("RPC request policies", () => {
  it("rejects unsupported chains, malformed envelopes, batches, notifications and prohibited methods", async () => {
    const fetchUpstream = vi.fn<typeof fetch>();
    const proxy = proxyWith(fetchUpstream);
    expect((await proxy(request(rpc("eth_chainId")), "1")).status).toBe(404);
    const invalid = [
      [rpc("eth_chainId")], { jsonrpc: "2.0", method: "eth_chainId" }, { ...rpc("eth_chainId"), url: upstream },
      rpc("eth_chainId", ["unexpected"]), rpc("eth_sendRawTransaction", ["0x"]), rpc("eth_sign"),
      rpc("debug_traceTransaction"), rpc("rnk_getFilters"), rpc("__proto__"), rpc("eth_getCode", [owner]),
      rpc("eth_feeHistory", ["invalid", "latest", []]), rpc("eth_feeHistory", ["0xb", "latest", []]),
    ];
    for (const body of invalid) expect((await proxy(request(body), "5318007")).status).toBe(400);
    expect(fetchUpstream).not.toHaveBeenCalled();
  });

  it("bounds request bytes before forwarding, even without Content-Length", async () => {
    const fetchUpstream = vi.fn<typeof fetch>();
    const proxy = proxyWith(fetchUpstream);
    const body = new Uint8Array(41 * 1024);
    const large = new Request("https://when.example", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
    });
    expect(large.headers.get("Content-Length")).toBeNull();
    expect((await proxy(large, "5318007")).status).toBe(413);
    expect(fetchUpstream).not.toHaveBeenCalled();
  });

  it("requires an addressed event signature and enforces inclusive per-network log bounds", async () => {
    const fetchUpstream = vi.fn<typeof fetch>().mockImplementation(async () => success([]));
    const proxy = proxyWith(fetchUpstream);
    const filter = { address: owner, fromBlock: "0x10", toBlock: "0x87", topics: [eventTopic] };
    expect((await proxy(request(rpc("eth_getLogs", [filter])), "5318007")).status).toBe(200);
    for (const update of [
      { toBlock: "0x88" }, { toBlock: "0x0" }, { toBlock: "latest" }, { address: undefined },
      { topics: [] }, { topics: [null, eventTopic] }, { topics: Array(5).fill(eventTopic) },
      { address: Array(5).fill(owner) },
    ]) {
      expect((await proxy(request(rpc("eth_getLogs", [{ ...filter, ...update }])), "5318007")).status).toBe(400);
    }
    expect((await proxy(request(rpc("eth_getLogs", [{ ...filter, toBlock: "0x88" }])), "84532")).status).toBe(200);
    expect(fetchUpstream).toHaveBeenCalledTimes(2);
  });

  it("caps simulations and accepts only canonical calldata or pinned executor deployments", async () => {
    const fetchUpstream = vi.fn<typeof fetch>().mockImplementation(async () => success("0x1234"));
    const proxy = proxyWith(fetchUpstream);
    const data = encodeFunctionData({ abi: workflowFactoryAbi, functionName: "create", args: ["0x1234"] });
    const create = { from: owner, to: owner, data };
    expect((await proxy(request(rpc("eth_estimateGas", [create])), "5318007")).status).toBe(200);
    const forwarded = JSON.parse(fetchUpstream.mock.calls[0]![1]!.body as string);
    expect(forwarded.params).toEqual([{ ...create, gas: "0x4c4b40" }]);
    const deployment = {
      from: owner,
      data: encodeDeployData({
        abi: actionExecutorAbi, bytecode: actionExecutorBytecode,
        args: [owner, owner, eventTopic, false, [], zeroAddress],
      }),
    };
    expect((await proxy(request(rpc("eth_estimateGas", [deployment])), "84532")).status).toBe(200);
    expect((await proxy(request(rpc("eth_estimateGas", [deployment])), "5318007")).status).toBe(400);
    for (const tx of [
      { ...create, from: undefined }, { ...create, gas: "bad" }, { ...create, gas: "0x4c4b41" },
      { ...create, data: `${data}${"00".repeat(32)}` }, { ...create, data: "0xdeadbeef" },
      { ...deployment, data: actionExecutorBytecode }, { ...deployment, data: "0x6001" },
      { ...create, data: "0x", to: undefined }, { ...create, accessList: [] },
    ]) {
      expect((await proxy(request(rpc("eth_estimateGas", [tx])), "84532")).status).toBe(400);
    }
    expect((await proxy(request(rpc("eth_call", [create, "latest", {}])), "5318007")).status).toBe(400);
    expect(fetchUpstream).toHaveBeenCalledTimes(2);
  });
});

describe("RPC upstream boundary", () => {
  it("supports Viem reads and simulation without a wallet and forwards only fixed headers", async () => {
    const upstreamFetch = vi.fn<typeof fetch>().mockImplementation(async (_input, options) => {
      const { method, params } = JSON.parse(options?.body as string);
      expect(options?.headers).toEqual({ "Content-Type": "application/json", Accept: "application/json" });
      expect(options?.redirect).toBe("error");
      if (method === "eth_chainId") return success(numberToHex(testnets[5318007].id));
      if (method === "eth_getBalance") {
        expect(params).toEqual([owner, "latest"]);
        return success("0x100");
      }
      expect(method).toBe("eth_call");
      const calldata = encodeFunctionData({
        abi: workflowFactoryAbi, functionName: "create", args: ["0x1234"],
      });
      expect(params[0]).toMatchObject({ to: owner, from: owner, data: calldata });
      return success(`0x${owner.slice(2).padStart(64, "0")}`);
    });
    const proxy = proxyWith(upstreamFetch);
    vi.stubGlobal("fetch", (input: RequestInfo | URL, init?: RequestInit) => (
      proxy(new Request(input, init), "5318007")
    ));
    const client = createPublicClient({ transport: http("https://when.example/api/rpc/5318007", { retryCount: 0 }) });
    expect(await client.getChainId()).toBe(5318007);
    expect(await client.getBalance({ address: owner })).toBe(256n);
    const result = await client.simulateContract({
      address: owner, account: owner, abi: workflowFactoryAbi, functionName: "create", args: ["0x1234"],
    });
    expect(result.result).toBe(owner);
    expect(upstreamFetch.mock.calls.every(([url]) => url === upstream)).toBe(true);
  });

  it("keeps provider data and headers private, checks IDs, and caps upstream bytes", async () => {
    const cases = [
      success("0x1", 2),
      Response.json({ jsonrpc: "2.0", id: 1, error: { code: -32603, message: upstream, data: secret } }),
      Response.json({ secret }, { status: 429, headers: { "x-api-key": secret } }),
      success({ [secret]: "0x1" }),
      success({ data: upstream }),
      success(`0x${"0".repeat(1024 * 1024)}`),
    ];
    const fetchUpstream = vi.fn<typeof fetch>();
    const proxy = proxyWith(fetchUpstream);
    for (const input of cases) {
      fetchUpstream.mockResolvedValueOnce(input);
      const response = await proxy(request(rpc("eth_chainId", [], 91)), "5318007");
      expect(response.status).toBe(502);
      expect(response.headers.get("x-api-key")).toBeNull();
      const body = await response.text();
      expect(body).not.toContain(secret);
      expect(JSON.parse(body)).toMatchObject({ id: 91, error: { code: -32000 } });
    }
  });

  it("keeps receipt fields and drops provider-specific extensions", async () => {
    const fetchUpstream = vi.fn<typeof fetch>().mockImplementation(async () => success({
      transactionHash: eventTopic,
      status: "0x1",
      err: upstream,
      rnkTxType: "u",
      logs: [{ address: owner, topics: [eventTopic], data: "0x", [secret]: "0x1234" }],
    }));
    const response = await proxyWith(fetchUpstream)(
      request(rpc("eth_getTransactionReceipt", [eventTopic])), "5318007",
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      id: "client-1", jsonrpc: "2.0",
      result: {
        transactionHash: eventTopic, status: "0x1",
        logs: [{ address: owner, topics: [eventTopic], data: "0x" }],
      },
    });
    expect(fetchUpstream).toHaveBeenCalledTimes(1);
  });

  it("fails explicitly when a URL is missing or unsafe and sanitizes timeouts", async () => {
    const fetchUpstream = vi.fn<typeof fetch>().mockImplementation(async (_url, init) => (
      new Promise((_resolve, reject) => init?.signal?.addEventListener(
        "abort", () => reject(new Error(upstream)), { once: true },
      ))
    ));
    for (const url of [undefined, "http://provider.example", "https://key@provider.example"]) {
      const proxy = createRpcProxy(() => ({ 5318007: url }), { fetchUpstream });
      expect((await proxy(request(rpc("eth_chainId")), "5318007")).status).toBe(503);
    }
    expect(fetchUpstream).not.toHaveBeenCalled();
    const proxy = createRpcProxy(() => ({ 5318007: upstream }), { timeoutMs: 10, fetchUpstream });
    const response = await proxy(request(rpc("eth_chainId")), "5318007");
    expect(response.status).toBe(504);
    expect(await response.text()).not.toContain(secret);
  });

  it("bounds concurrent upstream calls and refills a per-chain rate budget", async () => {
    let now = 0;
    let unblock!: () => void;
    const blocked = new Promise<void>((resolve) => { unblock = resolve; });
    const fetchUpstream = vi.fn<typeof fetch>().mockImplementation(async () => {
      await blocked;
      return success("0x1");
    });
    const proxy = createRpcProxy(() => ({ 5318007: upstream, 84532: upstream }), {
      fetchUpstream, now: () => now,
    });
    const load = Array.from({ length: 6 }, () => proxy(request(rpc("eth_chainId")), "5318007"));
    try {
      await vi.waitFor(() => expect(fetchUpstream).toHaveBeenCalledTimes(6));
      expect((await proxy(request(rpc("eth_chainId")), "5318007")).status).toBe(429);
    } finally {
      unblock();
    }
    expect((await Promise.all(load)).every((response) => response.ok)).toBe(true);
    for (let index = 6; index < 120; index += 1) {
      expect((await proxy(request(rpc("eth_chainId")), "5318007")).status).toBe(200);
    }
    expect((await proxy(request(rpc("eth_chainId")), "5318007")).status).toBe(429);
    expect((await proxy(request(rpc("eth_chainId")), "84532")).status).toBe(200);
    now = 500;
    expect((await proxy(request(rpc("eth_chainId")), "5318007")).status).toBe(200);
  });
});
