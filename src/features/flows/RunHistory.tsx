"use client";

import { useEffect, useRef, useState } from "react";

import { testnets } from "../../config/chains";
import { lasnaChainId } from "../../config/workflow-release";
import type { TestnetChainId } from "../../lib/blockchain/client";
import type { FoundFlow } from "./discovery";
import { createRunHistory, type HistoryResult } from "./history-reads";
import { RunDetails } from "./RunDetails";
import type { HistoryCoverage, RunEvidence } from "./run-evidence";

const button = "rounded-lg border border-foreground/20 px-3 py-2 text-sm font-medium hover:bg-foreground/5 aria-disabled:opacity-50";

function Coverage({ chainId, coverage, startBlock }: { chainId: TestnetChainId; coverage?: HistoryCoverage; startBlock?: bigint }) {
  const newest = coverage && "ranges" in coverage ? coverage.ranges[0] : undefined;
  const oldest = coverage && "ranges" in coverage ? coverage.ranges.at(-1) : undefined;
  return <div className="min-w-0 rounded-lg border border-foreground/15 p-3">
    <dt className="font-medium">{testnets[chainId].name}</dt>
    <dd className="mt-1 space-y-1 text-sm text-foreground/75">
      {newest && oldest
        ? <p>Blocks {oldest.fromBlock.toString()}–{newest.toBlock.toString()} scanned</p>
        : <p>{coverage?.state === "unavailable" ? "Coverage unavailable" : "Waiting for a verified scan"}</p>}
      {coverage?.state === "complete" && <p>Covered from deployment to snapshot</p>}
      {coverage?.state === "partial" && <p>{startBlock === undefined ? "Partial coverage · deployment block unknown" : "Partial coverage"}</p>}
      {coverage?.state === "unavailable" && <p>{coverage.reason}</p>}
      {coverage?.state === "partial" && coverage.error && <p>{coverage.error}</p>}
    </dd>
  </div>;
}

type Props = { flow: FoundFlow; onCompletionChange: (completed: boolean) => void };

function History({ flow, onCompletionChange }: Props) {
  const session = useRef<{ reader: NonNullable<ReturnType<typeof createRunHistory>>; signal: AbortSignal } | null>(null);
  const busy = useRef(true);
  const [history, setHistory] = useState<HistoryResult>();
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [lookup, setLookup] = useState<{ id: RunEvidence["executionId"]; state: "loading" | "unobserved" | "failed" }>();
  const [selectedId, setSelectedId] = useState<RunEvidence["executionId"]>();
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const refreshButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const reader = createRunHistory(flow, { signal });
    if (!reader) return;
    session.current = { reader, signal };
    void reader.loadMore().then((result) => {
      if (!signal.aborted) {
        setHistory(result);
        onCompletionChange(result?.runs.some((run) => !!run.completion) ?? false);
      }
    }).catch(() => {
      if (!signal.aborted) setFailed(true);
    }).finally(() => {
      if (!signal.aborted) {
        busy.current = false;
        setLoading(false);
      }
    });
    return () => controller.abort();
  }, [flow, onCompletionChange]);

  async function scan(mode: "loadMore" | "refresh") {
    const active = session.current;
    if (!active || active.signal.aborted || busy.current) return;
    busy.current = true;
    setLoading(true);
    setFailed(false);
    if (mode === "refresh") {
      setHistory(undefined);
      setLookup(undefined);
      onCompletionChange(false);
    }
    try {
      const result = await active.reader[mode]();
      if (!active.signal.aborted) {
        setHistory(result);
        onCompletionChange(result?.runs.some((run) => !!run.completion) ?? false);
      }
    } catch {
      if (!active.signal.aborted) setFailed(true);
    } finally {
      if (!active.signal.aborted) {
        busy.current = false;
        setLoading(false);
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
      if (!active.signal.aborted && result) {
        setHistory(result);
        onCompletionChange(result.runs.some((entry) => !!entry.completion));
        setLookup({ id: run.executionId, state: "unobserved" });
      }
    } catch {
      if (!active.signal.aborted) setLookup({ id: run.executionId, state: "failed" });
    } finally {
      if (!active.signal.aborted) busy.current = false;
    }
  }

  const destination = history?.destination;
  const selected = history?.runs.find((run) => run.executionId === selectedId);
  const destinationCoverage = destination && destination.state !== "local-only" ? destination.coverage : undefined;
  const reactionCoverage = history?.reactionCoverage;
  const scanned = reactionCoverage && "ranges" in reactionCoverage && reactionCoverage.ranges.length > 0;
  const canPage = history?.reactionCursor !== undefined || history?.destinationCursor !== undefined;
  const hasError = failed || [reactionCoverage, destinationCoverage].some((source) =>
    source?.state === "unavailable" || (source?.state === "partial" && source.error));

  return <>
    {history && <dl className="grid gap-2 sm:grid-cols-2">
      <Coverage chainId={lasnaChainId} coverage={reactionCoverage} startBlock={history.reactionStartBlock} />
      {destination && destination.state !== "local-only" && <Coverage chainId={destination.chainId}
        coverage={destinationCoverage} startBlock={history.destinationStartBlock} />}
    </dl>}
    {loading && <p role="status" className="text-sm">Scanning run history…</p>}
    {failed && <p role="alert" className="text-sm">Run history could not be read.</p>}
    {history && !history.runs.length && (scanned
      ? <p className="text-sm">No callback requests observed in the scanned Lasna blocks.</p>
      : <p className="text-sm">No Lasna history range has been verified yet.</p>)}
    {!!history?.runs.length && <ul className="divide-y divide-foreground/15 overflow-hidden rounded-xl border border-foreground/15">
      {history.runs.map((run) => <li key={run.executionId}>
        <button type="button" aria-haspopup="dialog"
          className="flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-3 text-start hover:bg-foreground/5 focus-visible:outline-2 focus-visible:-outline-offset-2"
          onClick={(event) => {
            opener.current = event.currentTarget;
            setSelectedId(run.executionId);
            dialog.current?.showModal();
          }}>
          <span className="min-w-0">
            <span className="block text-sm font-semibold">{run.completion ? "Action completed" : "Callback requested"}</span>
            <span className="block break-all font-mono text-xs text-foreground/75">{run.executionId.slice(0, 14)}…{run.executionId.slice(-8)}</span>
          </span>
          <span className="text-xs text-foreground/75">Lasna block {run.reaction.blockNumber.toString()}</span>
        </button>
      </li>)}
    </ul>}
    <div className="flex flex-wrap gap-2">
      {hasError && <button type="button" className={button} aria-disabled={loading || lookup?.state === "loading"} onClick={() => void scan("loadMore")}>Retry history</button>}
      {canPage && !hasError && <button type="button" className={button} aria-disabled={loading || lookup?.state === "loading"} onClick={() => void scan("loadMore")}>Load older blocks</button>}
      <button ref={refreshButton} type="button" className={button} aria-disabled={loading || lookup?.state === "loading"} onClick={() => void scan("refresh")}>Refresh history</button>
    </div>
    <dialog ref={dialog} aria-labelledby="run-detail-title"
      className="fixed inset-y-0 start-auto end-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden border-foreground/15 bg-background text-foreground backdrop:bg-black/50 sm:max-w-xl sm:border-s"
      onClose={(event) => {
        if (event.currentTarget.open) return;
        const button = opener.current;
        if (button?.isConnected) button.focus();
        else refreshButton.current?.focus();
        setSelectedId(undefined);
      }}>
      <div className="flex h-full min-h-0 flex-col">
        <header className="flex items-center justify-between gap-4 border-b border-foreground/15 p-4 sm:p-6">
          <h3 id="run-detail-title" className="text-xl font-semibold tracking-tight">Run details</h3>
          <button type="button" className={button} onClick={() => dialog.current?.close()}>Close</button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
          {selected ? <>
              <RunDetails run={selected} destination={destination} />
              {(!selected.completion || lookup?.id === selected.executionId) && destination?.state === "bound" && <div className="mt-4 space-y-2">
                <button type="button" className={button} aria-disabled={loading || lookup?.state === "loading" || !!selected.completion}
                  onClick={() => void lookupOutcome(selected)}>Find destination outcome</button>
                {lookup && lookup.id === selected.executionId && <p role="status" className="text-sm">
                  {selected.completion ? "Matching completion found near this request."
                    : lookup.state === "loading" ? "Checking destination blocks near the request…" : lookup.state === "failed"
                    ? "Couldn’t check the destination near this request. Try again or refresh history."
                    : "No matching completion in the blocks checked near this request."}
                </p>}
              </div>}
            </>
            : selectedId && <p className="text-sm">This run’s evidence is no longer available.</p>}
        </div>
      </div>
    </dialog>
  </>;
}

export function RunHistory({ flow, onCompletionChange }: Props) {
  return <section aria-labelledby="run-history-title" className="space-y-3 rounded-xl border border-foreground/15 p-4">
    <h2 id="run-history-title" className="text-xl font-semibold tracking-tight">Run history</h2>
    {!flow.workflow ? <p className="text-sm">Run history is unavailable for this workflow version.</p>
      : flow.workflow.destinationChainId === null ? <p className="text-sm">This workflow runs locally on Lasna and has no destination callbacks.</p>
      : <History flow={flow} onCompletionChange={onCompletionChange} />}
  </section>;
}
