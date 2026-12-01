import type { DraftContent } from "../../lib/workflow/draft-schema";
import { ValueKind } from "../../lib/workflow/schema";

const destination = "84532";

export const recurringPayment = {
  id: "recurring-payment",
  title: "Recurring Payment",
  summary: "Send a fixed token payment on Base Sepolia when your Lasna schedule is due.",
  requirements: [
    "Set the first due time in Unix seconds, the repeat interval and the Lasna Cron cadence. A due tick requests at most one payment, even if several intervals were missed.",
    "Enter the Base Sepolia token address, decimals, fixed recipient, positive payment amount and spending caps.",
    "Prefund the executor with payment tokens and keep fee funds available for schedule checks and callbacks.",
  ],
  draft: {
    title: "Recurring Payment",
    trigger: { id: 1, kind: "scheduled", start: null, interval: null, cron: null },
    destinationChainId: destination,
    policies: [
      { kind: "transfer", funding: "prefunded", token: null, decimals: null, target: null, maxPerRun: null, maxTotal: null },
    ],
    steps: [
      {
        id: 2, kind: "transfer", policy: "0",
        amount: {
          source: "literal", kind: ValueKind.amount, value: null,
          asset: { chainId: destination, token: null, decimals: null },
        },
      },
    ],
  } satisfies DraftContent,
};
