"use client";

import { useEffect, useState } from "react";
import { type Address } from "viem";

import { createWorkflowPublicClient } from "../../lib/blockchain/client";
import { OwnerControls } from "../flows/OwnerControls";
import { readPublicFlow } from "../flows/discovery";
import type { FoundFlow } from "../flows/owner-actions";
import { verifyCreation, type PendingCreation } from "./pending-child";

export function PendingRecovery({ creation, executor }: { creation: PendingCreation; executor?: Address }) {
  const operation = creation.operation;
  const [index, setIndex] = useState<bigint>();
  const [flow, setFlow] = useState<FoundFlow>();
  const [request, setRequest] = useState(0);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (request === 0 || operation.state !== "confirmed") return;
    let active = true;
    async function loadFlow() {
      if (operation.state !== "confirmed") return;
      const verified = operation.registryIndex === undefined
        ? await verifyCreation(createWorkflowPublicClient(creation.chainId), creation, operation.hash)
        : operation;
      if (verified.state !== "confirmed" || verified.registryIndex === undefined) throw new Error("Registry index unavailable.");
      const registryIndex = BigInt(verified.registryIndex);
      const result = await readPublicFlow(createWorkflowPublicClient, operation.child, registryIndex);
      if (active && result.state === "found") {
        setIndex(registryIndex);
        setFlow(result);
      } else if (active) {
        setError(true);
      }
    }
    void loadFlow().catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [creation, operation, request]);

  function load() {
    setError(false);
    setFlow(undefined);
    setRequest((value) => value + 1);
  }

  return (
    <div className="space-y-2">
      <button type="button" className="text-sm underline" onClick={load} disabled={request > 0 && !flow && !error}>
        {request > 0 && !flow && !error ? "Reading pending workflow…" : "Manage or recover pending funds"}
      </button>
      {error && <p role="alert">The pending workflow could not be verified. Retry checking the saved creation receipt.</p>}
      {flow && <OwnerControls flow={flow} index={index} pendingExecutor={executor} onConfirmed={load} />}
    </div>
  );
}
