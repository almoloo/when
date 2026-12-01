import type { DraftContent } from "../../lib/workflow/draft-schema";
import { ValueKind } from "../../lib/workflow/schema";

export const crossChainPayment = {
  id: "cross-chain-payment",
  title: "Cross-chain Payment",
  summary: "Send a fixed payment on Unichain Sepolia when an incoming Base Sepolia transfer meets your threshold.",
  requirements: [
    "Base Sepolia recipient, token, decimals and incoming amount threshold",
    "Unichain Sepolia token, decimals, fixed recipient, payout and spending limits",
    "Destination tokens prefunded in the workflow executor, plus callback fees",
  ],
  draft: {
    title: "Cross-chain Payment",
    trigger: { id: 1, kind: "tokenReceived", chainId: "84532", account: null, token: null, decimals: null },
    destinationChainId: "1301",
    policies: [{ kind: "transfer", funding: "prefunded", token: null, target: null, decimals: null, maxPerRun: null, maxTotal: null }],
    steps: [
      { id: 2, kind: "getEventData", port: "2" },
      {
        id: 3, kind: "compare", operator: "3", left: { source: "output", blockId: 2, port: 0 },
        right: { source: "literal", kind: ValueKind.amount, value: null, asset: { chainId: "84532", token: null, decimals: null } },
      },
      {
        id: 4, kind: "if", predicate: { source: "output", blockId: 3, port: 0 },
        then: [{
          id: 5, kind: "transfer", policy: "0",
          amount: { source: "literal", kind: ValueKind.amount, value: null, asset: { chainId: "1301", token: null, decimals: null } },
        }],
        otherwise: [],
      },
    ],
  } satisfies DraftContent,
};
