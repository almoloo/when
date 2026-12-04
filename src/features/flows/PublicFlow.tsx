"use client";

import { ArrowLeft, Copy, RefreshCw, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { WorkflowBlocks } from "../../components/blocks/WorkflowBlocks";
import { Button } from "../../components/ui/button";
import { createWorkflowPublicClient } from "../../lib/blockchain/client";
import { createDraft } from "../../lib/storage/drafts";
import { draftFromWorkflow } from "../../lib/workflow/draft";
import { publicFlowLocation, readPublicFlowDetails } from "./discovery";
import { WorkflowOperations } from "./Permissions";
import { RunHistory } from "./RunHistory";
import { WorkflowOverview } from "./WorkflowOverview";

type Result = Awaited<ReturnType<typeof readPublicFlowDetails>>;
type Location = NonNullable<ReturnType<typeof publicFlowLocation>>;

function Header({ children }: { children?: ReactNode }) {
  return <header className="space-y-5 sm:space-y-6">
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
      <Link href="/flows" className="inline-flex min-h-11 items-center gap-2 rounded-sm hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
        <ArrowLeft size={14} aria-hidden="true" /> My Flows
      </Link>
      <span aria-hidden="true">/</span><span aria-current="page">Workflow details</span>
    </nav>
    <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
      <div>
        <h1 className="text-3xl font-semibold tracking-tighter md:text-4xl">Workflow details<span aria-hidden="true" className="text-trigger">.</span></h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Inspect configuration, activity and on-chain permissions.</p>
      </div>
      {children && <div className="flex shrink-0 flex-wrap gap-2">{children}</div>}
    </div>
  </header>;
}

const panel = "min-w-0 rounded-xl border border-border bg-surface-raised";
const columns = "grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_400px]";

function Loading() {
  return <>
    <section className={`${panel} space-y-4 rounded-2xl p-4 sm:p-6`}>
      <p role="status" className="text-sm text-muted-foreground">Reading workflow from Lasna…</p>
      <div aria-hidden="true" className="space-y-3">
        <div className="h-6 w-2/5 rounded bg-muted" />
        <div className="h-10 w-4/5 rounded bg-muted" />
        <div className="h-5 w-3/5 rounded bg-muted" />
      </div>
    </section>
    <div className={columns} aria-hidden="true">
      <div className={panel}>
        <p className="border-b border-border p-4 text-lg font-semibold sm:p-5">Deployed workflow</p>
        <div className="m-4 space-y-3 rounded-xl border border-border bg-background p-3 sm:m-5 sm:p-4">
          {[0, 1, 2, 3].map((block) => <div key={block} className="space-y-3 rounded-lg border border-border bg-card p-4">
            <div className="h-5 w-1/2 rounded bg-muted" /><div className="h-3 w-4/5 rounded bg-muted" /><div className="h-3 w-3/5 rounded bg-muted" />
          </div>)}
        </div>
      </div>
      <div className="grid gap-5">
        {["Permissions", "Network fees"].map((title) => <div key={title} className={panel}>
          <p className="border-b border-border p-4 text-lg font-semibold sm:p-5">{title}</p>
          <div className="space-y-3 p-4 sm:p-5">{[0, 1, 2].map((line) => <div key={line} className="h-4 w-4/5 rounded bg-muted" />)}</div>
        </div>)}
      </div>
    </div>
  </>;
}

export function WorkflowDetailsLoading() {
  return <div className="space-y-6">
    <Header><Button type="button" variant="outline" disabled><RefreshCw size={16} aria-hidden="true" /> Refresh</Button></Header>
    <Loading />
  </div>;
}

function Notice({ children, error = false }: { children: ReactNode; error?: boolean }) {
  return <p role={error ? "alert" : "status"} className={`flex items-start gap-2 rounded-lg border p-3 text-sm
    ${error ? "border-destructive/25 bg-destructive/5 text-destructive" : "border-warning/25 bg-warning/5 text-warning"}`}>
    <TriangleAlert size={16} className="mt-0.5 shrink-0" aria-hidden="true" /> {children}
  </p>;
}

function Unavailable({ title, children, retry }: { title: string; children: ReactNode; retry?: () => void }) {
  return <section className="space-y-3 rounded-xl border border-dashed border-input bg-surface-raised px-4 py-10 text-center sm:py-14">
    <TriangleAlert className="mx-auto text-trigger" size={25} aria-hidden="true" />
    <h2 className="text-lg font-semibold">{title}</h2>
    <p className="text-sm text-muted-foreground">{children}</p>
    {retry && <Button type="button" onClick={retry}><RefreshCw size={16} aria-hidden="true" /> Retry</Button>}
  </section>;
}

function FlowDetails({ address, index }: Location) {
  const router = useRouter();
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<Result>();
  const [reading, setReading] = useState(true);
  const inFlight = useRef(true);
  const copying = useRef(false);
  const [cloneStatus, setCloneStatus] = useState<"idle" | "saving" | "failed">("idle");
  const [completed, setCompleted] = useState(false);
  const [historyVersion, setHistoryVersion] = useState(0);
  const [error, setError] = useState("");
  const refreshButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let active = true;
    void readPublicFlowDetails(createWorkflowPublicClient, address, index).then((view) => {
      if (!active) return;
      setCompleted(false);
      setHistoryVersion(revision);
      setResult(view);
    }).catch((reason: unknown) => {
      if (!active) return;
      if (reason instanceof Error && reason.message === "On-chain config hash mismatch.") {
        setResult(undefined);
        setError(reason.message);
      } else {
        setError("Couldn’t read this workflow from Lasna.");
      }
    }).finally(() => {
      if (!active) return;
      inFlight.current = false;
      setReading(false);
    });
    return () => { active = false; };
  }, [address, index, revision]);

  function refresh() {
    if (inFlight.current) return;
    inFlight.current = true;
    setReading(true);
    setError("");
    setRevision((value) => value + 1);
  }

  const flow = result?.state === "unknown" ? undefined : result;
  const workflow = flow?.workflow;
  async function clone() {
    if (!workflow || inFlight.current || error || copying.current) return;
    copying.current = true;
    setCloneStatus("saving");
    try {
      const draft = await createDraft(draftFromWorkflow(workflow, "Cloned Flow"));
      router.push(`/app/${draft.id}`);
    } catch {
      setCloneStatus("failed");
      copying.current = false;
    }
  }

  return <div className="space-y-6">
    <Header>
      <Button ref={refreshButton} type="button" variant="outline" aria-disabled={reading} className="aria-disabled:opacity-50" onClick={refresh}>
        <RefreshCw size={16} aria-hidden="true" /> {reading && flow ? "Refreshing…" : "Refresh"}
      </Button>
      {workflow && <Button type="button" disabled={reading || !!error || cloneStatus === "saving"} onClick={() => void clone()}>
        <Copy size={16} aria-hidden="true" /> {cloneStatus === "saving" ? "Saving draft…" : "Clone to draft"}
      </Button>}
    </Header>
    {flow ? <>
      <WorkflowOverview flow={flow} />
      {reading && <p role="status" className="sr-only">Refreshing workflow details…</p>}
      {error && <Notice>Refresh failed. Showing last loaded results, which may be outdated.</Notice>}
      {flow.state === "partial" && <Notice>Some reads are unavailable. Verified information remains visible.</Notice>}
      {cloneStatus === "failed" && <Notice error>The local draft could not be saved. Try again.</Notice>}
      <nav aria-label="Workflow sections" className="flex flex-wrap gap-x-3 text-sm text-trigger lg:hidden">
        {[["deployed-workflow", "Workflow"], ["run-history", "History"], ["workflow-permissions", "Permissions"], ["owner-management", "Management"]].map(([id, label]) =>
          <a key={id} href={`#${id}`} className="inline-flex min-h-11 items-center rounded-sm hover:underline focus-visible:outline-2 focus-visible:outline-ring">{label}</a>)}
      </nav>
      <div className={columns}>
        <div className="grid min-w-0 gap-5">
          <section id="deployed-workflow" aria-labelledby="deployed-workflow-title" className={`${panel} scroll-mt-24`}>
            <div className="border-b border-border p-4 sm:p-5">
              <h2 id="deployed-workflow-title" className="text-lg font-semibold tracking-tight sm:text-xl">Deployed workflow</h2>
              <p className="mt-1 text-sm text-muted-foreground">The configuration deployed on-chain.</p>
            </div>
            <div className="p-4 sm:p-5">
              {workflow ? <WorkflowBlocks mode="deployed" workflow={workflow} />
                : flow.state === "partial" ? <p className="text-sm text-muted-foreground">Configuration unavailable. Cannot render or clone this workflow.</p>
                  : <div className="space-y-3"><Notice>Unsupported workflow configuration.</Notice><p className="text-sm text-muted-foreground">This workflow uses a configuration version the editor cannot open.</p></div>}
            </div>
          </section>
          <RunHistory key={historyVersion} flow={flow} onCompletionChange={setCompleted} />
        </div>
        <aside aria-label="Workflow operations" className="grid min-w-0 gap-5">
          <WorkflowOperations flow={flow} completed={completed} index={index} onConfirmed={refresh} readOnly={reading || !!error} />
        </aside>
      </div>
    </> : reading ? <Loading /> : error ? <Unavailable title={error} retry={() => { refreshButton.current?.focus(); refresh(); }}>
      Try reading the workflow again, or return to My Flows.
    </Unavailable> : <Unavailable title="Workflow membership could not be verified.">
      Older workflows can be opened using their link from My Flows.
    </Unavailable>}
  </div>;
}

export function PublicFlow({ chainId, contractAddress, index }: { chainId: string; contractAddress: string; index?: string }) {
  const location = publicFlowLocation(chainId, contractAddress, index);
  if (location) return <FlowDetails key={`${location.address}:${location.index}`} {...location} />;
  return <div className="space-y-6">
    <Header />
    <Unavailable title="Invalid workflow link">Open a Lasna workflow using a valid contract address and registry index, if supplied.</Unavailable>
  </div>;
}
