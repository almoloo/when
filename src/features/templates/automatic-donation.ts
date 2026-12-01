import type { DraftContent } from "../../lib/workflow/draft-schema";
import { ValueKind } from "../../lib/workflow/schema";

const network = "84532";

export const automaticDonation = {
  id: "automatic-donation",
  title: "Automatic Donation",
  summary: "Donate a percentage of incoming tokens on Base Sepolia when the receipt meets your minimum.",
  requirements: [
    "Set the Token Received recipient to your own wallet. Use the same token address and decimals in the trigger, minimum and transfer policy.",
    "Enter the minimum receipt amount, donation percentage and a fixed donation recipient.",
    "Set per-run and total spending caps. The transfer uses a bounded allowance from your wallet.",
  ],
  draft: {
    title: "Automatic Donation",
    trigger: { id: 1, kind: "tokenReceived", chainId: network, token: null, decimals: null, account: null },
    destinationChainId: network,
    policies: [
      { kind: "transfer", funding: "allowance", token: null, decimals: null, target: null, maxPerRun: null, maxTotal: null },
    ],
    steps: [
      { id: 2, kind: "getEventData", port: "2" },
      {
        id: 3, kind: "compare", operator: "3",
        left: { source: "output", blockId: 2, port: 0 },
        right: {
          source: "literal", kind: ValueKind.amount, value: null,
          asset: { chainId: network, token: null, decimals: null },
        },
      },
      {
        id: 4, kind: "if",
        predicate: { source: "output", blockId: 3, port: 0 },
        then: [
          {
            id: 5, kind: "calculate", operator: "4",
            left: { source: "output", blockId: 2, port: 0 },
            right: { source: "literal", kind: ValueKind.basisPoints, value: null },
          },
          { id: 6, kind: "transfer", policy: "0", amount: { source: "output", blockId: 5, port: 0 } },
        ],
        otherwise: [],
      },
    ],
  } satisfies DraftContent,
};
