"use client";

import dynamic from "next/dynamic";

const ConnectedFlows = dynamic(() => import("./owner-flows"), {
  ssr: false,
  loading: () => <p role="status">Loading wallet…</p>,
});

export function MyFlows() {
  const projectId = process.env.NEXT_PUBLIC_REOWN_PROJECT_ID?.trim();
  if (!projectId) return <p>Wallet connection is unavailable. Set up a Reown project to open My Flows.</p>;
  return <ConnectedFlows projectId={projectId} />;
}
