import type { DraftContent } from "../../lib/workflow/draft-schema";
import { ValueKind } from "../../lib/workflow/schema";
import { workflowRelease } from "../../config/workflow-release";

const vault = workflowRelease.vaults[84532];
const testUsdc = vault?.eligibleTokens.find(
  (token) => token.toLowerCase() === "0x036cbd53842c5426634e7929541ec2318f3dcf7e",
);

export const automaticSavings = {
  id: "automatic-savings",
  title: "Automatic Savings",
  summary: "Save a percentage of incoming tokens in an approved vault on Base Sepolia.",
  requirements: [
    "Set the Token Received recipient to the workflow owner's wallet to save from that wallet's incoming transfers.",
    "Enter the same token address and decimals in the trigger and the deposit policy.",
    "Set the savings percentage and spending caps. Deploy with a bounded token allowance.",
  ],
  setup: vault && testUsdc ? [
    { label: "Base Sepolia test USDC (6 decimals)", value: testUsdc },
    { label: "Approved vault address", value: vault.address },
  ] : [],
  draft: {
    title: "Automatic Savings",
    trigger: { id: 1, kind: "tokenReceived", chainId: "84532", account: null, token: null, decimals: null },
    destinationChainId: "84532",
    policies: [{ kind: "deposit", funding: "allowance", token: null, target: null, decimals: null, maxPerRun: null, maxTotal: null }],
    steps: [
      { id: 2, kind: "getEventData", port: "2" },
      { id: 3, kind: "calculate", operator: "4", left: { source: "output", blockId: 2, port: 0 }, right: { source: "literal", kind: ValueKind.basisPoints, value: null } },
      { id: 4, kind: "deposit", policy: "0", amount: { source: "output", blockId: 3, port: 0 } },
    ],
  } satisfies DraftContent,
};
