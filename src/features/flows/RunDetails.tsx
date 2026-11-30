"use client";

import { useEffect, useState } from "react";
import { hexToString, type Hash } from "viem";

import { testnets } from "../../config/chains";
import type { TestnetChainId } from "../../lib/blockchain/client";
import { readOriginBlock, type HistoryResult } from "./history-reads";
import type { LogRef, RunEvidence } from "./run-evidence";

function TransactionLink({ chainId, hash }: { chainId: TestnetChainId; hash: Hash }) {
  const chain = testnets[chainId];
  return <a className="break-all font-mono text-xs underline underline-offset-2" aria-label={`Transaction ${hash} on ${chain.name}`}
    href={`${chain.explorer}/tx/${hash}`}>{hash}</a>;
}

function EventReference({ log }: { log: LogRef }) {
  return <>
    <p className="text-sm">{testnets[log.chainId].name} · Block {log.blockNumber.toString()} · Log {log.logIndex}</p>
    <TransactionLink chainId={log.chainId} hash={log.transactionHash} />
  </>;
}

function Origin({ origin }: { origin: RunEvidence["origin"] }) {
  const [verification, setVerification] = useState<{ block?: bigint }>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    void readOriginBlock(origin).then((block) => {
      if (active) setVerification({ block });
    }).catch(() => {
      if (active) setVerification({});
    });
    return () => { active = false; };
  }, [origin, attempt]);

  return <section aria-labelledby="run-origin" className="space-y-1">
    <h4 id="run-origin" className="font-semibold">Origin event</h4>
    <p className="text-sm">{testnets[origin.chainId].name}
      {verification?.block !== undefined && ` · Block ${verification.block}`} · Log {origin.logIndex.toString()}</p>
    {verification?.block !== undefined ? <TransactionLink chainId={origin.chainId} hash={origin.transactionHash} /> : <>
      <p className="break-all font-mono text-xs">{origin.transactionHash}</p>
      <p role="status" className="text-sm text-foreground/75">
        {verification ? "Origin receipt unavailable. Transaction referenced by Lasna." : "Checking origin receipt…"}
      </p>
      {verification && <button type="button" className="rounded-md border border-foreground/20 px-2 py-1.5 text-sm"
        onClick={() => { setVerification(undefined); setAttempt((value) => value + 1); }}>Retry origin receipt</button>}
    </>}
  </section>;
}

export function RunDetails({ run, destination }: { run: RunEvidence; destination?: HistoryResult["destination"] }) {
  return <div className="space-y-5">
    <div className="space-y-1">
      <p className="text-sm font-semibold">Execution ID</p>
      <p className="break-all font-mono text-xs">{run.executionId}</p>
    </div>
    <Origin key={run.executionId} origin={run.origin} />
    <section aria-labelledby="run-reaction" className="space-y-1 border-t border-foreground/15 pt-4">
      <h4 id="run-reaction" className="font-semibold">Callback requested</h4>
      <EventReference log={run.reaction} />
    </section>
    <section aria-labelledby="run-destination" className="space-y-2 border-t border-foreground/15 pt-4">
      <h4 id="run-destination" className="font-semibold">Destination outcome</h4>
      {destination?.state === "bound" && <p className="break-all text-sm">Executor on {testnets[destination.chainId].name} <span className="font-mono text-xs">{destination.executor}</span></p>}
      {run.completion ? <>
        <p className="text-sm font-medium">Action completed · {run.completion.actionCount.toString()} {run.completion.actionCount === 1n ? "action" : "actions"}</p>
        <EventReference log={run.completion.log} />
      </> : <p className="text-sm">Outcome unobserved. {destination?.state === "bound"
        ? "No matching completion event in the available destination evidence."
        : "Destination executor evidence is unavailable."}</p>}
      {!!run.alerts.length && <ul aria-label="Recorded alerts" className="space-y-2">
        {run.alerts.map((alert) => <li key={`${alert.log.transactionHash}:${alert.log.logIndex}`} className="space-y-1 rounded-lg border border-foreground/15 p-3">
          <p className="text-sm font-semibold">Alert {alert.code}</p>
          <p className="break-all text-sm">{hexToString(alert.message, { size: 32 }).trim() || "No alert message"}</p>
          {alert.detailKind !== 0 && <p className="break-all text-sm">Detail <span className="font-mono text-xs">{alert.detail}</span></p>}
          <EventReference log={alert.log} />
        </li>)}
      </ul>}
    </section>
  </div>;
}
