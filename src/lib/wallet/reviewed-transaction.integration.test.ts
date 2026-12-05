import { afterEach, describe, expect, it, vi } from "vitest";
import { createConfig, http, mock } from "wagmi";
import { connect } from "wagmi/actions";

import { workflowChain } from "../blockchain/client";
import { checkBeforeWalletSend, ensureWalletNetwork, reviewedWallet } from "./reviewed-transaction";

const owner = "0x0000000000000000000000000000000000000001";
const hash = `0x${"a".repeat(64)}` as const;

afterEach(() => vi.unstubAllGlobals());

describe("reviewed transactions with the Wagmi mock connector", () => {
  it("switches Lasna to each destination and back before a wallet request", async () => {
    const fetch = vi.fn(async () => new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, result: hash }), {
      status: 200, headers: { "content-type": "application/json" },
    }));
    vi.stubGlobal("fetch", fetch);
    const chains = [workflowChain(5318007), workflowChain(84532), workflowChain(1301)] as const;
    const config = createConfig({
      chains,
      connectors: [mock({ accounts: [owner] })],
      transports: { 5318007: http(), 84532: http(), 1301: http() },
    });
    await connect(config, { connector: config.connectors[0] });

    for (const chainId of [84532, 1301, 5318007] as const) {
      const uid = await ensureWalletNetwork(config, owner, chainId);
      const wallet = await reviewedWallet(config, owner, chainId, uid);
      await checkBeforeWalletSend(wallet.matches, () => true, vi.fn(), "Review again");
      await expect(wallet.send({ to: owner, data: "0x", value: "0", nonce: 0 })).resolves.toBe(hash);
    }
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it("stops before acquiring a wallet when the connector rejects switching", async () => {
    const config = createConfig({
      chains: [workflowChain(5318007), workflowChain(84532)],
      connectors: [mock({ accounts: [owner], features: { switchChainError: true } })],
      transports: { 5318007: http(), 84532: http(), 1301: http() },
    });
    await connect(config, { connector: config.connectors[0] });
    await expect(ensureWalletNetwork(config, owner, 84532)).rejects.toThrow();
  });
});
