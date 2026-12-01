import type { DraftContent } from "../../lib/workflow/draft-schema";
import { ValueKind } from "../../lib/workflow/schema";

const network = "84532";

export const approvalWatchdog = {
  id: "approval-watchdog",
  title: "Approval Watchdog",
  summary: "Record an on-chain alert when a wallet approves more than your ERC-20 threshold on Base Sepolia.",
  requirements: [
    "Token address, token decimals and the wallet that grants approvals on Base Sepolia",
    "Threshold in the same token. Leave the spender blank to monitor approvals for any spender.",
    "The alert records the approved amount from the event. It does not revoke the approval.",
  ],
  draft: {
    title: "Approval Watchdog",
    trigger: { id: 1, kind: "tokenApproval", chainId: network, token: null, decimals: null, account: null, spender: null },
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
          { id: 5, kind: "alert", code: "1", message: "Large token approval", detail: { source: "output", blockId: 2, port: 0 } },
        ],
        otherwise: [],
      },
    ],
  } satisfies DraftContent,
};
