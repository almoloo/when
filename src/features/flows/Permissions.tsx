"use client";

import { useEffect, useState } from "react";
import { isAddressEqual, zeroAddress } from "viem";

import { testnets } from "../../config/chains";
import { createWorkflowPublicClient } from "../../lib/blockchain/client";
import type { readPublicFlowDetails } from "./discovery";
import { FlowAddress } from "./FlowAddress";
import { DetailInfo, DetailRows, FlowDetailPanel } from "./FlowDetailPanel";
import { OwnerControls } from "./OwnerControls";
import { Funding } from "./Funding";
import { SpendingPolicies } from "./SpendingPolicies";
import { readPermissions, type PermissionState } from "./permission-reads";

type Flow = Exclude<Awaited<ReturnType<typeof readPublicFlowDetails>>, { state: "unknown" }>;

export function WorkflowOperations({ flow, completed, index, readOnly, onConfirmed }: {
  flow: Flow; completed: boolean; index?: bigint; readOnly: boolean; onConfirmed: () => void;
}) {
  const [snapshot, setSnapshot] = useState<{ flow: Flow; permissions: PermissionState }>();
  const permissions = snapshot?.flow === flow ? snapshot.permissions : undefined;
  const local = flow.view.destination === 0n;
  const unbound = !local && isAddressEqual(flow.view.executor, zeroAddress);

  useEffect(() => {
    if (flow.state !== "found" || !flow.workflow || local || unbound) return;
    let active = true;
    void readPermissions(createWorkflowPublicClient, flow).then((result) => {
      if (active) setSnapshot({ flow, permissions: result });
    }).catch(() => {
      if (active) setSnapshot({ flow, permissions: { state: "unavailable" } });
    });
    return () => { active = false; };
  }, [flow, local, unbound]);

  const loading = !!flow.workflow && !local && !unbound && permissions === undefined;
  const verified = permissions?.state === "verified" ? permissions : undefined;
  const chainId = flow.view.destination === 84532n ? 84532 : flow.view.destination === 1301n ? 1301 : undefined;
  const binding = local ? "Not applicable" : unbound ? "No bound executor"
    : loading ? "Reading…" : verified ? "Verified" : "Unavailable";
  const execution = local ? "Not applicable" : unbound ? "No bound executor"
    : loading ? "Reading…" : verified?.enabled === true ? "Enabled" : verified?.enabled === false ? "Disabled" : "Unavailable";
  const oneShot = loading ? "Reading…" : verified?.oneShot === undefined ? "Unavailable"
    : !verified.oneShot ? "Off" : completed ? "Consumed · Completion observed" : "On · Consumption unverified";
  const lifecycleTone = flow.view.state === "Active" ? "text-success"
    : flow.view.state === "Ended" ? "text-muted-foreground" : "text-warning";

  return <>
    <FlowDetailPanel id="workflow-permissions" title="Permissions" description="Lifecycle and execution access.">
      {loading && <p className="sr-only" role="status">Reading destination permissions and funding…</p>}
      <DetailRows rows={[
        { label: "Workflow lifecycle", value: <span className={lifecycleTone}>{flow.view.state}</span> },
        { label: "Subscription status", value: "Unverified" },
        { label: "Executor binding", value: binding },
        { label: "Destination executor", value: <span className={verified?.enabled === false ? "text-warning" : undefined}>{execution}</span> },
        { label: "One-shot", value: oneShot },
      ]} />
      {verified && <div className="rounded-lg border border-border bg-background px-3 pt-3 pb-1">
        <p className="text-xs text-muted-foreground">Executor · {testnets[verified.chainId].name}</p>
        <FlowAddress key={verified.executor} address={verified.executor} label="executor" chainId={verified.chainId} />
      </div>}
      <DetailInfo>Lifecycle and destination execution permission are separate.</DetailInfo>
    </FlowDetailPanel>
    <Funding lasna={flow.funding.lasna} destination={local || unbound ? { state: "none" }
      : verified ? { state: "verified", chainId: verified.chainId, fees: verified.fees }
      : { state: loading ? "loading" : "unavailable", chainId }} />
    <SpendingPolicies verified={verified} knownEmpty={flow.workflow?.policies.length === 0} loading={loading} />
    <OwnerControls presentation="details" flow={flow} index={index} permissions={permissions}
      readOnly={readOnly || !flow.workflow} onConfirmed={onConfirmed} />
  </>;
}
