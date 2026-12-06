"use client";

import { Clock, LoaderCircle, ReceiptText, TriangleAlert } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import type { Hash } from "viem";

import { Button } from "../../components/ui/button";
import { testnets } from "../../config/chains";
import type { TestnetChainId } from "../../lib/blockchain/client";
import { DeploymentJournalConflict } from "../../lib/storage/deployments";
import { DeploymentExplorerLink } from "./DeploymentDetails";
import { ReceiptVerificationError, recoveryHash } from "./receipt-recovery";

type Failure = { kind: "invalid" | "unavailable" | "mismatch" | "evidence" | "conflict"; message: string };

export function ReceiptRecovery({ operation, chainId, savedHash, creation = false, awaitingWallet = false, onVerify }: {
  operation: string;
  chainId: TestnetChainId;
  savedHash?: Hash;
  creation?: boolean;
  awaitingWallet?: boolean;
  onVerify: (hash: Hash) => Promise<void>;
}) {
  const [input, setInput] = useState<string>();
  const [failure, setFailure] = useState<Failure>();
  const [checking, setChecking] = useState(false);
  const busy = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fieldId = useId();
  const { name: network } = testnets[chainId];
  const hashValue = input ?? savedHash ?? "";

  useEffect(() => { heading.current?.focus(); }, []);

  async function checkReceipt() {
    if (busy.current || failure?.kind === "conflict") return;
    const hash = recoveryHash(hashValue);
    if (!hash) {
      setFailure({ kind: "invalid", message: `Enter a valid ${network} transaction hash.` });
      inputRef.current?.focus();
      return;
    }
    busy.current = true;
    setChecking(true);
    setFailure(undefined);
    try {
      await onVerify(hash);
    } catch (error) {
      if (error instanceof ReceiptVerificationError) {
        setFailure({ kind: error.kind, message: error.message });
      } else if (error instanceof DeploymentJournalConflict) {
        setFailure({ kind: "conflict", message: error.message });
      } else {
        setFailure({ kind: "unavailable", message: "Couldn’t verify this transaction yet. Wait for confirmation and check again." });
      }
    } finally {
      busy.current = false;
      setChecking(false);
    }
  }

  const title = checking ? "Checking receipt…"
    : failure?.kind === "mismatch" ? "Receipt doesn’t match"
    : failure?.kind === "unavailable" ? "Transaction not verified yet"
    : failure?.kind === "evidence" ? "Expected evidence could not be verified"
    : failure?.kind === "conflict" ? "Deployment changed in another tab"
    : savedHash ? "Transaction submitted" : awaitingWallet ? "Awaiting wallet…" : "Submission status unknown";
  const Icon = failure && failure.kind !== "invalid" ? TriangleAlert : savedHash ? ReceiptText : Clock;
  const checkLabel = creation ? "Check creation receipt" : "Check transaction receipt";
  const invalid = failure?.kind === "invalid";
  const controlsDisabled = checking || failure?.kind === "conflict";

  return (
    <form className="space-y-4" onSubmit={(event) => {
      event.preventDefault();
      void checkReceipt();
    }}>
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-warning/25 bg-warning-tint text-warning">
          <Icon size={19} aria-hidden="true" />
        </span>
        <div>
          <p className="text-xs font-semibold tracking-wider text-warning">Receipt recovery</p>
          <h3 ref={heading} tabIndex={-1} className="text-lg font-semibold tracking-tight">{title}</h3>
        </div>
      </div>
      <p role="status" className="sr-only">{checking ? title : ""}</p>
      {failure && !invalid ? <p role="alert" className="text-warning">{failure.message}</p> : (
        <p className="text-muted-foreground">{savedHash ? "Verify the transaction and its result before continuing."
          : awaitingWallet ? `Confirm in your wallet. If you already confirmed, find the transaction in your ${network} wallet activity and enter its hash.`
            : `Find the transaction in your wallet activity on ${network} and enter its hash.`}</p>
      )}
      <dl className="divide-y divide-border rounded-xl border border-border bg-card px-3">
        <div className="flex flex-wrap justify-between gap-x-3 py-2.5"><dt className="text-muted-foreground">Network</dt><dd>{network}</dd></div>
        <div className="flex flex-wrap justify-between gap-x-3 py-2.5"><dt className="text-muted-foreground">Operation</dt><dd>{operation}</dd></div>
      </dl>
      <div className="space-y-2">
        <label htmlFor={fieldId} className="block font-medium">{creation ? "Creation or replacement hash" : "Transaction or replacement hash"}</label>
        <input ref={inputRef} id={fieldId} className="min-h-11 w-full min-w-0 rounded-lg border border-input bg-background px-3 font-mono text-xs focus-visible:outline-2 focus-visible:outline-ring"
          autoComplete="off" autoCapitalize="none" spellCheck={false} aria-invalid={invalid || undefined}
          aria-describedby={`${fieldId}-hint${invalid ? ` ${fieldId}-error` : ""}`} disabled={controlsDisabled}
          value={hashValue} onChange={(event) => {
            setInput(event.target.value);
            setFailure(undefined);
          }} />
        <p id={`${fieldId}-hint`} className="text-muted-foreground">Use the full transaction hash from {network}.</p>
        {invalid && <p id={`${fieldId}-error`} role="alert" className="text-warning">{failure.message}</p>}
        {savedHash && input !== undefined && recoveryHash(input) !== savedHash.toLowerCase() && (
          <Button type="button" variant="outline" disabled={controlsDisabled} onClick={() => {
            inputRef.current?.focus();
            setInput(undefined);
            setFailure(undefined);
          }}>Use wallet hash</Button>
        )}
      </div>
      {savedHash && <DeploymentExplorerLink chainId={chainId} value={savedHash}>
        {`View transaction · ${network}`}
      </DeploymentExplorerLink>}
      <p className="rounded-lg border border-trigger/20 bg-trigger-tint/40 p-3 text-muted-foreground">
        Resolve the saved attempt before starting another transaction.
      </p>
      <Button type="submit" className="w-full" disabled={controlsDisabled} aria-busy={checking}>
        {checking && <LoaderCircle size={16} className="motion-safe:animate-spin" aria-hidden="true" />}
        {checking ? "Checking receipt…" : checkLabel}
      </Button>
    </form>
  );
}
