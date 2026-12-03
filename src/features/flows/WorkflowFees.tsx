import { Coins, Shield, ShieldOff, TriangleAlert } from "lucide-react";
import { formatEther } from "viem";

import { testnets } from "../../config/chains";
import { lasnaChainId } from "../../config/workflow-release";
import type { TestnetChainId } from "../../lib/blockchain/client";
import type { ListFeeAmounts, ListFunding } from "./discovery";
import { FlowChainDot } from "./FlowChainDot";

function chainName(chainId: TestnetChainId) {
  return chainId === lasnaChainId ? "Lasna" : testnets[chainId].name;
}

function ChainFeeRow({ chainId, fees }: { chainId: TestnetChainId; fees?: ListFeeAmounts }) {
  const { balance, reserves, debt } = fees ?? {};
  const { symbol } = testnets[chainId];
  const format = (value: bigint | undefined) => value === undefined ? "Unavailable" : `${formatEther(value)} ${symbol}`;
  const hasBalances = balance !== undefined || reserves !== undefined;
  return (
    <li className="space-y-2 py-3">
      <p className="flex items-center gap-2 text-sm font-medium text-foreground/90">
        <FlowChainDot chainId={chainId} /> {chainName(chainId)}
      </p>
      {hasBalances
        ? <dl className="grid grid-cols-2 gap-3">
          <div className="min-w-0">
            <dt className="text-xs text-muted-foreground">Contract balance</dt>
            <dd className="mt-1 font-mono text-xs leading-relaxed text-foreground/85 lg:text-[13px]">{format(balance)}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-xs text-muted-foreground">Service reserves</dt>
            <dd className="mt-1 font-mono text-xs leading-relaxed text-foreground/85 lg:text-[13px]">{format(reserves)}</dd>
          </div>
        </dl>
        : <p className="text-xs text-muted-foreground">Fee data unavailable</p>}
      {debt !== undefined && debt > 0n && <p className="text-xs text-warning">Debt: {format(debt)}</p>}
      {hasBalances && debt === undefined && <p className="text-xs text-muted-foreground">Debt unavailable</p>}
    </li>
  );
}

function ExecutorPermission({ destination }: { destination: ListFunding["destination"] }) {
  if (destination.state === "local" || destination.state === "unbound") return null;
  const enabled = destination.state === "bound" ? destination.enabled : undefined;
  const label = destination.state === "unverified" ? "Executor binding unavailable"
    : enabled === true ? "Executor enabled"
      : enabled === false ? "Executor disabled" : "Executor permission unavailable";
  const Icon = enabled === false ? ShieldOff : Shield;
  return (
    <p className={`flex items-start gap-2 text-xs ${enabled === false ? "text-warning" : "text-muted-foreground"}`}>
      <Icon aria-hidden="true" size={14} className="shrink-0" /> {label}
    </p>
  );
}

export function WorkflowFees({ funding }: { funding: ListFunding }) {
  const { destination } = funding;
  const networks: { chainId: TestnetChainId; fees?: ListFeeAmounts }[] = [{ chainId: lasnaChainId, fees: funding.lasna }];
  if (destination.state === "bound") networks.push({ chainId: destination.chainId, fees: destination.fees });
  const depleted = networks.filter(({ fees }) => fees?.balance === 0n && fees.reserves === 0n);

  return (
    <div className="space-y-3 [overflow-wrap:anywhere]">
      <h4 className="flex items-center gap-2 text-sm font-medium text-foreground/85">
        <Coins aria-hidden="true" size={14} className="text-muted-foreground" /> Network fees
      </h4>
      <ul className="divide-y divide-border rounded-lg border border-border bg-background px-3">
        {networks.map(({ chainId, fees }) => <ChainFeeRow key={chainId} chainId={chainId} fees={fees} />)}
      </ul>
      {depleted.length > 0 && <ul className="space-y-1.5 rounded-lg border border-warning/20 bg-warning/5 px-3 py-2.5 text-xs text-warning">
        {depleted.map(({ chainId }) => <li key={chainId} className="flex items-start gap-2">
          <TriangleAlert aria-hidden="true" size={14} className="shrink-0" /> {chainName(chainId)}: out of fee funds.
        </li>)}
      </ul>}
      <ExecutorPermission destination={destination} />
    </div>
  );
}
