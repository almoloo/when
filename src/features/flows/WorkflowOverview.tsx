"use client";

import { ArrowRight, CirclePause, CirclePlay, CircleStop, Clock, Info, Workflow } from "lucide-react";
import { testnets } from "../../config/chains";
import { lasnaChainId } from "../../config/workflow-release";
import type { TestnetChainId } from "../../lib/blockchain/client";
import { FlowAddress } from "./FlowAddress";
import { FlowChainDot } from "./FlowChainDot";
import type { readPublicFlowDetails } from "./discovery";

type Flow = Exclude<Awaited<ReturnType<typeof readPublicFlowDetails>>, { state: "unknown" }>;

const lifecycle = {
  Pending: [Clock, "text-warning"],
  Active: [CirclePlay, "text-success"],
  Paused: [CirclePause, "text-warning"],
  Ended: [CircleStop, "text-muted-foreground"],
} as const;

function Network({ chainId }: { chainId: TestnetChainId }) {
  return <span className="inline-flex items-center gap-2"><FlowChainDot chainId={chainId} />{testnets[chainId].name}</span>;
}

const utc = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "2-digit",
  minute: "2-digit", hourCycle: "h23", timeZone: "UTC", timeZoneName: "short" });

export function WorkflowOverview({ flow }: { flow: Flow }) {
  const { address, owner, view, workflow } = flow;
  const [StatusIcon, color] = lifecycle[view.state];
  const origin = workflow?.trigger.kind === "scheduled" ? lasnaChainId : workflow?.trigger.chainId;
  const destination = view.destination === 84532n ? 84532 : view.destination === 1301n ? 1301 : undefined;
  const local = view.destination === 0n;
  const seconds = view.lastRequestedAt;
  const timestamp = seconds > 0n && seconds <= 8_640_000_000_000n ? new Date(Number(seconds) * 1000) : undefined;
  return <section aria-label="Workflow overview" className="space-y-4 rounded-2xl border border-border bg-surface-raised p-4 sm:space-y-5 sm:p-6">
    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-xl border border-trigger/20 bg-trigger/10 text-trigger">
          <Workflow size={24} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">Workflow contract · Reactive Lasna</p>
          <div className="text-base font-semibold"><FlowAddress address={address} label="workflow contract" chainId={lasnaChainId} /></div>
        </div>
      </div>
      <p className={`flex shrink-0 items-center gap-2 text-sm sm:pt-3 ${color}`}><StatusIcon size={16} aria-hidden="true" /> {view.state}</p>
    </div>
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-border bg-background px-3 py-3 text-sm sm:px-4">
      <p className="w-full text-xs text-muted-foreground sm:w-auto">Execution route</p>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        {origin !== lasnaChainId && (!local || origin !== undefined) && <>
          {origin === undefined ? "Origin unavailable" : <Network chainId={origin} />}
          <ArrowRight size={14} className="text-muted-foreground" aria-hidden="true" />
        </>}
        <Network chainId={lasnaChainId} />
        <ArrowRight size={14} className="text-muted-foreground" aria-hidden="true" />
        {local ? "Local execution" : destination === undefined ? "Destination unavailable" : <Network chainId={destination} />}
      </div>
      <p className="text-xs text-muted-foreground sm:ms-auto">Testnet</p>
    </div>
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-[1.4fr_1fr_1.1fr]">
      <div className="col-span-2 min-w-0 sm:col-span-1">
        <dt className="text-xs text-muted-foreground">Owner</dt>
        <dd className="text-sm"><FlowAddress key={owner} address={owner} label="owner" /></dd>
      </div>
      <div className="min-w-0 sm:border-s sm:border-border sm:ps-5">
        <dt className="text-xs text-muted-foreground">Callback requests</dt>
        <dd className="mt-1 font-mono text-2xl font-semibold break-all tabular-nums">{view.requestedCount.toString()}</dd>
      </div>
      <div className="min-w-0 border-s border-border ps-3 sm:ps-5">
        <dt className="text-xs text-muted-foreground">Last callback request</dt>
        <dd className="mt-2 text-sm">{timestamp ? <time dateTime={timestamp.toISOString()} aria-label={timestamp.toISOString()}>{utc.format(timestamp)}</time> : "Unavailable"}</dd>
      </div>
    </dl>
    <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground"><Info size={15} aria-hidden="true" className="mt-0.5 shrink-0 text-trigger" /> Testnet only. Callback requests do not confirm destination execution.</p>
  </section>;
}
