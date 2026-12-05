"use client";

import dynamic from "next/dynamic";
import { DeploymentPanel, DeploymentProgress } from "./DeploymentPanel";
import type { Workflow } from "../../lib/workflow/schema";

const ConnectedReview = dynamic(() => import("./connected-review"), {
  ssr: false,
  loading: () => <DeploymentPanel><p role="status" className="p-4">Loading deployment review…</p></DeploymentPanel>,
});

export function DeploymentReview({ draftId, workflow }: { draftId: string; workflow: Workflow | null }) {
  const projectId = process.env.NEXT_PUBLIC_REOWN_PROJECT_ID?.trim();
  return projectId
    ? <ConnectedReview draftId={draftId} workflow={workflow} projectId={projectId} />
    : (
      <DeploymentPanel>
        <DeploymentProgress workflow={workflow} />
        <div className="space-y-2 p-4 sm:p-5">
          <h3 className="text-base font-semibold">Wallet connection unavailable</h3>
          <p className="text-muted-foreground">You can still inspect the local workflow preview.</p>
        </div>
      </DeploymentPanel>
    );
}
