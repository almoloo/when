import { ArrowRight, CircleHelp, CirclePause, CirclePlay, CircleStop, Clock, Network, TriangleAlert } from "lucide-react";
import Link from "next/link";

import { testnets } from "../../config/chains";
import { publicFlowHref, type discoverOwnerFlows } from "./discovery";
import { FlowChainDot } from "./FlowChainDot";
import { WorkflowFees } from "./WorkflowFees";

type WorkflowRow = Awaited<ReturnType<typeof discoverOwnerFlows>>["rows"][number];

const lifecycle = {
  Active: { icon: CirclePlay, color: "text-success" },
  Pending: { icon: Clock, color: "text-warning" },
  Paused: { icon: CirclePause, color: "text-warning" },
  Ended: { icon: CircleStop, color: "text-muted-foreground" },
  Unavailable: { icon: CircleHelp, color: "text-muted-foreground" },
};

const requestTime = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

function LastRequest({ seconds }: { seconds: bigint }) {
  // Date can represent at most 8.64e15 milliseconds, within the safe integer range.
  if (seconds <= 0n || seconds > 8_640_000_000_000n) return "Unavailable";
  const date = new Date(Number(seconds * 1000n));
  const iso = date.toISOString();
  return <time dateTime={iso} title={iso}>{requestTime.format(date)} UTC</time>;
}

function Destination({ chainId }: { chainId: bigint }) {
  const supported = chainId === 84532n ? 84532 : chainId === 1301n ? 1301 : undefined;
  const name = supported ? testnets[supported].name
    : chainId === 0n ? "Local execution" : `Unsupported chain (${chainId})`;
  return (
    <dl className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
      <dt className="text-xs text-muted-foreground">Destination</dt>
      <dd className="flex min-w-0 items-center gap-2 text-sm text-foreground/85">
        <FlowChainDot chainId={supported} />
        <span className="[overflow-wrap:anywhere]">{name}</span>
      </dd>
    </dl>
  );
}

export function WorkflowCard({ row: { address, index, view, funding } }: { row: WorkflowRow }) {
  const state = view?.state ?? "Unavailable";
  const { icon: StateIcon, color } = lifecycle[state];
  const IdentityIcon = address ? Network : TriangleAlert;

  return (
    <article className="flex h-full min-w-0 flex-col rounded-xl border border-border bg-surface-raised transition-colors hover:border-border-strong motion-reduce:transition-none">
      <div className="min-w-0 flex-1 space-y-4 p-4 lg:p-5">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <div className="flex min-w-0 items-center gap-3">
            <span className={`grid size-9 shrink-0 place-items-center rounded-[10px] border lg:size-10 ${address ? "border-ring/15 bg-accent text-ring" : "border-border bg-card text-muted-foreground"}`}>
              <IdentityIcon aria-hidden="true" size={20} />
            </span>
            <div className="min-w-0">
              <h3 className="font-mono text-sm font-semibold [overflow-wrap:anywhere] lg:text-base">
                {address ? <><span aria-hidden="true">{address.slice(0, 6)}…{address.slice(-4)}</span><span className="sr-only">{address}</span></>
                  : `Registry entry #${index}`}
              </h3>
              <p className="mt-1 text-xs text-muted-foreground">{address ? "Reactive Lasna contract" : "Reactive Lasna"}</p>
            </div>
          </div>
          <p className={`inline-flex items-center gap-1.5 text-xs font-medium lg:text-[13px] ${color}`}>
            <StateIcon aria-hidden="true" size={14} /> {state}
          </p>
        </div>

        {view ? (
          <>
            <Destination chainId={view.destination} />
            <dl className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-4 border-y border-border py-3.5">
              <div>
                <dt className="text-xs text-muted-foreground">Callback requests</dt>
                <dd className="mt-1 font-mono text-2xl font-semibold break-all tabular-nums">{view.requestedCount.toString()}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Last request</dt>
                <dd className="mt-1.5 text-sm leading-relaxed text-foreground/85"><LastRequest seconds={view.lastRequestedAt} /></dd>
              </div>
            </dl>
            {funding && <WorkflowFees funding={funding} />}
          </>
        ) : (
          <div className="space-y-2 py-4">
            <p className="text-sm font-semibold">Couldn’t load workflow</p>
            <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">
              {address ? "Workflow details couldn’t be loaded. Other workflows may still be available. Refresh to try again."
                : "The registry entry is present, but its contract address couldn’t be read. Refresh to try again."}
            </p>
          </div>
        )}
      </div>
      {address
        ? <Link href={publicFlowHref(address, index)} aria-label={`View flow ${address}`}
          className="flex min-h-12 items-center justify-between gap-2 rounded-b-xl border-t border-border px-4 py-3 text-sm font-medium text-foreground/85 transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none lg:px-5">
          View flow <ArrowRight aria-hidden="true" size={16} className="text-muted-foreground" />
        </Link>
        : <p className="flex min-h-12 items-center border-t border-border px-4 py-3 text-xs text-muted-foreground lg:px-5">Details unavailable</p>}
    </article>
  );
}
