import type { DraftContent } from "../../lib/workflow/draft-schema";
import { ValueKind } from "../../lib/workflow/schema";

const network = "84532";

export const revenueSplitter = {
  id: "revenue-splitter",
  title: "Revenue Splitter",
  summary: "Split an incoming token payment between two fixed recipients on Base Sepolia.",
  requirements: [
    "Set the Token Received recipient to your own wallet. Use the same token address and decimals in the trigger and both transfer policies.",
    "Enter two different recipient addresses and the first recipient’s percentage. The second recipient gets the remaining amount, including any rounding remainder.",
    "Set per-run and total caps for both recipients. The wallet’s bounded allowance must cover both shares. If either transfer fails, both are rolled back.",
  ],
  draft: {
    title: "Revenue Splitter",
    trigger: { id: 1, kind: "tokenReceived", chainId: network, token: null, decimals: null, account: null },
    destinationChainId: network,
    policies: [
      { kind: "transfer", funding: "allowance", token: null, decimals: null, target: null, maxPerRun: null, maxTotal: null },
      { kind: "transfer", funding: "allowance", token: null, decimals: null, target: null, maxPerRun: null, maxTotal: null },
    ],
    steps: [
      { id: 2, kind: "getEventData", port: "2" },
      { id: 3, kind: "setVariable", label: "Total received", value: { source: "output", blockId: 2, port: 0 } },
      {
        id: 4, kind: "calculate", operator: "4",
        left: { source: "output", blockId: 3, port: 0 },
        right: { source: "literal", kind: ValueKind.basisPoints, value: null },
      },
      { id: 5, kind: "transfer", policy: "0", amount: { source: "output", blockId: 4, port: 0 } },
      {
        id: 6, kind: "calculate", operator: "1",
        left: { source: "output", blockId: 3, port: 0 },
        right: { source: "output", blockId: 4, port: 0 },
      },
      { id: 7, kind: "transfer", policy: "1", amount: { source: "output", blockId: 6, port: 0 } },
    ],
  } satisfies DraftContent,
};
