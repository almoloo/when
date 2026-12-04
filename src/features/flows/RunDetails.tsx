"use client";

import { ArrowUpRight, Check, CircleHelp, ExternalLink, Info, RefreshCw, Zap, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { hexToString, type Hash } from "viem";

import { Button } from "../../components/ui/button";
import { testnets } from "../../config/chains";
import type { TestnetChainId } from "../../lib/blockchain/client";
import { valueLabel } from "../../lib/workflow/block-catalog";
import { readOriginBlock, type HistoryResult } from "./history-reads";
import type { BlockRange, LogRef, RunEvidence } from "./run-evidence";

export function formatBlock(block: bigint | number) {
  return block.toLocaleString("en-US");
}

export function formatBlockRanges(ranges: readonly BlockRange[]) {
  // Adjacent verified scan pages can be shown as one inclusive range.
  const sorted = [...ranges].sort((a, b) => a.fromBlock < b.fromBlock ? -1 : a.fromBlock > b.fromBlock ? 1 : 0);
  const merged: BlockRange[] = [];
  for (const range of sorted) {
    const last = merged.at(-1);
    if (!last || range.fromBlock > last.toBlock + 1n) merged.push({ ...range });
    else if (range.toBlock > last.toBlock) last.toBlock = range.toBlock;
  }
  return merged.map(({ fromBlock, toBlock }) => fromBlock === toBlock
    ? formatBlock(fromBlock) : `${formatBlock(fromBlock)}–${formatBlock(toBlock)}`).join(", ");
}

const card = "space-y-3 rounded-lg border border-border bg-card p-3 sm:p-4";

function TransactionLink({ chainId, hash }: { chainId: TestnetChainId; hash: Hash }) {
  const chain = testnets[chainId];
  return <a className="inline-flex max-w-full items-center gap-1.5 rounded-sm underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    aria-label={`Transaction ${hash} on ${chain.name}`} href={`${chain.explorer}/tx/${hash}`}>
    <span className="min-w-0 wrap-anywhere">{hash}</span><ExternalLink size={14} className="shrink-0" aria-hidden="true" />
  </a>;
}

function EvidenceFields({ rows }: { rows: { label: string; value: ReactNode }[] }) {
  return <dl className="divide-y divide-border text-sm *:first:pt-0 *:last:pb-0">
    {rows.map(({ label, value }) => <div key={label} className="grid gap-x-3 gap-y-1 py-2 min-[450px]:grid-cols-[auto_minmax(0,1fr)]">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 font-mono text-xs leading-relaxed wrap-anywhere tabular-nums min-[450px]:text-end">{value}</dd>
    </div>)}
  </dl>;
}

function eventFields(log: LogRef) {
  return [
    { label: "Transaction", value: <TransactionLink chainId={log.chainId} hash={log.transactionHash} /> },
    { label: "Block", value: formatBlock(log.blockNumber) },
    { label: "Log index", value: formatBlock(log.logIndex) },
  ];
}

const tones = {
  origin: "border-info/20 bg-info-tint text-info",
  request: "border-trigger/20 bg-trigger-tint text-trigger",
  completion: "border-success/20 bg-success-tint text-success",
  neutral: "border-border bg-card text-muted-foreground",
};

function Stage({ title, chainId, icon: Icon, tone, children }: {
  title: string; chainId?: TestnetChainId; icon: LucideIcon; tone: keyof typeof tones; children: ReactNode;
}) {
  return <li className="relative grid min-w-0 grid-cols-[2rem_minmax(0,1fr)] gap-2 pb-5 before:absolute before:start-4 before:top-4 before:h-full before:w-px before:bg-border-strong last:pb-0 last:before:hidden sm:grid-cols-[2.25rem_minmax(0,1fr)] sm:gap-3 sm:before:start-[1.125rem]">
    <span className={`relative grid size-8 place-items-center rounded-lg border sm:size-9 ${tones[tone]}`}><Icon size={17} aria-hidden="true" /></span>
    <div className="min-w-0 space-y-3">
      <div>
        <h4 className="font-semibold leading-tight">{title}</h4>
        {chainId !== undefined && <p className="mt-1 text-xs text-muted-foreground">{testnets[chainId].name}</p>}
      </div>
      {children}
    </div>
  </li>;
}

function Origin({ origin }: { origin: RunEvidence["origin"] }) {
  const [verification, setVerification] = useState<{ block?: bigint }>();
  const [attempt, setAttempt] = useState(0);
  const status = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    let active = true;
    void readOriginBlock(origin).then((block) => {
      if (active) setVerification({ block });
    }).catch(() => {
      if (active) setVerification({});
    });
    return () => { active = false; };
  }, [origin, attempt]);

  const block = verification?.block;
  return <Stage title="Origin event" chainId={origin.chainId} icon={Zap} tone="origin">
    <div className={card}>
      <EvidenceFields rows={[
        { label: block === undefined ? "Referenced transaction" : "Transaction", value: block === undefined
          ? origin.transactionHash : <TransactionLink chainId={origin.chainId} hash={origin.transactionHash} /> },
        ...(block === undefined ? [] : [{ label: "Block", value: formatBlock(block) }]),
        { label: "Log index", value: formatBlock(origin.logIndex) },
      ]} />
      <p ref={status} tabIndex={-1} role="status" className="text-xs leading-relaxed text-muted-foreground">
        {block !== undefined ? "Origin receipt verified." : verification
          ? "Origin receipt unavailable. Transaction referenced by Lasna." : "Checking origin receipt…"}
      </p>
      {verification && block === undefined && <Button variant="outline" type="button" className="max-w-full whitespace-normal"
        onClick={() => { status.current?.focus(); setVerification(undefined); setAttempt((value) => value + 1); }}>
        Retry origin receipt
      </Button>}
    </div>
  </Stage>;
}

export function RunDetails({ run, destination, checkedRanges, lookupState, lookupDisabled, onLookup }: {
  run: RunEvidence;
  destination?: HistoryResult["destination"];
  checkedRanges?: readonly BlockRange[];
  lookupState?: "loading" | "ready" | "failed";
  lookupDisabled: boolean;
  onLookup: () => void;
}) {
  const completion = run.completion;
  const bound = destination?.state === "bound" ? destination : undefined;
  const chainId = completion?.log.chainId ?? (destination?.state === "local-only" ? undefined : destination?.chainId);
  return <div className="space-y-5">
    <ol aria-label="Execution evidence" role="list">
      <Origin key={run.executionId} origin={run.origin} />
      <Stage title="Callback requested" chainId={run.reaction.chainId} icon={ArrowUpRight} tone="request">
        <div className={card}><EvidenceFields rows={eventFields(run.reaction)} /></div>
      </Stage>
      <Stage title={completion ? "Action completed" : "Destination outcome unobserved"} chainId={chainId}
        icon={completion ? Check : CircleHelp} tone={completion ? "completion" : "neutral"}>
        <div className={card}>
          {bound && <p className="text-xs text-muted-foreground">Verified executor <span className="block font-mono wrap-anywhere">{bound.executor}</span></p>}
          {completion ? <>
            <EvidenceFields rows={[...eventFields(completion.log), { label: "Action count", value: formatBlock(completion.actionCount) }]} />
            <p className="text-xs text-muted-foreground">Matching completion observed.</p>
          </> : <p className="text-sm text-muted-foreground">{bound
            ? "No matching destination completion has been observed." : "Destination executor evidence is unavailable."}</p>}
          {!!checkedRanges?.length && <p className="text-xs leading-relaxed text-muted-foreground">
            Checked blocks near this request: {formatBlockRanges(checkedRanges)}.
          </p>}
          {(lookupState || (!completion && bound)) && <p role="status" className="text-xs leading-relaxed text-muted-foreground">
            {lookupState === "loading" ? "Checking destination blocks near the request…"
              : lookupState === "failed" ? "Couldn’t check the destination near this request. Try again or refresh history."
              : lookupState === "ready" ? completion ? "Matching completion found." : "No matching completion in the blocks checked." : ""}
          </p>}
          {bound && (!completion || lookupState === "ready") && <Button type="button" aria-disabled={lookupDisabled || !!completion}
            className="max-w-full whitespace-normal aria-disabled:opacity-50" onClick={onLookup}>
            <RefreshCw size={16} aria-hidden="true" className="shrink-0" /> Find destination outcome
          </Button>}
        </div>
        {!!run.alerts.length && <ul aria-label="On-chain alert records" className="space-y-2">
          {run.alerts.map((alert) => <li key={`${alert.log.transactionHash}:${alert.log.logIndex}`} className={card}>
            <p className="text-sm font-semibold">On-chain alert {alert.code}</p>
            <p className="text-sm wrap-anywhere">{hexToString(alert.message, { size: 32 }).trim() || "No alert message"}</p>
            <EvidenceFields rows={[
              ...(alert.detailKind === 0 ? [] : [{ label: valueLabel(alert.detailKind) ?? "Detail", value: alert.detail }]),
              ...eventFields(alert.log),
            ]} />
          </li>)}
        </ul>}
      </Stage>
    </ol>
    <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground"><Info size={15} aria-hidden="true" className="mt-0.5 shrink-0 text-trigger" /> The timeline shows the on-chain evidence observed so far.</p>
  </div>;
}
