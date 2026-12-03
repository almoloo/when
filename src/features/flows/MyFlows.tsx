"use client";

import dynamic from "next/dynamic";

import { FlowWalletPanel } from "./FlowWalletPanel";

const ConnectedFlows = dynamic(() => import("./owner-flows"), {
  ssr: false,
  loading: () => <FlowWalletPanel state="loading" />,
});

export function MyFlows() {
  const projectId = process.env.NEXT_PUBLIC_REOWN_PROJECT_ID?.trim();
  if (!projectId) return <FlowWalletPanel state="unavailable" />;
  return <ConnectedFlows projectId={projectId} />;
}
