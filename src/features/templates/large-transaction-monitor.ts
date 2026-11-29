import { testnets } from "../../config/chains";
import type { DraftContent } from "../../lib/workflow/draft-schema";
import { ValueKind } from "../../lib/workflow/schema";

const network = String(testnets[84532].id);

export const largeTransactionMonitor = {
  id: "large-transaction-monitor",
  title: "Large Transaction Monitor",
  summary: "Record an alert on Base Sepolia when a wallet sends more than your ERC-20 threshold.",
  requirements: [
    "Token address, sender address and token decimals on Base Sepolia",
    "Threshold amount in the same token and a cooldown in seconds",
  ],
  draft: {
    title: "Large Transaction Monitor",
    trigger: { id: 1, kind: "tokenSent", chainId: network, account: null, token: null, decimals: null },
    destinationChainId: network,
    policies: [],
    steps: [
      { id: 2, kind: "getEventData", port: "2" },
      {
        id: 3,
        kind: "compare",
        operator: "2",
        left: { source: "output", blockId: 2, port: 0 },
        right: {
          source: "literal", kind: ValueKind.amount, value: null,
          asset: { chainId: network, token: null, decimals: null },
        },
      },
      {
        id: 4,
        kind: "if",
        predicate: { source: "output", blockId: 3, port: 0 },
        then: [
          { id: 5, kind: "cooldown", seconds: null },
          { id: 6, kind: "alert", code: "1", message: "Large transfer", detail: { source: "output", blockId: 2, port: 0 } },
        ],
        otherwise: [],
      },
    ],
  } satisfies DraftContent,
};
