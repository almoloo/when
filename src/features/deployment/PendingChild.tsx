"use client";

import { useEffect, useRef, useState } from "react";
import { encodeFunctionData, BaseError, type Address, type Hash } from "viem";
import { useConfig } from "wagmi";

import { testnets } from "../../config/chains";
import { lasnaChainId } from "../../config/workflow-release";
import { createWorkflowPublicClient } from "../../lib/blockchain/client";
import { claimCreation, getCreation, updateCreation } from "../../lib/storage/deployments";
import { checkBeforeWalletSend, reviewedWallet, walletRequestDeclined } from "../../lib/wallet/reviewed-transaction";
import type { Workflow } from "../../lib/workflow/schema";
import { Activation } from "./ActivationReview";
import { creationCall, creationIntent, creationKey, verifyCreation, type PendingCreation } from "./pending-child";
import { deploymentQuoteLifetimeMs, reviewDeployment } from "./plan";

const buttonStyle = "rounded-lg border border-foreground/20 px-3 py-1.5 font-medium";
type Quote = Awaited<ReturnType<typeof reviewDeployment>>;

export function PendingChild({ draftId, workflow, owner, chainId, quote }: {
  draftId: string;
  workflow: Workflow | null;
  owner: Address;
  chainId?: number;
  quote?: Quote;
}) {
  const config = useConfig();
  const [record, setRecord] = useState<PendingCreation | null>();
  const [hashInput, setHashInput] = useState<string>();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const inProgress = useRef(false);
  const key = creationKey(draftId, owner);

  useEffect(() => {
    let active = true;
    void getCreation(key).then((saved) => {
      if (active) setRecord(saved ?? null);
    }).catch(() => {
      if (active) setMessage("Couldn’t open saved deployment recovery. Check browser storage and reload.");
    });
    return () => { active = false; };
  }, [key]);

  async function run(action: () => Promise<void>) {
    if (inProgress.current) return;
    inProgress.current = true;
    setBusy(true);
    setMessage("");
    try {
      await action();
    } catch (error) {
      setMessage(error instanceof Error && !(error instanceof BaseError)
        ? error.message : "Couldn’t verify this transaction yet. Wait for confirmation and check again.");
    } finally {
      setBusy(false);
      inProgress.current = false;
    }
  }

  async function create() {
    if (!workflow || !quote || chainId !== lasnaChainId || Date.now() - quote.checkedAt >= deploymentQuoteLifetimeMs) {
      throw new Error("Switch to Reactive Lasna and refresh the deployment quote.");
    }
    const reader = createWorkflowPublicClient(lasnaChainId);
    const refreshed = await reviewDeployment(workflow, owner, createWorkflowPublicClient);
    if (refreshed.configHash !== quote.configHash || refreshed.factory !== quote.factory ||
        refreshed.lasnaQuote.estimatedGasFee > quote.lasnaQuote.estimatedGasFee) {
      throw new Error("The factory, configuration or estimated fee changed. Refresh the deployment quote.");
    }

    const wallet = await reviewedWallet(config, owner, lasnaChainId);
    const nonce = await reader.getTransactionCount({ address: owner, blockTag: "pending" });
    const pending = creationIntent(draftId, refreshed, nonce, crypto.randomUUID());
    await claimCreation(pending);
    setRecord(pending);
    await checkBeforeWalletSend(wallet.matches, () => Date.now() - quote.checkedAt < deploymentQuoteLifetimeMs,
      async () => { setRecord(await updateCreation(pending, { state: "declined" })); }, "The wallet or deployment quote changed before signing. Refresh the review.");
    let hash: Hash;
    try {
      hash = await wallet.send({ to: pending.factory, data: encodeFunctionData(creationCall(pending)), value: pending.value, nonce });
    } catch (error) {
      if (!walletRequestDeclined(error)) throw error;
      setRecord(await updateCreation(pending, { state: "declined" }));
      return;
    }
    setHashInput(hash);
    setRecord(await updateCreation(pending, { state: "submitted", hash }));
  }

  async function reconcile(saved: PendingCreation, hash: Hash) {
    const reader = createWorkflowPublicClient(lasnaChainId);
    const operation = await verifyCreation(reader, saved, hash);
    setRecord(await updateCreation(saved, operation));
  }

  const operation = record?.operation;
  const canCreate = record !== undefined && (!operation || operation.state === "declined" || operation.state === "reverted" || operation.state === "cancelled");
  return (
    <section aria-label="Pending workflow creation" className="space-y-2 border-t border-foreground/15 pt-3">
      {operation?.state === "confirmed" && <p role="status" className="break-all">
        Pending workflow creation verified on Lasna · <a className="underline" href={`${testnets[lasnaChainId].explorer}/address/${operation.child}`}>{operation.child}</a>
      </p>}
      {operation?.state === "declined" && <p role="status">The wallet request was declined.</p>}
      {operation?.state === "cancelled" && <p role="status">A confirmed wallet cancellation replaced the creation transaction.</p>}
      {operation?.state === "reverted" && <p role="status">The creation transaction reverted. Refresh the quote before trying again.</p>}
      {record && (operation?.state === "submitted" || operation?.state === "submitting") && (
        <>
          <p role="status">{operation.state === "submitted"
            ? "Creation submitted. Check its receipt before continuing."
            : "Submission status is unknown. Check your wallet activity and enter the Lasna transaction hash."}</p>
          <p className="break-all">Saved config hash · {record.configHash}</p>
          <label className="block space-y-1">
            <span>Creation or replacement hash</span>
            <input className="block w-full rounded border border-foreground/20 px-2 py-1 font-mono"
              value={hashInput ?? (operation.state === "submitted" ? operation.hash : "")}
              onChange={(event) => setHashInput(event.target.value)} />
          </label>
          <button type="button" className={buttonStyle} disabled={busy} onClick={() => {
            const hash = (hashInput ?? (operation.state === "submitted" ? operation.hash : "")).trim();
            if (!/^0x[\da-f]{64}$/i.test(hash)) {
              setMessage("Enter a valid Lasna transaction hash.");
              return;
            }
            void run(() => reconcile(record, hash.toLowerCase() as Hash));
          }}>Check creation receipt</button>
        </>
      )}
      {canCreate && quote && workflow && chainId === lasnaChainId && (
        <button type="button" disabled={busy} className={buttonStyle} onClick={() => void run(create)}>
          Create pending workflow
        </button>
      )}
      {message && <p role="alert">{message}</p>}
      {record && operation?.state === "confirmed" && <Activation record={record} chainId={chainId} onRecord={setRecord} />}
    </section>
  );
}
