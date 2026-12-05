import { ChevronDown, ExternalLink } from "lucide-react";
import type { Address, Hash } from "viem";
import { testnets } from "../../config/chains";
import type { TestnetChainId } from "../../lib/blockchain/client";
import { stepLabel } from "./activation";
import type { PendingCreation } from "./pending-child";

export function DeploymentExplorerLink({ chainId, kind = "tx", value, children }: {
  chainId: TestnetChainId;
  kind?: "tx" | "address";
  value: Address | Hash;
  children: string;
}) {
  return (
    <a className="inline-flex min-w-0 items-center gap-2 text-trigger underline-offset-4 hover:underline"
      href={`${testnets[chainId].explorer}/${kind}/${value}`} target="_blank" rel="noreferrer">
      <span className="min-w-0 [overflow-wrap:anywhere]">{children}</span><ExternalLink className="shrink-0" size={14} aria-hidden="true" />
    </a>
  );
}

export function DeploymentDetails({ record }: { record: PendingCreation }) {
  const operation = record.operation;
  const executor = record.activation?.operations.find((entry) => entry.kind === "deployExecutor" && entry.state === "confirmed" && entry.executor);
  return (
    <details className="group border-t border-border pt-3">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-sm font-medium focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
        Deployment details <ChevronDown size={16} aria-hidden="true" className="group-open:rotate-180" />
      </summary>
      <dl className="space-y-3 pb-2 text-xs">
        <div><dt className="text-muted-foreground">Saved configuration hash</dt><dd className="font-mono [overflow-wrap:anywhere]">{record.configHash}</dd></div>
        {operation.state === "confirmed" && (
          <>
            <div><dt className="text-muted-foreground">Workflow contract</dt><dd><DeploymentExplorerLink chainId={record.chainId} kind="address" value={operation.child}>{operation.child}</DeploymentExplorerLink></dd></div>
            {operation.registryIndex !== undefined &&
              <div><dt className="text-muted-foreground">Owner registry index</dt><dd className="font-mono">{operation.registryIndex}</dd></div>}
          </>
        )}
        {executor?.executor && <div><dt className="text-muted-foreground">Verified executor</dt><dd>
          <DeploymentExplorerLink chainId={executor.chainId} kind="address" value={executor.executor}>{executor.executor}</DeploymentExplorerLink>
        </dd></div>}
        {"hash" in operation && <div><dt className="text-muted-foreground">Creation · {operation.state}</dt><dd>
          <DeploymentExplorerLink chainId={record.chainId} value={operation.hash}>{operation.hash}</DeploymentExplorerLink>
        </dd></div>}
        {record.activation?.operations.map((entry) => entry.hash && (
          <div key={`${entry.chainId}:${entry.hash}`}>
            <dt className="text-muted-foreground">{stepLabel[entry.kind]} · {entry.state} · {testnets[entry.chainId].name}</dt>
            <dd><DeploymentExplorerLink chainId={entry.chainId} value={entry.hash}>{entry.hash}</DeploymentExplorerLink></dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
