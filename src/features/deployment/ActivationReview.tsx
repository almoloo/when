"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { BaseError, formatUnits, zeroAddress, type Hash } from "viem";
import { useConfig } from "wagmi";

import { Button } from "../../components/ui/button";
import { testnets } from "../../config/chains";
import { createWorkflowPublicClient } from "../../lib/blockchain/client";
import { checkBeforeWalletSend, ensureWalletNetwork, reviewedWallet, walletRequestDeclined } from "../../lib/wallet/reviewed-transaction";
import { decodeWorkflow } from "../../lib/workflow/codec";
import { updateActivation } from "../../lib/storage/deployments";
import { nextActivationStep, prepareReviewedActivation, stepLabel, verifyActivationOperation, type ActivationOperation, type ActivationStep } from "./activation";
import { ActivationOutcome } from "./ActivationOutcome";
import { deploymentNetworkName } from "./DeploymentPanel";
import { nativeTransactionFact, TransactionReview, type TransactionFact } from "./TransactionReview";
import { DeploymentExplorerLink } from "./DeploymentDetails";
import { ReceiptRecovery } from "./ReceiptRecovery";
import { PendingRecovery } from "./PendingRecovery";
import type { PendingCreation } from "./pending-child";
import { deploymentQuoteLifetimeMs } from "./plan";

const operationHint = {
  lasnaFunding: "This deposit covers native reaction fees on Lasna.",
  deployExecutor: "The native value funds callback fees for the new executor.",
  executorFunding: "This deposit covers native callback fees for the verified executor.",
  prefund: "Tokens already on the destination chain are transferred to the executor.",
  allowance: "This sets the executor’s exact spending permission for the token.",
  activate: "Check the receipt to verify the workflow lifecycle and executor binding.",
} satisfies Record<ActivationStep["kind"], string>;

function activationReviewFacts(record: PendingCreation, step: ActivationStep, fee: bigint): TransactionFact[] {
  const { name, symbol } = testnets[step.chainId];
  const facts: TransactionFact[] = [
    { label: "Network", value: name },
    { label: "Owner wallet", value: record.owner, monospace: true },
    { label: "Transaction target", value: step.to ?? "New contract", monospace: !!step.to },
  ];
  if (step.kind === "deployExecutor" || step.kind === "lasnaFunding" || step.kind === "executorFunding") {
    facts.push({ label: "Funding beneficiary", value: step.target ?? "New executor", monospace: !!step.target });
  }
  if (step.token && step.amount !== undefined && step.target) {
    const asset = record.assets.find((entry) => entry.token.toLowerCase() === step.token?.toLowerCase());
    facts.push({
      label: step.kind === "allowance" ? "Allowance spender" : "Token recipient",
      value: step.target, monospace: true,
    }, {
      label: step.kind === "allowance" ? "Exact allowance" : "Exact token amount",
      value: asset ? formatUnits(BigInt(step.amount), asset.decimals) : step.amount,
      monospace: true,
      baseUnits: step.amount,
    });
  }
  if (step.token || step.kind === "deployExecutor") {
    const policies = decodeWorkflow(record.config).policies;
    policies.forEach((policy, index) => {
      if (step.token && (policy.token.toLowerCase() !== step.token.toLowerCase()
        || policy.funding !== (step.kind === "allowance" ? "allowance" : "prefunded"))) return;
      const label = `Policy ${index + 1}`;
      facts.push(
        { label: `${label} token`, value: policy.token, monospace: true },
        { label: `${label} ${policy.kind === "deposit" ? "vault" : "recipient"}`, value: policy.target, monospace: true },
        { label: `${label} per-run cap`, value: formatUnits(BigInt(policy.maxPerRun), policy.decimals), baseUnits: policy.maxPerRun },
        { label: `${label} total cap`, value: formatUnits(BigInt(policy.maxTotal), policy.decimals), baseUnits: policy.maxTotal },
      );
    });
  }
  if (step.kind === "activate" && step.target && step.target !== zeroAddress) {
    facts.push({ label: "Verified executor", value: step.target, monospace: true });
  }
  return [...facts, nativeTransactionFact("Native value", BigInt(step.value), symbol),
    nativeTransactionFact("Estimated gas cost", fee, symbol)];
}

async function prepare(record: PendingCreation) {
  const step = await nextActivationStep(record, createWorkflowPublicClient);
  const client = createWorkflowPublicClient(step.chainId);
  const value = BigInt(step.value);
  const balance = await client.getBalance({ address: record.owner });
  if (balance <= value) throw new Error(`Insufficient ${testnets[step.chainId].symbol} for funding and gas.`);
  const [gas, price] = await Promise.all([
    client.estimateGas({ account: record.owner, to: step.to, data: step.data, value }),
    client.getGasPrice(),
  ]);
  const fee = gas * price;
  if (balance < value + fee) throw new Error(`Insufficient ${testnets[step.chainId].symbol} for funding and estimated gas.`);
  return { step, fee, checkedAt: Date.now(), facts: activationReviewFacts(record, step, fee) };
}

export function Activation({ record, chainId, onRecord, onPrepared }: {
  record: PendingCreation;
  chainId?: number;
  onRecord: (record: PendingCreation) => void;
  onPrepared: (record: PendingCreation, kind: ActivationStep["kind"] | undefined) => void;
}) {
  const config = useConfig();
  const [quote, setQuote] = useState<Awaited<ReturnType<typeof prepare>>>();
  useEffect(() => {
    if (!quote) return;
    const timeout = setTimeout(() => {
      setQuote(undefined);
      onPrepared(record, undefined);
    }, Math.max(0, quote.checkedAt + deploymentQuoteLifetimeMs - Date.now()));
    return () => clearTimeout(timeout);
  }, [quote, record, onPrepared]);

  const [signing, setSigning] = useState<{ quote: NonNullable<typeof quote>; phase: "checking" | "awaiting-wallet" }>();
  const [returnedHash, setReturnedHash] = useState<Hash>();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const active = useRef(true);
  const reviewScope = useRef({ record });
  useLayoutEffect(() => {
    reviewScope.current = { record };
  }, [record]);
  useLayoutEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);
  const operations = record.activation?.operations ?? [];
  const latest = operations.at(-1);
  const unresolved = latest?.state === "submitted" || latest?.state === "submitting" ? latest : undefined;
  const activated = latest?.kind === "activate" && latest.state === "confirmed" ? latest : undefined;
  const executor = operations.find((op) => op.kind === "deployExecutor" && op.state === "confirmed")?.executor;

  async function run(action: () => Promise<void>) {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setMessage("");
    try {
      await action();
    } catch (error) {
      setMessage(error instanceof Error && !(error instanceof BaseError) ? error.message
        : "The network or wallet could not verify this operation. Check the saved transaction before trying again.");
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  async function sign(savedQuote: NonNullable<typeof quote>) {
    setSigning({ quote: savedQuote, phase: "checking" });
    if (Date.now() - savedQuote.checkedAt >= deploymentQuoteLifetimeMs) throw new Error("The quote expired. Check the next transaction again.");
    const scope = reviewScope.current;
    const reviewIsCurrent = () => active.current && reviewScope.current === scope &&
      Date.now() - savedQuote.checkedAt < deploymentQuoteLifetimeMs;
    let connectorUid: string | undefined;
    const refreshed = await prepareReviewedActivation(savedQuote, async () => {
      try {
        connectorUid = await ensureWalletNetwork(config, record.owner, savedQuote.step.chainId);
      } catch (error) {
        throw new Error(walletRequestDeclined(error) ? "Network switch declined. Try again."
          : `Couldn’t switch networks. Select ${testnets[savedQuote.step.chainId].name} in your wallet and try again.`);
      }
    }, reviewIsCurrent, () => prepare(record));
    const { step } = refreshed;
    const wallet = await reviewedWallet(config, record.owner, step.chainId, connectorUid);
    const reader = createWorkflowPublicClient(step.chainId);
    const nonce = await reader.getTransactionCount({ address: record.owner, blockTag: "pending" });
    if (!reviewIsCurrent()) throw new Error("The operation or quote changed. Check the next transaction again.");
    const op: ActivationOperation = { ...step, nonce, state: "submitting" };
    setReturnedHash(undefined);
    const claimed = await updateActivation(record, (history) => {
      if (history.some((item) => item.state === "submitting" || item.state === "submitted")) {
        throw new Error("Resolve the previous transaction before signing again.");
      }
      return [...history, op];
    });
    onRecord(claimed);
    const settle = async (result: ActivationOperation) => {
      onRecord(await updateActivation(claimed, (history) => [...history.slice(0, -1), result]));
    };
    await checkBeforeWalletSend(wallet.matches, () => active.current &&
      (reviewScope.current.record === record || reviewScope.current.record === claimed) &&
      Date.now() - savedQuote.checkedAt < deploymentQuoteLifetimeMs,
      () => settle({ ...op, state: "declined" }), "The wallet or quote changed before signing. Check the next transaction again.");
    setQuote(undefined);
    setSigning({ quote: savedQuote, phase: "awaiting-wallet" });
    let hash: Hash;
    try {
      hash = await wallet.send({ to: step.to, data: step.data, value: step.value, nonce });
    } catch (error) {
      if (!walletRequestDeclined(error)) throw error;
      await settle({ ...op, state: "declined" });
      return;
    }
    setReturnedHash(hash);
    await settle({ ...op, state: "submitted", hash });
  }

  async function reconcile(op: ActivationOperation, hash: Hash) {
    const result = await verifyActivationOperation(record, op, hash, createWorkflowPublicClient(op.chainId));
    onRecord(await updateActivation(record, (history) => [...history.slice(0, -1), result]));
    setReturnedHash(undefined);
  }

  const review = signing?.quote ?? quote;
  const creation = record.operation;
  if (activated?.hash && creation.state === "confirmed") {
    return <ActivationOutcome child={creation.child} registryIndex={creation.registryIndex}
      chainId={record.chainId} destination={record.destination} hash={activated.hash}
      subscriptionReceipt={activated.subscriptionReceipt} />;
  }

  return (
    <section aria-label="Funding and activation" className="space-y-4 border-t border-border pt-4">
      {unresolved && !signing && (
        <ReceiptRecovery key={`${record.attemptId}:${unresolved.chainId}:${unresolved.nonce}`}
          operation={stepLabel[unresolved.kind]} chainId={unresolved.chainId} savedHash={unresolved.hash ?? returnedHash}
          onVerify={(hash) => reconcile(unresolved, hash)} />
      )}
      {!unresolved && !review && (
        <>
          {latest?.state === "declined" && <p role="status">The wallet request closed before submission.</p>}
          {latest?.state === "reverted" && <div role="status" className="space-y-1">
            <p className="font-semibold text-warning">Transaction reverted</p>
            <p>Check the on-chain state for a fresh review.</p>
            {latest.hash && <DeploymentExplorerLink chainId={latest.chainId} value={latest.hash}>Transaction receipt</DeploymentExplorerLink>}
          </div>}
          {latest?.state === "cancelled" && <p role="status">The wallet cancellation was confirmed.</p>}
          <Button type="button" className="w-full" disabled={busy} onClick={() => void run(async () => {
            onPrepared(record, undefined);
            const scope = reviewScope.current;
            const nextQuote = await prepare(record);
            if (active.current && reviewScope.current === scope) {
              setQuote(nextQuote);
              onPrepared(record, nextQuote.step.kind);
            }
          })}>{busy ? "Checking testnets…" : "Check next transaction"}</Button>
        </>
      )}
      {review && (!unresolved || signing) && (
        <TransactionReview operation={review.step.kind === "allowance" && review.step.amount === "0"
          ? "Clear executor allowance" : stepLabel[review.step.kind]}
          phase={signing?.phase ?? "review"} facts={review.facts}
          description={chainId === review.step.chainId ? "Review the transaction details before confirming."
            : `Your wallet is on ${deploymentNetworkName(chainId)}. It may ask you to switch to ${deploymentNetworkName(review.step.chainId)}.`}
          hint={signing ? "Wait for your wallet to finish, then check the receipt."
            : `${operationHint[review.step.kind]} The quote is valid for up to 60 seconds.`}
          onConfirm={() => void run(async () => {
            try {
              await sign(review);
            } finally {
              setSigning(undefined);
              setQuote(undefined);
              onPrepared(record, undefined);
            }
          })} />
      )}
      {message && <p role={busy ? "status" : "alert"}>{message}</p>}
      {creation.state === "confirmed" && !unresolved && !signing &&
        <PendingRecovery creation={record} executor={executor} />}
    </section>
  );
}
