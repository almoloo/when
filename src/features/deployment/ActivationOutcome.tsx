import { ArrowRight, Check, TriangleAlert } from "lucide-react";
import Link from "next/link";
import type { Address, Hash } from "viem";

import { buttonVariants } from "../../components/ui/button";
import type { TestnetChainId } from "../../lib/blockchain/client";
import { publicFlowHref } from "../flows/discovery";
import { DeploymentExplorerLink } from "./DeploymentDetails";
import { deploymentNetworkName } from "./DeploymentPanel";

export function ActivationOutcome({ child, registryIndex, chainId, destination, hash, subscriptionReceipt }: {
  child: Address;
  registryIndex?: string;
  chainId: TestnetChainId;
  destination: TestnetChainId | null;
  hash: Hash;
  subscriptionReceipt?: boolean;
}) {
  return (
    <div className="space-y-4">
      <div role="status" className="space-y-2 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-full border border-success/25 bg-success-tint text-success">
          <Check size={26} aria-hidden="true" />
        </span>
        <p className="text-xs font-semibold tracking-wider text-success">Activation verified</p>
        <h3 className="text-xl font-semibold tracking-tight">Your workflow is deployed.</h3>
        <p className="text-muted-foreground">{subscriptionReceipt
          ? "Lasna recorded activation and the trigger subscription. Current filter status is unavailable."
          : "Activation was confirmed on Lasna. The expected subscription log could not be independently verified."}</p>
      </div>
      <dl className="divide-y divide-border rounded-xl border border-border bg-card px-3">
        <div className="space-y-1 py-2.5">
          <dt className="text-muted-foreground">Workflow contract</dt>
          <dd className="font-mono text-xs"><DeploymentExplorerLink chainId={chainId} kind="address" value={child}>{child}</DeploymentExplorerLink></dd>
        </div>
        <div className="flex flex-wrap justify-between gap-2 py-2.5">
          <dt className="text-muted-foreground">Lifecycle at verification</dt><dd>Active</dd>
        </div>
        <div className="flex flex-wrap justify-between gap-2 py-2.5">
          <dt className="text-muted-foreground">Destination</dt>
          <dd>{destination === null ? "Local execution on Lasna" : deploymentNetworkName(destination)}</dd>
        </div>
      </dl>
      <DeploymentExplorerLink chainId={chainId} value={hash}>Activation receipt</DeploymentExplorerLink>
      {!subscriptionReceipt && <p className="flex items-center gap-2 rounded-lg border border-warning/30 bg-warning-tint p-3 text-warning">
        <TriangleAlert size={16} aria-hidden="true" />Subscription unverified
      </p>}
      <p className="text-muted-foreground">Open the flow to inspect execution history and destination receipts.</p>
      <Link className={buttonVariants({ className: "w-full" })}
        href={publicFlowHref(child, registryIndex === undefined ? undefined : BigInt(registryIndex))}>
        View flow <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </div>
  );
}
