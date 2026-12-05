"use client";

import { useEffect, useRef, useState } from "react";
import { type Address } from "viem";

import { createWorkflowPublicClient } from "../../lib/blockchain/client";
import { getOwnerOperation } from "../../lib/storage/deployments";
import { OwnerControls } from "../flows/OwnerControls";
import { readPublicFlow } from "../flows/discovery";
import type { FoundFlow } from "../flows/owner-actions";
import { verifyCreation, type PendingCreation } from "./pending-child";

export function PendingRecovery({ creation, executor }: { creation: PendingCreation; executor?: Address }) {
  const operation = creation.operation;
  const disclosure = useRef<HTMLDetailsElement>(null);
  const [index, setIndex] = useState<bigint>();
  const [flow, setFlow] = useState<FoundFlow>();
  const [request, setRequest] = useState(0);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (operation.state !== "confirmed") return;
    let active = true;
    const key = `${operation.child.toLowerCase()}:${creation.owner.toLowerCase()}`;
    void getOwnerOperation(key).then((saved) => {
      if (active && disclosure.current && (saved?.state === "submitting" || saved?.state === "submitted")) {
        disclosure.current.open = true;
      }
    }).catch(() => { /* Opening the disclosure remains available. */ });
    return () => { active = false; };
  }, [creation.owner, operation]);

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
    <details ref={disclosure} className="border-t border-border pt-3" onToggle={(event) => {
      if (event.currentTarget.open && request === 0) load();
    }}>
      <summary className="cursor-pointer rounded-sm font-medium">Manage or recover pending funds</summary>
      <div className="mt-3 space-y-2">
        {request > 0 && !flow && !error && <p role="status">Reading pending workflow…</p>}
        {error && <>
          <p role="alert">The pending workflow could not be verified. Retry checking the saved creation receipt.</p>
          <button type="button" className="underline" onClick={load}>Retry pending workflow check</button>
        </>}
        {flow && <OwnerControls flow={flow} index={index} pendingExecutor={executor} onConfirmed={load} />}
      </div>
    </details>
  );
}
