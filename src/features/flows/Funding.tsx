import { TriangleAlert } from "lucide-react";
import { formatEther } from "viem";

import { testnets } from "../../config/chains";
import { lasnaChainId } from "../../config/workflow-release";
import type { TestnetChainId } from "../../lib/blockchain/client";
import { FlowChainDot } from "./FlowChainDot";
import { DetailInfo, FlowDetailPanel } from "./FlowDetailPanel";
import type { DisplayFeeState } from "./discovery";

type DestinationFees =
  | { state: "none" }
  | { state: "loading" | "unavailable"; chainId?: TestnetChainId }
  | { state: "verified"; chainId: TestnetChainId; fees?: DisplayFeeState };

function NetworkFees({ chainId, fees, message }: { chainId?: TestnetChainId; fees?: DisplayFeeState; message?: string }) {
  const network = chainId === undefined ? undefined : testnets[chainId];
  const format = (value: bigint | undefined) => value === undefined ? "Unavailable" : `${formatEther(value)} ${network?.symbol}`;
  return <div className="min-w-0 space-y-3 rounded-lg border border-border bg-background p-3">
    <h3 className="flex items-center gap-2 text-sm font-medium"><FlowChainDot chainId={chainId} /> {network?.name ?? "Destination"}</h3>
    {message ? <p className="text-sm text-muted-foreground">{message}</p> : <>
      <dl className="grid grid-cols-2 gap-3 text-xs">
        <div className="min-w-0"><dt className="text-muted-foreground">Contract balance</dt>
          <dd className="mt-1 font-mono wrap-anywhere tabular-nums">{format(fees?.balance)}</dd></div>
        <div className="min-w-0"><dt className="text-muted-foreground">Service reserves</dt>
          <dd className="mt-1 font-mono wrap-anywhere tabular-nums">{format(fees?.reserves)}</dd></div>
        {fees?.debt !== 0n && <div className="col-span-2 flex min-w-0 flex-wrap justify-between gap-2 border-t border-border pt-3">
          <dt className="text-muted-foreground">Debt</dt>
          <dd className={`min-w-0 font-mono wrap-anywhere tabular-nums ${fees?.debt === undefined ? "text-muted-foreground" : "text-warning"}`}>{format(fees?.debt)}</dd>
        </div>}
      </dl>
      {fees?.balance === 0n && fees.reserves === 0n && <p className="flex items-start gap-2 rounded-lg border border-warning/25 bg-warning/5 p-2.5 text-xs text-warning">
        <TriangleAlert size={15} className="shrink-0" aria-hidden="true" /> Out of fee funds.
      </p>}
    </>}
  </div>;
}

export function Funding({ lasna, destination }: { lasna?: DisplayFeeState; destination: DestinationFees }) {
  return <FlowDetailPanel id="workflow-fees" title="Network fees" description="Native fee funding by network.">
    <div className="space-y-2.5">
      <NetworkFees chainId={lasnaChainId} fees={lasna} />
      {destination.state === "verified" ? <NetworkFees chainId={destination.chainId} fees={destination.fees}
        message={destination.fees && [destination.fees.balance, destination.fees.reserves, destination.fees.debt].some((value) => value !== undefined)
          ? undefined : "Destination fee data unavailable."} />
        : destination.state !== "none" && <NetworkFees chainId={destination.chainId} message={destination.state === "loading"
          ? "Reading destination fee data…" : "Destination fee data unavailable."} />}
    </div>
    <DetailInfo>Native network fees are separate from tokens held for spending actions.</DetailInfo>
  </FlowDetailPanel>;
}
