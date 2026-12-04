import { erc20Abi, isAddressEqual, zeroAddress } from "viem";

import { readDisplayFeeState, type FlowClients, type FoundFlow } from "./discovery";
import { readExecutorBinding } from "./executor-binding";

export type PermissionState = Awaited<ReturnType<typeof readPermissions>>;
type ReadValue<T> = T | undefined;

export async function readPermissions(client: FlowClients, flow: FoundFlow) {
  const { workflow, owner, view } = flow;
  if (!workflow) return { state: "unavailable" as const };
  const chainId = workflow.destinationChainId;
  if (chainId === null) return { state: "local" as const };
  if (isAddressEqual(view.executor, zeroAddress)) return { state: "unbound" as const, chainId };

  const reader = client(chainId);
  const executor = await readExecutorBinding(reader, flow, chainId, view.executor).catch(() => undefined);
  if (!executor) return { state: "unavailable" as const };

  const [enabled, required, fees] = await Promise.all([
    reader.readContract({ ...executor, functionName: "enabled" }).catch(() => undefined),
    reader.readContract({ ...executor, functionName: "oneShotRequired" }).catch(() => undefined),
    readDisplayFeeState(reader, chainId, executor.address).catch(() => undefined),
  ]);
  const oneShot = required === (workflow.steps.at(-1)?.kind === "pause") ? required : undefined;
  const policies = [];
  const tokenReads = new Map<string, { decimals: ReadValue<number>; allowance?: bigint; balance?: bigint }>();
  for (const [index, policy] of workflow.policies.entries()) {
    const token = { address: policy.token, abi: erc20Abi } as const;
    const tokenKey = policy.token.toLowerCase();
    const cached = tokenReads.get(tokenKey) ?? {
      decimals: await reader.readContract({ ...token, functionName: "decimals" }).catch(() => undefined),
    };
    const [remaining, funds] = await Promise.all([
      reader.readContract({ ...executor, functionName: "remainingBudget", args: [BigInt(index)] }).catch(() => undefined),
      policy.funding === "allowance"
        ? cached.allowance ?? reader.readContract({ ...token, functionName: "allowance", args: [owner, executor.address] }).catch(() => undefined)
        : cached.balance ?? reader.readContract({ ...token, functionName: "balanceOf", args: [executor.address] }).catch(() => undefined),
    ]);
    if (policy.funding === "allowance") cached.allowance = funds;
    else cached.balance = funds;
    tokenReads.set(tokenKey, cached);
    policies.push({
      policy,
      remaining: remaining !== undefined && remaining <= BigInt(policy.maxTotal) ? remaining : undefined,
      funds,
      decimalsVerified: cached.decimals === policy.decimals,
    });
  }
  return { state: "verified" as const, chainId, executor: executor.address, enabled, oneShot, policies, fees };
}
