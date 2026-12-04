"use client";

import { ArrowRight, ArrowUpRight, Check, ChevronRight, Copy, Info, RefreshCw, TriangleAlert, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "../../components/ui/button";
import { testnets } from "../../config/chains";
import { lasnaChainId } from "../../config/workflow-release";
import type { TestnetChainId } from "../../lib/blockchain/client";
import type { FoundFlow, readPublicFlowDetails } from "./discovery";
import { createRunHistory, type HistoryResult } from "./history-reads";
import { formatBlock, formatBlockRanges, RunDetails } from "./RunDetails";
import type { HistoryCoverage, RunEvidence } from "./run-evidence";

const passiveButton = "max-w-full whitespace-normal aria-disabled:opacity-50";
type Props = {
  flow: Exclude<Awaited<ReturnType<typeof readPublicFlowDetails>>, { state: "unknown" }>;
  onCompletionChange: (completed: boolean) => void;
};

function Coverage({ chainId, coverage, startBlock }: { chainId: TestnetChainId; coverage?: HistoryCoverage; startBlock?: bigint }) {
  const hasSnapshot = coverage && "ranges" in coverage;
  const ranges = hasSnapshot ? formatBlockRanges(coverage.ranges) : "";
  const label = coverage?.state === "complete" ? "Complete" : coverage?.state === "partial" ? "Partial"
    : coverage?.state === "unavailable" ? "Unavailable" : "Unscanned";
  return <div className="min-w-0 space-y-1">
    <dt className="flex flex-wrap justify-between gap-x-3 font-medium">
      {testnets[chainId].name}
      <span className={label === "Partial" || label === "Unavailable" ? "text-warning" : "text-muted-foreground"}>{label}</span>
    </dt>
    <dd className="space-y-1 text-xs leading-relaxed text-muted-foreground">
      {ranges && <p>Blocks {ranges} scanned.</p>}
      {hasSnapshot && <p>Snapshot block {formatBlock(coverage.snapshot)}.</p>}
      {!ranges && label !== "Unavailable" && <p>No verified range yet.</p>}
      {coverage?.state === "complete" && <p>Covered from deployment to snapshot.</p>}
      {coverage?.state === "partial" && (startBlock === undefined
        ? <p>Deployment block unknown. Earlier activity may exist.</p> : <p>Earlier blocks remain unchecked.</p>)}
      {coverage?.state === "unavailable" && <p>{coverage.reason}</p>}
      {hasSnapshot && coverage.error && <p>{coverage.error}</p>}
    </dd>
  </div>;
}

function EmptyHistory({ title, children }: { title: string; children: string }) {
  return <div className="space-y-1 rounded-lg border border-dashed border-border-strong px-4 py-6 text-center">
    <p className="font-semibold">{title}</p>
    <p className="text-sm leading-relaxed text-muted-foreground">{children}</p>
  </div>;
}

function ExecutionId({ id }: { id: RunEvidence["executionId"] }) {
  const [message, setMessage] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(id);
      setMessage("Execution ID copied.");
    } catch {
      setMessage("Couldn’t copy. You can select the execution ID.");
    }
  }
  return <div>
    <div className="flex flex-wrap items-center gap-x-2">
      <p className="min-w-0 font-mono text-xs wrap-anywhere text-muted-foreground"><span className="sr-only">Execution ID </span>{id}</p>
      <Button type="button" variant="ghost" aria-label="Copy execution ID" className="size-7 min-h-0 p-0 text-muted-foreground" onClick={() => void copy()}>
        <Copy size={16} aria-hidden="true" />
      </Button>
    </div>
    <p role="status" className="text-xs text-muted-foreground">{message}</p>
  </div>;
}

function History({ flow, onCompletionChange }: { flow: FoundFlow; onCompletionChange: Props["onCompletionChange"] }) {
  const session = useRef<{ reader: NonNullable<ReturnType<typeof createRunHistory>>; signal: AbortSignal } | null>(null);
  const busy = useRef(true);
  const [history, setHistory] = useState<HistoryResult>();
  const [loading, setLoading] = useState<"initial" | "older" | "refresh">("initial");
  const [scanning, setScanning] = useState(true);
  const [failed, setFailed] = useState(false);
  const [failedMode, setFailedMode] = useState<"loadMore" | "refresh">("loadMore");
  const [lookup, setLookup] = useState<{ id: RunEvidence["executionId"]; state: "loading" | "ready" | "failed" }>();
  const [selectedId, setSelectedId] = useState<RunEvidence["executionId"]>();
  const dialog = useRef<HTMLDialogElement>(null);
  const dialogBody = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const refreshButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const reader = createRunHistory(flow, { signal });
    if (!reader) return;
    session.current = { reader, signal };
    void reader.loadMore().then((result) => {
      if (signal.aborted) return;
      setHistory(result);
      onCompletionChange(result?.runs.some((run) => !!run.completion) ?? false);
    }).catch(() => {
      if (!signal.aborted) setFailed(true);
    }).finally(() => {
      if (signal.aborted) return;
      busy.current = false;
      setScanning(false);
    });
    return () => controller.abort();
  }, [flow, onCompletionChange]);

  async function scan(mode: "loadMore" | "refresh") {
    const active = session.current;
    if (!active || active.signal.aborted || busy.current) return;
    busy.current = true;
    setLoading(mode === "refresh" ? "refresh" : "older");
    setScanning(true);
    setFailed(false);
    try {
      const result = await active.reader[mode]();
      if (active.signal.aborted) return;
      setHistory(result);
      if (mode === "refresh") setLookup(undefined);
      onCompletionChange(result?.runs.some((run) => !!run.completion) ?? false);
    } catch {
      if (active.signal.aborted) return;
      setFailedMode(mode);
      setFailed(true);
    } finally {
      if (!active.signal.aborted) {
        busy.current = false;
        setScanning(false);
      }
    }
  }

  async function lookupOutcome(run: RunEvidence) {
    const active = session.current;
    if (!active || active.signal.aborted || busy.current || run.completion) return;
    busy.current = true;
    setLookup({ id: run.executionId, state: "loading" });
    try {
      const result = await active.reader.lookupOutcome(run);
      if (active.signal.aborted) return;
      if (result) {
        setHistory(result);
        onCompletionChange(result.runs.some((entry) => !!entry.completion));
      }
      setLookup({ id: run.executionId, state: result ? "ready" : "failed" });
    } catch {
      if (!active.signal.aborted) setLookup({ id: run.executionId, state: "failed" });
    } finally {
      if (!active.signal.aborted) busy.current = false;
    }
  }

  const destination = history?.destination;
  const selected = history?.runs.find((run) => run.executionId === selectedId);
  const checkedRanges = selected && history?.targetedRanges.get(selected.executionId);
  const destinationCoverage = destination && destination.state !== "local-only" ? destination.coverage : undefined;
  const reactionCoverage = history?.reactionCoverage;
  const scanned = reactionCoverage && "ranges" in reactionCoverage && reactionCoverage.ranges.length > 0;
  const canPage = history?.reactionCursor !== undefined || history?.destinationCursor !== undefined;
  const hasError = failed || [reactionCoverage, destinationCoverage].some((source) =>
    source?.state === "unavailable" || (source?.state === "partial" && source.error));
  const controlsBusy = scanning || lookup?.state === "loading";

  return <>
    {scanning && <p role="status" className="text-sm text-muted-foreground">{loading === "refresh" ? "Refreshing history…"
      : loading === "older" ? "Scanning older blocks…" : "Loading history…"}</p>}
    {scanning && !history && <div aria-hidden="true" className="space-y-3">
      {[0, 1, 2].map((row) => <div key={row} className="h-14 rounded-lg border border-border bg-card" />)}
    </div>}
    {hasError && <p role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/25 bg-destructive/5 p-3 text-sm text-destructive">
      <TriangleAlert size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
      {history?.runs.length || scanned ? "Some history could not be read. Verified evidence remains visible." : "History could not be read. Retry to inspect available evidence."}
    </p>}
    {history && !hasError && !history.runs.length && (scanned
      ? <EmptyHistory title="No callback requests observed">{reactionCoverage?.state === "complete"
        ? "No requests were observed from deployment to the Lasna snapshot."
        : "No requests were observed in the scanned Lasna blocks. Earlier activity may exist."}</EmptyHistory>
      : <EmptyHistory title="History not yet verified">No Lasna history range has been verified yet.</EmptyHistory>)}
    {!!history?.runs.length && <ul role="list" className="divide-y divide-border">
      {history.runs.map((run) => {
        const status = run.completion ? "Action completed" : "Callback requested";
        const Icon = run.completion ? Check : ArrowUpRight;
        const detail = run.completion ? "Matching completion observed" : "Destination outcome unobserved";
        return <li key={run.executionId}>
          <button type="button" aria-haspopup="dialog" aria-label={`${status}, execution ${run.executionId}`}
            className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-md py-3 text-start hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            onClick={(event) => {
              opener.current = event.currentTarget;
              setSelectedId(run.executionId);
              dialog.current?.showModal();
              dialog.current?.scrollTo(0, 0);
              dialogBody.current?.scrollTo(0, 0);
              closeButton.current?.focus();
            }}>
            <span className={`grid size-9 place-items-center rounded-lg ${run.completion ? "bg-success-tint text-success" : "bg-trigger-tint text-trigger"}`}>
              <Icon size={18} aria-hidden="true" />
            </span>
            <span className="min-w-0 space-y-0.5">
              <span className={`block text-sm font-medium ${run.completion ? "text-success" : "text-trigger"}`}>{status}</span>
              <span className="block text-xs leading-relaxed text-muted-foreground"><span className="font-mono">{run.executionId.slice(0, 8)}…{run.executionId.slice(-4)}</span> · Lasna block {formatBlock(run.reaction.blockNumber)}</span>
              <span className="block text-xs text-muted-foreground">{detail}</span>
            </span>
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </li>;
      })}
    </ul>}
    {history && <div className="space-y-3 rounded-lg border border-border bg-background p-3 sm:p-4">
      <h3 className="text-sm font-semibold">Scan coverage</h3>
      <dl className="space-y-3 text-sm">
        <Coverage chainId={lasnaChainId} coverage={reactionCoverage} startBlock={history.reactionStartBlock} />
        {destination && destination.state !== "local-only" && <Coverage chainId={destination.chainId}
          coverage={destinationCoverage} startBlock={history.destinationStartBlock} />}
      </dl>
      {destination?.state === "bound" && <p className="text-xs text-muted-foreground">A run’s destination lookup can cover a different range. Open the run to see its checked blocks.</p>}
      {destination?.state === "unverified" && <p className="text-xs text-muted-foreground">Destination executor evidence is unavailable.</p>}
    </div>}
    <div className="flex flex-wrap justify-between gap-2">
      <Button ref={refreshButton} type="button" variant="outline" className={passiveButton} aria-disabled={controlsBusy} onClick={() => void scan("refresh")}>
        <RefreshCw size={16} className="shrink-0" aria-hidden="true" /> Refresh history
      </Button>
      {hasError && <Button type="button" variant="outline" className={passiveButton} aria-disabled={controlsBusy}
        onClick={() => { if (!busy.current) refreshButton.current?.focus(); void scan(failed ? failedMode : "loadMore"); }}>
        Retry history
      </Button>}
      {canPage && !hasError && <Button type="button" variant="outline" className={passiveButton} aria-disabled={controlsBusy}
        onClick={() => { if (!busy.current) refreshButton.current?.focus(); void scan("loadMore"); }}>
        <ArrowRight size={16} className="shrink-0" aria-hidden="true" /> Load older blocks
      </Button>}
    </div>
    <dialog ref={dialog} aria-labelledby="run-detail-title"
      className="fixed inset-y-0 start-auto end-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden border-border bg-surface-raised text-foreground backdrop:bg-black/60 backdrop:backdrop-blur-[2px] sm:max-w-[560px] sm:border-s [@media(max-height:560px)]:overflow-y-auto"
      onKeyDown={(event) => {
        if (event.key !== "Tab") return;
        const controls = event.currentTarget.querySelectorAll<HTMLElement>("button:not(:disabled), a[href]");
        const first = controls[0];
        const last = controls[controls.length - 1];
        const next = event.shiftKey && document.activeElement === first ? last
          : !event.shiftKey && document.activeElement === last ? first : undefined;
        if (next) {
          event.preventDefault();
          next.focus();
        }
      }}
      onClose={(event) => {
        if (event.currentTarget.open) return;
        const button = opener.current;
        if (button?.isConnected) button.focus();
        else refreshButton.current?.focus();
        setSelectedId(undefined);
      }}>
      <div className="flex h-full min-h-0 flex-col [@media(max-height:560px)]:h-auto">
        <header className="shrink-0 space-y-1 border-b border-border p-4 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold tracking-widest text-muted-foreground">RUN DETAILS</p>
            <Button ref={closeButton} type="button" variant="ghost" className="text-muted-foreground" onClick={() => dialog.current?.close()}>
              <X size={16} aria-hidden="true" /> Close
            </Button>
          </div>
          <h3 id="run-detail-title" className="text-2xl font-semibold tracking-tight sm:text-[26px]">Execution details</h3>
          {selectedId && <ExecutionId key={selectedId} id={selectedId} />}
        </header>
        <div ref={dialogBody} className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 [@media(max-height:560px)]:overflow-visible">
          {selected ? <RunDetails run={selected} destination={destination} checkedRanges={checkedRanges}
            lookupState={lookup?.id === selected.executionId ? lookup.state : checkedRanges ? "ready" : undefined}
            lookupDisabled={controlsBusy} onLookup={() => void lookupOutcome(selected)} />
            : selectedId && <p className="text-sm text-muted-foreground">This run’s evidence is no longer available.</p>}
        </div>
        <footer className="shrink-0 border-t border-border p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
          <Button type="button" variant="outline" onClick={() => dialog.current?.close()}><X size={16} aria-hidden="true" /> Close</Button>
        </footer>
      </div>
    </dialog>
  </>;
}

export function RunHistory({ flow, onCompletionChange }: Props) {
  return <section id="run-history" aria-labelledby="run-history-title" className="min-w-0 scroll-mt-24 rounded-xl border border-border bg-surface-raised">
    <div className="border-b border-border p-4 sm:p-5">
      <h2 id="run-history-title" className="text-lg font-semibold tracking-tight sm:text-xl">Run history</h2>
      <p className="mt-1 text-sm text-muted-foreground">Observed callback requests and destination evidence.</p>
    </div>
    <div className="space-y-4 p-4 sm:p-5">
      {flow.view.destination === 0n ? <EmptyHistory title="Local execution">This workflow executes locally and has no destination callbacks.</EmptyHistory>
        : flow.state === "partial" ? <EmptyHistory title="Configuration unavailable">History can be read once the workflow configuration is available.</EmptyHistory>
        : !flow.workflow ? <EmptyHistory title="History unavailable">Run history is unavailable for this workflow version.</EmptyHistory>
        : <History flow={flow} onCompletionChange={onCompletionChange} />}
      <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground"><Info size={15} aria-hidden="true" className="mt-0.5 shrink-0 text-trigger" /> A callback request does not confirm destination execution.</p>
    </div>
  </section>;
}
