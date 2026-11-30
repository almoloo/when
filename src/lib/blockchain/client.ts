import { createPublicClient, defineChain, http } from "viem";

import { testnets } from "../../config/chains";

export type TestnetChainId = keyof typeof testnets;

export function workflowChain(chainId: TestnetChainId) {
  const chain = testnets[chainId];
  return defineChain({
    id: chain.id,
    name: chain.name,
    nativeCurrency: { name: chain.symbol, symbol: chain.symbol, decimals: 18 },
    rpcUrls: { default: { http: [chain.rpc] } },
    blockExplorers: { default: { name: chain.name, url: chain.explorer } },
    contracts: chain.multicall ? { multicall3: { address: chain.multicall } } : undefined,
    testnet: true,
  });
}

export function createWorkflowPublicClient(chainId: TestnetChainId) {
  return createPublicClient({
    chain: workflowChain(chainId),
    ccipRead: false,
    transport: http(`/api/rpc/${chainId}`),
  });
}
