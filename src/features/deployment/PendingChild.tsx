"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { CheckCircle2, ChevronDown } from "lucide-react";
import { encodeFunctionData, BaseError, type Address, type Hash } from "viem";
import { useConfig } from "wagmi";

import { WorkflowBlocks } from "../../components/blocks/WorkflowBlocks";
import { testnets } from "../../config/chains";
import { lasnaChainId } from "../../config/workflow-release";
import { createWorkflowPublicClient } from "../../lib/blockchain/client";
import { claimCreation, observeCreation, updateCreation } from "../../lib/storage/deployments";
import { checkBeforeWalletSend, ensureWalletNetwork, reviewedWallet, walletRequestDeclined } from "../../lib/wallet/reviewed-transaction";
import { decodeWorkflow, encodeWorkflow } from "../../lib/workflow/codec";
import type { Workflow } from "../../lib/workflow/schema";
import { DeploymentProgress, deploymentNetworkName } from "./DeploymentPanel";
import { nativeTransactionFact, TransactionReview } from "./TransactionReview";
import { DeploymentDetails, DeploymentExplorerLink } from "./DeploymentDetails";
import { ReceiptRecovery } from "./ReceiptRecovery";
import type { ActivationStep } from "./activation";
import { Activation } from "./ActivationReview";
import { creationCall, creationIntent, creationKey, prepareReviewedCreation, verifyCreation, type PendingCreation } from "./pending-child";
import { deploymentQuoteLifetimeMs, reviewDeployment } from "./plan";
import { useDeploymentWalletRequest } from "./use-deployment-wallet-request";

type Quote = Awaited<ReturnType<typeof reviewDeployment>>;

function sameSnapshot(current: PendingCreation | null | undefined, saved: PendingCreation | null) {
  if (!current || !saved) return current === saved;
  return current.attemptId === saved.attemptId && current.operation.state === saved.operation.state &&
    (!("hash" in current.operation) || ("hash" in saved.operation && current.operation.hash === saved.operation.hash)) &&
    current.activation?.revision === saved.activation?.revision;
}

export function PendingChild({ draftId, workflow, owner, chainId, quote, readiness, creationStage, onQuoteInvalid }: {
  draftId: string;
  workflow: Workflow | null;
  owner: Address;
  chainId?: number;
  quote?: Quote;
  readiness: ReactNode;
  creationStage: boolean;
  onQuoteInvalid: () => void;
}) {
  const config = useConfig();
  const [prepared, setPrepared] = useState<{ record: PendingCreation; kind: ActivationStep["kind"] | undefined }>();
  const onPrepared = useCallback((saved: PendingCreation, kind: ActivationStep["kind"] | undefined) => {
    setPrepared({ record: saved, kind });
  }, []);
  const [record, setSnapshot] = useState<PendingCreation | null>();
  const setRecord = useCallback((saved: PendingCreation | null) => {
    // Keep an identical observation from invalidating an open transaction review.
    setSnapshot((current) => sameSnapshot(current, saved) ? current : saved);
  }, []);
  const walletRequest = useDeploymentWalletRequest();
  const [restoredAttempt, setRestoredAttempt] = useState<string>();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [signing, setSigning] = useState<Quote>();
  const inProgress = useRef(false);
  const active = useRef(true);
  const latest = useRef({ workflow, quote });
  const key = creationKey(draftId, owner);

  useLayoutEffect(() => {
    latest.current = { workflow, quote };
  }, [workflow, quote]);

  useLayoutEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);

  useEffect(() => {
    let initial = true;
    const subscription = observeCreation(key).subscribe({
      next(saved) {
        setRecord(saved ?? null);
        if (initial && saved?.operation.state === "confirmed") setRestoredAttempt(saved.attemptId);
        initial = false;
      },
      error() {
        setMessage("Couldn’t open saved deployment recovery. Check browser storage and reload.");
      },
    });
    return () => subscription.unsubscribe();
  }, [key, setRecord]);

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
    if (!workflow || !quote || Date.now() - quote.checkedAt >= deploymentQuoteLifetimeMs) {
      onQuoteInvalid();
      throw new Error("Refresh the deployment quote.");
    }
    const reviewIsCurrent = () => active.current && latest.current.workflow === workflow &&
      latest.current.quote === quote && Date.now() - quote.checkedAt < deploymentQuoteLifetimeMs;
    const reader = createWorkflowPublicClient(lasnaChainId);
    setSigning(quote);
    try {
      let connectorUid: string | undefined;
      const refreshed = await prepareReviewedCreation(quote, async () => {
        try {
          connectorUid = await ensureWalletNetwork(config, owner, lasnaChainId);
        } catch (error) {
          throw new Error(walletRequestDeclined(error) ? "Network switch declined. Try again."
            : "Couldn’t switch to Reactive Lasna. Select it in your wallet and try again.");
        }
      }, reviewIsCurrent, () => reviewDeployment(workflow, owner, createWorkflowPublicClient)).catch((error: unknown) => {
        if (connectorUid !== undefined && reviewIsCurrent()) onQuoteInvalid();
        throw error;
      });
      const wallet = await reviewedWallet(config, owner, lasnaChainId, connectorUid);
      const nonce = await reader.getTransactionCount({ address: owner, blockTag: "pending" });
      if (!reviewIsCurrent()) throw new Error("Refresh the deployment quote.");
      const pending = creationIntent(draftId, refreshed, nonce, crypto.randomUUID());
      await claimCreation(pending);
      setRecord(pending);
      await checkBeforeWalletSend(wallet.matches, reviewIsCurrent, async () => {
        setRecord(await updateCreation(pending, { state: "declined" }));
        onQuoteInvalid();
      }, "The wallet or deployment quote changed before signing. Refresh the review.");
      const response = wallet.send({ to: pending.factory, data: encodeFunctionData(creationCall(pending)), value: pending.value, nonce });
      walletRequest.send(pending.attemptId, response, async (result) => {
        setRecord(await updateCreation(pending, result));
        if (result.state === "declined") onQuoteInvalid();
      });
    } finally {
      setSigning(undefined);
    }
  }

  async function reconcile(saved: PendingCreation, hash: Hash) {
    const reader = createWorkflowPublicClient(lasnaChainId);
    const operation = await verifyCreation(reader, saved, hash);
    setRecord(await updateCreation(saved, operation));
    if (operation.state === "reverted" || operation.state === "cancelled") onQuoteInvalid();
  }

  const operation = record?.operation;
  const canCreate = record !== undefined && (!operation || operation.state === "declined" || operation.state === "reverted" || operation.state === "cancelled");
  const reviewQuote = signing ?? (canCreate && workflow ? quote : undefined);
  const request = walletRequest.request?.key === record?.attemptId ? walletRequest.request : undefined;
  const verifiedCreation = operation?.state === "confirmed";
  const activeOperation = record?.activation?.operations.at(-1);
  const activated = verifiedCreation && activeOperation?.kind === "activate" && activeOperation.state === "confirmed";
  const preparedKind = prepared?.record === record ? prepared?.kind : undefined;
  const currentKind = preparedKind ?? activeOperation?.kind;
  const current = verifiedCreation
    ? record?.destination === null || currentKind === "activate" || currentKind === "lasnaFunding" ? "Activation" : "Destination"
    : signing || (!canCreate && operation) || (canCreate && creationStage) ? "Creation" : "Readiness";
  const savedAttempt = record && !canCreate ? record : undefined;
  let savedWorkflow: Workflow | null = null;
  if (savedAttempt) {
    try {
      savedWorkflow = decodeWorkflow(savedAttempt.config);
    } catch {
      // Keep recovery available for the stored transaction even if its preview cannot be rendered.
    }
  }

  const draftDiffers = savedAttempt && (!workflow || encodeWorkflow(workflow) !== savedAttempt.config);

  return (
    <>
      <DeploymentProgress workflow={savedAttempt ? savedWorkflow : workflow} current={current} verifiedCreation={verifiedCreation} activated={activated}
        verifiedDestination={preparedKind === "activate" || (activeOperation?.kind === "activate" &&
          (activeOperation.state === "submitted" || activeOperation.state === "submitting"))} />
      <section aria-label="Pending workflow creation" className="space-y-3 p-4 sm:p-5">
        {record === undefined && !message && <p role="status">Checking for saved deployment…</p>}
        {record && operation?.state === "confirmed" && !activated && (
          <div className="space-y-3 rounded-xl border border-success/25 bg-success-tint/25 p-3">
            <div className="flex items-start gap-2">
              <CheckCircle2 size={20} className="shrink-0 text-success" aria-hidden="true" />
              <div>
                <h3 className="font-semibold">{restoredAttempt === record.attemptId ? "Continue pending deployment" : "Workflow created"}</h3>
                <p className="text-warning">Pending activation</p>
              </div>
            </div>
            <p className="text-muted-foreground">This deployment uses the configuration saved when it was created.</p>
            <dl className="space-y-1">
              <dt className="text-muted-foreground">Workflow contract</dt>
              <dd className="font-mono text-xs"><DeploymentExplorerLink chainId={record.chainId} kind="address" value={operation.child}>{operation.child}</DeploymentExplorerLink></dd>
            </dl>
            <DeploymentExplorerLink chainId={record.chainId} value={operation.hash}>Creation receipt</DeploymentExplorerLink>
          </div>
        )}
        {operation?.state === "declined" && <p role="status">The previous creation request ended before submission.</p>}
        {operation?.state === "cancelled" && <p role="status">A confirmed wallet cancellation replaced the creation transaction. Check readiness again to retry.</p>}
        {operation?.state === "reverted" && record && (
          <div role="status" className="space-y-1">
            <p className="font-semibold text-warning">Transaction reverted</p>
            <p>Check readiness again before retrying creation.</p>
            <DeploymentExplorerLink chainId={record.chainId} value={operation.hash}>Creation receipt</DeploymentExplorerLink>
          </div>
        )}
        {savedAttempt && (
          <div className="space-y-2 rounded-xl border border-border px-3">
            {draftDiffers && <p className="pt-3 text-warning">
              The current draft differs from this deployment. Review the saved configuration before continuing.
            </p>}
            <details className="group">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-sm font-medium focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
                Saved deployment configuration <ChevronDown size={16} aria-hidden="true" className="shrink-0 group-open:rotate-180" />
              </summary>
              {savedWorkflow ? <div className="pb-3"><WorkflowBlocks mode="deployed" workflow={savedWorkflow} /></div>
                : <p className="pb-3 text-warning">The saved configuration preview is unavailable.</p>}
            </details>
          </div>
        )}
        {!signing && record && (operation?.state === "submitted" || operation?.state === "submitting") && (
          <ReceiptRecovery key={record.attemptId} operation="Create pending workflow" chainId={record.chainId}
            savedHash={operation.state === "submitted" ? operation.hash : request?.unsavedHash} creation awaitingWallet={request?.waiting}
            onVerify={(hash) => reconcile(record, hash)} />
        )}
        {canCreate && !reviewQuote && readiness}
        {reviewQuote && (
          <TransactionReview operation="Create pending workflow" phase={signing ? "checking" : "review"} facts={[
            { label: "Network", value: testnets[lasnaChainId].name },
            { label: "Owner wallet", value: reviewQuote.owner, monospace: true },
            { label: "Transaction target", value: reviewQuote.factory, monospace: true },
            { label: "Funding beneficiary", value: "New workflow" },
            nativeTransactionFact("Native value", reviewQuote.lasnaFunding, testnets[lasnaChainId].symbol),
            nativeTransactionFact("Estimated gas cost", reviewQuote.lasnaQuote.estimatedGasFee, testnets[lasnaChainId].symbol),
          ]}
          description={chainId === lasnaChainId
            ? "Review the factory call and reaction funding before confirming."
            : `Your wallet is on ${deploymentNetworkName(chainId)}. Creation requires Reactive Lasna, so your wallet may ask you to switch first.`}
          hint="The quote is valid for up to 60 seconds. Creation funds a pending workflow. Activation comes later."
          onConfirm={() => void run(create)} />
        )}
        {message && <p role={busy ? "status" : "alert"}>{message}</p>}
        {record && operation?.state === "confirmed" && <Activation key={record.attemptId} record={record} chainId={chainId} onRecord={setRecord}
          onPrepared={onPrepared} />}
        {record && <DeploymentDetails record={record} />}
      </section>
    </>
  );
}
