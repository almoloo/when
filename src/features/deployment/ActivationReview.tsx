"use client";

import { useRef, useState } from "react";
import { BaseError, formatEther, type Hash } from "viem";
import { useConfig } from "wagmi";

import { testnets } from "../../config/chains";
import { createWorkflowPublicClient } from "../../lib/blockchain/client";
import { checkBeforeWalletSend, reviewedWallet, walletRequestDeclined } from "../../lib/wallet/reviewed-transaction";
import { updateActivation } from "../../lib/storage/deployments";
import { nextActivationStep, verifyActivationOperation, type ActivationOperation, type ActivationStep } from "./activation";
import { PendingRecovery } from "./PendingRecovery";
import type { PendingCreation } from "./pending-child";
import { deploymentQuoteLifetimeMs } from "./plan";

const buttonStyle = "rounded-lg border border-foreground/20 px-3 py-1.5 font-medium";
const stepLabel = {
  lasnaFunding: "Fund Lasna reactions",
  deployExecutor: "Deploy dedicated executor",
  executorFunding: "Fund destination callback fees",
  prefund: "Prefund destination tokens",
  allowance: "Set the exact executor allowance",
  activate: "Activate workflow",
} satisfies Record<ActivationStep["kind"], string>;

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
  return { step, fee, checkedAt: Date.now() };
}

function sameStep(left: ActivationStep, right: ActivationStep) {
  return left.kind === right.kind && left.chainId === right.chainId && left.to === right.to &&
    left.data === right.data && left.value === right.value;
}

export function Activation({ record, chainId, onRecord }: {
  record: PendingCreation;
  chainId?: number;
  onRecord: (record: PendingCreation) => void;
}) {
  const config = useConfig();
  const [quote, setQuote] = useState<Awaited<ReturnType<typeof prepare>>>();
  const [input, setInput] = useState<string>();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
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
    setQuote(undefined);
    if (Date.now() - savedQuote.checkedAt >= deploymentQuoteLifetimeMs) throw new Error("The quote expired. Check the next transaction again.");
    const refreshed = await prepare(record);
    const { step } = refreshed;
    if (!sameStep(step, savedQuote.step) || refreshed.fee > savedQuote.fee) {
      throw new Error("The operation or estimated fee changed. Review a new quote.");
    }
    const wallet = await reviewedWallet(config, record.owner, step.chainId);
    const reader = createWorkflowPublicClient(step.chainId);
    const nonce = await reader.getTransactionCount({ address: record.owner, blockTag: "pending" });
    const op: ActivationOperation = { ...step, nonce, state: "submitting" };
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
    await checkBeforeWalletSend(wallet.matches, () => Date.now() - savedQuote.checkedAt < deploymentQuoteLifetimeMs,
      () => settle({ ...op, state: "declined" }), "The wallet or quote changed before signing. Check the next transaction again.");
    let hash: Hash;
    try {
      hash = await wallet.send({ to: step.to, data: step.data, value: step.value, nonce });
    } catch (error) {
      if (!walletRequestDeclined(error)) throw error;
      await settle({ ...op, state: "declined" });
      return;
    }
    setInput(hash);
    await settle({ ...op, state: "submitted", hash });
  }

  async function reconcile(op: ActivationOperation) {
    const hash = (input ?? op.hash ?? "").trim();
    if (!/^0x[\da-f]{64}$/i.test(hash)) throw new Error("Enter the transaction hash from the reviewed network.");
    const result = await verifyActivationOperation(record, op, hash.toLowerCase() as Hash, createWorkflowPublicClient(op.chainId));
    onRecord(await updateActivation(record, (history) => [...history.slice(0, -1), result]));
    setInput(undefined);
  }

  return (
    <section aria-label="Funding and activation" className="space-y-3 border-t border-foreground/15 pt-3">
      <h3 className="font-semibold">Funding and activation</h3>
      {executor && <p className="break-all">Verified executor · {executor}</p>}
      {activated && (
        <div role="status">
          <p>Activation verified in the Lasna receipt.</p>
          <p>{activated.subscriptionReceipt ? "The system recorded the subscription. Current filter status is unavailable."
            : "The expected subscription log could not be independently verified."}</p>
          <a className="underline" href={`${testnets[5318007].explorer}/tx/${activated.hash}`}>Activation receipt</a>
        </div>
      )}
      {unresolved && (
        <>
          <p role="status">{stepLabel[unresolved.kind]} on {testnets[unresolved.chainId].name}.
            {" "}{unresolved.state === "submitting" ? "Submission status is unknown." : "Check the submitted transaction receipt."}</p>
          <label className="block space-y-1">
            <span>Transaction or replacement hash</span>
            <input className="block w-full rounded border border-foreground/20 px-2 py-1 font-mono"
              value={input ?? unresolved.hash ?? ""} onChange={(event) => setInput(event.target.value)} />
          </label>
          <button type="button" className={buttonStyle} disabled={busy}
            onClick={() => void run(() => reconcile(unresolved))}>Check transaction receipt</button>
        </>
      )}
      {!activated && !unresolved && (
        <>
          {latest?.state === "declined" && <p role="status">The wallet request closed before submission.</p>}
          {latest?.state === "reverted" && <p role="status">The transaction reverted. Check the on-chain state before retrying.</p>}
          {latest?.state === "cancelled" && <p role="status">The wallet cancellation was confirmed.</p>}
          <button type="button" className={buttonStyle} disabled={busy} onClick={() => void run(async () => {
            setQuote(undefined);
            setQuote(await prepare(record));
          })}>{busy ? "Checking testnets…" : "Check next transaction"}</button>
          {quote && (
            <div className="space-y-1 break-all">
              <p>{stepLabel[quote.step.kind]} on {testnets[quote.step.chainId].name}</p>
              {quote.step.to && <p>Transaction target · {quote.step.to}</p>}
              {quote.step.target && <p>{quote.step.kind === "allowance" ? "Allowance spender" : "Operation address"} · {quote.step.target}</p>}
              {quote.step.amount !== undefined && <p>Exact token amount · {quote.step.amount} base units of {quote.step.token}</p>}
              <p>Native value · {formatEther(BigInt(quote.step.value))} {testnets[quote.step.chainId].symbol}</p>
              <p>Estimated gas cost · {formatEther(quote.fee)} {testnets[quote.step.chainId].symbol}</p>
              {chainId !== quote.step.chainId && <p>Switch your wallet to {testnets[quote.step.chainId].name} before signing.</p>}
              <button type="button" className={buttonStyle} disabled={busy || chainId !== quote.step.chainId}
                onClick={() => void run(() => sign(quote))}>{stepLabel[quote.step.kind]}</button>
            </div>
          )}
        </>
      )}
      {message && <p role="alert">{message}</p>}
      {record.operation.state === "confirmed" && !activated && !unresolved &&
        <PendingRecovery creation={record} executor={executor} />}
    </section>
  );
}
