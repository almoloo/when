"use client";

import dynamic from "next/dynamic";
import type { Workflow } from "../../lib/workflow/schema";

const ConnectedReview = dynamic(() => import("./connected-review"), {
  ssr: false,
  loading: () => <p role="status">Loading deployment review…</p>,
});

export function DeploymentReview({ draftId, workflow }: { draftId: string; workflow: Workflow | null }) {
  const projectId = process.env.NEXT_PUBLIC_REOWN_PROJECT_ID?.trim();
  return projectId
    ? <ConnectedReview draftId={draftId} workflow={workflow} projectId={projectId} />
    : <p className="text-sm text-foreground/70">Set up wallet connection to review deployment.</p>;
}
