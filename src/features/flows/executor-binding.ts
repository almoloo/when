import { isAddressEqual, type Address, type PublicClient } from "viem";

import { testnets } from "../../config/chains";
import type { DestinationChainId } from "../../config/workflow-release";
import { actionExecutorAbi } from "../../lib/blockchain/workflow-v1-artifacts";
import { policyHash } from "../../lib/workflow/codec";
import type { FoundFlow } from "./discovery";

export async function readExecutorBinding(
  reader: Pick<PublicClient, "getChainId" | "readContract">,
  flow: Pick<FoundFlow, "owner" | "address" | "workflow" | "configHash">,
  chainId: DestinationChainId,
  executor: Address,
) {
  if (await reader.getChainId() !== chainId) throw new Error("The RPC returned the wrong destination chain.");
  if (!flow.workflow) throw new Error("Unsupported workflow version.");
  const contract = { address: executor, abi: actionExecutorAbi } as const;
  // Settle the group before the caller starts another source or retries this one.
  const bindings = await Promise.allSettled([
    reader.readContract({ ...contract, functionName: "owner" }),
    reader.readContract({ ...contract, functionName: "workflow" }),
    reader.readContract({ ...contract, functionName: "proxy" }),
    reader.readContract({ ...contract, functionName: "configHash" }),
    reader.readContract({ ...contract, functionName: "policyHash" }),
  ] as const);
  const [owner, workflow, proxy, config, policy] = bindings;
  if (owner.status !== "fulfilled" || workflow.status !== "fulfilled" || proxy.status !== "fulfilled" ||
      config.status !== "fulfilled" || policy.status !== "fulfilled" ||
      !isAddressEqual(owner.value, flow.owner) || !isAddressEqual(workflow.value, flow.address) ||
      !isAddressEqual(proxy.value, testnets[chainId].service) || config.value !== flow.configHash ||
      policy.value !== policyHash(flow.workflow)) {
    throw new Error("The destination executor binding could not be verified.");
  }
  return contract;
}
