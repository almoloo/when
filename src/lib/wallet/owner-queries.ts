import type { QueryClient } from "@tanstack/react-query";
import type { Address } from "viem";

export function ownerQueryKey(owner: Address) {
  return ["when-owner", owner.toLowerCase()] as const;
}

export function clearOtherOwnerQueries(queryClient: QueryClient, owner?: Address) {
  const activeOwner = owner?.toLowerCase();
  queryClient.removeQueries({
    queryKey: ["when-owner"],
    predicate: ({ queryKey }) => queryKey[1] !== activeOwner || activeOwner === undefined,
  });
}
