import type { Address } from "viem";

export const lasnaChainId = 5318007;
export type DestinationChainId = 84532 | 1301;

export type WorkflowRelease = {
  factory?: Address;
  vaults: Partial<Record<DestinationChainId, {
    address: Address;
    eligibleTokens: readonly Address[];
  }>>;
};

// Add addresses from verified deployment receipts for the pinned build.
// Historical smoke addresses are recorded in contracts/deployments/.
export const workflowRelease: WorkflowRelease = {
  factory: "0x0a017abe4CCA584A2474B73916DF5EEB67A67cf0",
  vaults: {},
};
