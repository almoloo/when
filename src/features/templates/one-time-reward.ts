import type { DraftContent } from "../../lib/workflow/draft-schema";
import { ValueKind } from "../../lib/workflow/schema";

const network = "84532";

export const oneTimeReward = {
  id: "one-time-reward",
  title: "One-Time Reward",
  summary: "Request a fixed token reward on Base Sepolia when a contract event first matches your setup.",
  requirements: [
    "Enter the Base Sepolia contract address, event signature or topic, and supported static fields in declaration order. Set any intended indexed filters.",
    "Enter the token address, decimals, fixed recipient, and a payout greater than zero. Set per-run and total caps and prefund the executor.",
    "The first matching event ends the workflow on Lasna when the payout is requested. Check the destination result. A failed payout may require cloning and redeploying.",
  ],
  draft: {
    title: "One-Time Reward",
    trigger: {
      id: 1, kind: "contractEvent", chainId: network, emitter: null, topic: null, fields: [],
      filters: [null, null, null],
    },
    destinationChainId: network,
    policies: [
      { kind: "transfer", funding: "prefunded", token: null, decimals: null, target: null, maxPerRun: null, maxTotal: null },
    ],
    steps: [
      {
        id: 2, kind: "transfer", policy: "0",
        amount: {
          source: "literal", kind: ValueKind.amount, value: null,
          asset: { chainId: network, token: null, decimals: null },
        },
      },
      { id: 3, kind: "pause" },
    ],
  } satisfies DraftContent,
};
