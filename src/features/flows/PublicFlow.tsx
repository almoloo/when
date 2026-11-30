"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BaseError, type Address } from "viem";

import { WorkflowBlocks } from "../../components/blocks/WorkflowBlocks";
import { testnets } from "../../config/chains";
import { createWorkflowPublicClient } from "../../lib/blockchain/client";
import { createDraft } from "../../lib/storage/drafts";
import { draftFromWorkflow } from "../../lib/workflow/draft";
import type { Workflow } from "../../lib/workflow/schema";
import { publicFlowLocation, readPublicFlow } from "./discovery";
import { Permissions } from "./Permissions";
import { OwnerControls } from "./OwnerControls";
import { RunHistory } from "./RunHistory";

const button = "rounded-lg border border-foreground/20 px-3 py-1.5 text-sm font-medium disabled:opacity-50";
type Result = Awaited<ReturnType<typeof readPublicFlow>>;

function Clone({ workflow }: { workflow: Workflow }) {
  const router = useRouter();
  const copying = useRef(false);
  const [status, setStatus] = useState<"idle" | "copying" | "failed">("idle");

  async function clone() {
    if (copying.current) return;
    copying.current = true;
    setStatus("copying");
    try {
      const draft = await createDraft(draftFromWorkflow(workflow, "Cloned Flow"));
      router.push(`/app/${draft.id}`);
    } catch {
      setStatus("failed");
      copying.current = false;
    }
  }

  return <>
    <button type="button" className={button} disabled={status === "copying"} onClick={() => void clone()}>
      {status === "copying" ? "Saving draft…" : "Clone to draft"}
    </button>
    {status === "failed" && <p role="alert">The local draft could not be saved. Try again.</p>}
  </>;
}

function FlowDetails({ address, index }: { address: Address; index?: bigint }) {
  const [request, setRequest] = useState(0);
  const [result, setResult] = useState<Result>();
  const [completed, setCompleted] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    void readPublicFlow(createWorkflowPublicClient, address, index).then((view) => {
      if (active) setResult(view);
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error && !(reason instanceof BaseError) ? reason.message
        : "Couldn’t read this workflow from Lasna.");
    });
    return () => { active = false; };
  }, [address, index, request]);

  function refresh() {
    setResult(undefined);
    setCompleted(false);
    setError("");
    setRequest((value) => value + 1);
  }

  if (error) return <div className="space-y-3">
    <p role="alert">{error}</p>
    <button type="button" className={button} onClick={refresh}>Retry</button>
  </div>;
  if (!result) return <p role="status">Reading workflow from Lasna…</p>;
  if (result.state === "unknown") return <p>Workflow membership could not be verified. Older workflows can be opened using their link from My Flows.</p>;

  const { view, owner, workflow } = result;
  const seconds = view.lastRequestedAt;
  const timestamp = seconds > 0n && seconds <= 8_640_000_000_000n ? new Date(Number(seconds) * 1000) : null;
  const destination = Number(view.destination);
  return (
    <div className="space-y-6">
      <section aria-label="Workflow status" className="space-y-2 rounded-xl border border-foreground/15 p-4">
        <p className="break-all"><a className="underline" href={`${testnets[5318007].explorer}/address/${address}`}>{address}</a></p>
        <p className="break-all text-sm">Owner {owner}</p>
        <p>{view.state} · Reactive Lasna
          {(destination === 84532 || destination === 1301) && ` · Destination on ${testnets[destination].name}`}
          {view.destination === 0n && " · Local execution"}</p>
        <p>{view.requestedCount.toString()} callback requests</p>
        <p>Last callback request · {timestamp ? <time dateTime={timestamp.toISOString()}>{timestamp.toISOString()}</time> : "Unavailable"}</p>
        <button type="button" className={button} onClick={refresh}>Refresh</button>
      </section>
      <OwnerControls flow={result} index={index} onConfirmed={refresh} />
      <RunHistory flow={result} onCompletionChange={setCompleted} />
      <Permissions flow={result} completed={completed} />
      <section aria-labelledby="deployed-workflow" className="space-y-3">
        <h2 id="deployed-workflow" className="text-xl font-semibold">Deployed workflow</h2>
        {workflow
          ? <><WorkflowBlocks mode="deployed" workflow={workflow} /><Clone workflow={workflow} /></>
          : <p>This workflow uses a configuration version the editor cannot open.</p>}
      </section>
    </div>
  );
}

export function PublicFlow({ chainId, contractAddress, index }: { chainId: string; contractAddress: string; index?: string }) {
  const location = publicFlowLocation(chainId, contractAddress, index);
  return (
    <div className="space-y-5">
      <Link href="/flows" className="text-sm underline">My Flows</Link>
      <h1 className="text-3xl font-semibold tracking-tight">Workflow details</h1>
      {location
        ? <FlowDetails key={`${location.address}:${location.index}`} {...location} />
        : <p>Open a Lasna workflow using a valid contract address and registry index.</p>}
    </div>
  );
}
