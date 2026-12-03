import type { TestnetChainId } from "../../lib/blockchain/client";

const colors = {
  5318007: "bg-ring",
  84532: "bg-info",
  1301: "bg-[#f472b6]",
} satisfies Record<TestnetChainId, string>;

export function FlowChainDot({ chainId }: { chainId?: TestnetChainId }) {
  return <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${chainId === undefined ? "bg-input" : colors[chainId]}`} />;
}
