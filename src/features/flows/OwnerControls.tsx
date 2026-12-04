"use client";

import dynamic from "next/dynamic";
import type { Address } from "viem";

import type { FoundFlow } from "./owner-actions";
import { OwnerAvailability, OwnerManagement } from "./OwnerManagement";
import type { PermissionState } from "./permission-reads";

export type OwnerControlFlow = Pick<FoundFlow, "address" | "owner" | "view" | "workflow" | "funding">;
export type OwnerControlProps = {
  flow: OwnerControlFlow;
  index?: bigint;
  pendingExecutor?: Address;
  onConfirmed: () => void;
  readOnly?: boolean;
  presentation?: "details";
  permissions?: PermissionState;
};

const ConnectedControls = dynamic(() => import("./owner-controls"), { ssr: false });

export function OwnerControls(props: OwnerControlProps) {
  const projectId = process.env.NEXT_PUBLIC_REOWN_PROJECT_ID?.trim();
  if (!projectId || (!props.flow.workflow && props.presentation !== "details")) {
    return props.presentation === "details" ? <OwnerManagement>
      <OwnerAvailability>{props.flow.workflow ? "Wallet management is unavailable in this environment."
        : "Management unavailable until the required reads can be verified."}</OwnerAvailability>
    </OwnerManagement> : null;
  }
  return <ConnectedControls projectId={projectId} {...props} />;
}
