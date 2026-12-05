import { ArrowRight, Check, LockKeyhole } from "lucide-react";
import type { ReactNode } from "react";

import { testnets } from "../../config/chains";
import { lasnaChainId } from "../../config/workflow-release";
import type { Workflow } from "../../lib/workflow/schema";

type Milestone = "Readiness" | "Creation" | "Destination" | "Activation";

export function deploymentNetworkName(chainId?: number) {
  if (chainId === undefined) return "Unknown network";
  return Object.hasOwn(testnets, chainId) ? testnets[chainId as keyof typeof testnets].name : `Chain ${chainId}`;
}

export function DeploymentPanel({ children }: { children: ReactNode }) {
  return (
    <section aria-label="Deployment review" className="overflow-hidden rounded-2xl border border-border bg-surface-raised text-sm">
      <header className="border-b border-border p-4 sm:p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h2 className="text-xl font-semibold tracking-tight">Deploy workflow</h2>
          <span className="text-xs text-muted-foreground"><span className="mr-1.5 text-trigger" aria-hidden="true">●</span>Testnet only</span>
        </div>
        <p className="mt-1 text-muted-foreground">Review and confirm each transaction.</p>
      </header>
      {children}
      <footer className="flex items-start gap-2 border-t border-border p-4 text-xs text-muted-foreground sm:p-5">
        <LockKeyhole size={15} className="shrink-0" aria-hidden="true" />
        <p>Every on-chain transaction requires your wallet confirmation.</p>
      </footer>
    </section>
  );
}

export function DeploymentProgress({ workflow, current = "Readiness", verifiedCreation = false, verifiedDestination = false, activated = false }: {
  workflow: Workflow | null;
  current?: Milestone;
  verifiedCreation?: boolean;
  verifiedDestination?: boolean;
  activated?: boolean;
}) {
  const hasDestination = workflow?.destinationChainId !== null;
  const milestones: Milestone[] = hasDestination
    ? ["Readiness", "Creation", "Destination", "Activation"]
    : ["Readiness", "Creation", "Activation"];
  const complete = (step: Milestone) => activated || (step === "Readiness" && current !== "Readiness") ||
    (step === "Creation" && verifiedCreation) || (step === "Destination" && verifiedDestination);
  const origin = workflow?.trigger.kind === "scheduled" ? lasnaChainId : workflow?.trigger.chainId;

  return (
    <>
      <ol aria-label="Deployment progress" className="flex gap-1 border-b border-border px-2 py-4 sm:px-4">
        {milestones.map((step, index) => {
          const done = complete(step);
          const active = !activated && step === current;
          return (
            <li key={step} aria-current={active ? "step" : undefined} className="relative flex min-w-0 flex-1 flex-col items-center gap-2 text-center">
              {index > 0 && <span aria-hidden="true" className={`absolute right-[calc(50%+1.25rem)] top-4 h-px w-[calc(100%-2.25rem)] ${complete(milestones[index - 1]) ? "bg-success/40" : "bg-border"}`} />}
              <span className={`relative grid size-8 place-items-center rounded-full border ${done
                ? "border-success/35 bg-success-tint text-success" : active
                  ? "border-primary bg-primary font-semibold text-primary-foreground" : "border-input bg-card text-muted-foreground"}`}>
                {done ? <><Check size={16} aria-hidden="true" /><span className="sr-only">Complete</span></> : index + 1}
              </span>
              <span className={`text-[11px] sm:text-xs ${active ? "font-semibold" : "text-muted-foreground"}`}>{step}</span>
            </li>
          );
        })}
      </ol>
      {workflow && (
        <section aria-label="Execution route" className="mx-4 mt-4 space-y-2 rounded-xl border border-border bg-background p-3 sm:mx-5">
          <h3 className="text-xs font-semibold tracking-wider text-muted-foreground">EXECUTION ROUTE</h3>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>{deploymentNetworkName(origin)}</span><ArrowRight size={14} aria-hidden="true" />
            <span>Lasna</span>{workflow.destinationChainId !== null &&
              <><ArrowRight size={14} aria-hidden="true" /><span>{deploymentNetworkName(workflow.destinationChainId)}</span></>}
          </p>
          <p className="text-xs text-muted-foreground">
            {workflow.destinationChainId === null ? "Origin · Local execution on Lasna" : "Origin · Reactive network · Destination"}
          </p>
        </section>
      )}
    </>
  );
}
