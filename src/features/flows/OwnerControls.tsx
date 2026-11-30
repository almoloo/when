"use client";

import dynamic from "next/dynamic";
import type { Address } from "viem";
import type { FoundFlow } from "./owner-actions";

const ConnectedControls = dynamic(() => import("./owner-controls"), { ssr: false });

export function OwnerControls({ flow, index, pendingExecutor, onConfirmed }: {
  flow: FoundFlow; index?: bigint; pendingExecutor?: Address; onConfirmed: () => void;
}) {
  const projectId = process.env.NEXT_PUBLIC_REOWN_PROJECT_ID?.trim();
  if (!projectId || !flow.workflow) return null;
  return <ConnectedControls projectId={projectId} flow={flow} index={index}
    pendingExecutor={pendingExecutor} onConfirmed={onConfirmed} />;
}
