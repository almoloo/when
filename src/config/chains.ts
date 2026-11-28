export const testnets = {
  5318007: {
    id: 5318007, name: "Reactive Lasna", symbol: "lREACT",
    rpc: "https://lasna-rpc.rnk.dev", explorer: "https://lasna.reactscan.net",
    service: "0x8888888888888888888888888888888888888888", multicall: null, logWindow: 120,
  },
  84532: {
    id: 84532, name: "Base Sepolia", symbol: "ETH",
    rpc: "https://sepolia.base.org", explorer: "https://sepolia.basescan.org",
    service: "0x476F44b11F5C942c58f4c8E3d0300E5710743585",
    multicall: "0xcA11bde05977b3631167028862bE2a173976CA11", logWindow: 200,
  },
  1301: {
    id: 1301, name: "Unichain Sepolia", symbol: "ETH",
    rpc: "https://sepolia.unichain.org", explorer: "https://sepolia.uniscan.xyz",
    service: "0x775c9B990ADe401060B78D0e98684eEf8d2466C1",
    multicall: "0xcA11bde05977b3631167028862bE2a173976CA11", logWindow: 120,
  },
} as const;

export const verifiedCallbackRoutes = [
  { originChainId: 84532, destinationChainId: 84532 },
  { originChainId: 84532, destinationChainId: 1301 },
  { originChainId: 5318007, destinationChainId: 84532 },
] as const;
