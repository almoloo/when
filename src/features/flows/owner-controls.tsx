"use client";

import { useEffect, useRef, useState } from "react";
import { BaseError, formatEther, isAddressEqual, zeroAddress, type Address, type Hex } from "viem";
import { useConfig, useConnection } from "wagmi";

import { testnets } from "../../config/chains";
import { createWorkflowPublicClient } from "../../lib/blockchain/client";
import { claimOwnerOperation, getOwnerOperation, settleOwnerOperation } from "../../lib/storage/deployments";
import { checkBeforeWalletSend, reviewedWallet, walletRequestDeclined } from "../../lib/wallet/reviewed-transaction";
import { WalletProviders } from "../../lib/wallet/wallet-session";
import {
  ownerActionNames, ownerActionOptions, planOwnerAction, verifyOwnerReceipt,
  type FoundFlow, type OwnerActionInput, type OwnerActionKind, type OwnerOperation,
} from "./owner-actions";

const button = "rounded-lg border border-foreground/20 px-3 py-1.5 text-sm font-medium disabled:opacity-50";
const needsAmount = new Set<OwnerActionKind>(["fundLasna", "withdrawLasna", "fundExecutor", "withdrawExecutor", "withdrawToken"]);
const quoteLifetime = 60_000;

type Props = { flow: FoundFlow; index?: bigint; pendingExecutor?: Address; onConfirmed: () => void };

async function estimate(flow: FoundFlow, index: bigint | undefined, pendingExecutor: Address | undefined, input: OwnerActionInput) {
  const call = await planOwnerAction(createWorkflowPublicClient, { address: flow.address, index, pendingExecutor }, flow.owner, input);
  const client = createWorkflowPublicClient(call.chainId);
  const value = BigInt(call.value);
  const balance = await client.getBalance({ address: flow.owner });
  if (balance <= value) throw new Error("The owner wallet has insufficient native funds for the operation and gas.");
  const [gas, gasPrice] = await Promise.all([
    client.estimateGas({ account: flow.owner, to: call.target, data: call.data, value }),
    client.getGasPrice(),
  ]);
  const fee = gas * gasPrice;
  if (balance < value + fee) throw new Error("The owner wallet has insufficient native funds for the operation and gas.");
  return { call, fee, checkedAt: Date.now() };
}

function WalletOwnerControls({ flow, index, pendingExecutor, onConfirmed }: Props) {
  const config = useConfig();
  const { chainId } = useConnection();
  const key = `${flow.address.toLowerCase()}:${flow.owner.toLowerCase()}`;
  const [operation, setOperation] = useState<OwnerOperation | null>();
  const [kind, setKind] = useState<OwnerActionKind>("fundLasna");
  const [amount, setAmount] = useState("");
  const [token, setToken] = useState<Address>();
  const [input, setInput] = useState<string>();
  const [quote, setQuote] = useState<Awaited<ReturnType<typeof estimate>>>();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);

  useEffect(() => {
    let active = true;
    void getOwnerOperation(key).then((saved) => {
      if (active) setOperation(saved ?? null);
    }).catch(() => {
      if (active) setMessage("Couldn’t open saved owner transactions. Check browser storage and reload.");
    });
    return () => { active = false; };
  }, [key]);

  const unresolved = operation?.state === "submitting" || operation?.state === "submitted";
  const hasExecutor = !!pendingExecutor || !isAddressEqual(flow.view.executor, zeroAddress);
  const options = ownerActionOptions(flow, hasExecutor);
  const selectedKind = options.includes(kind) ? kind : options[0];
  const tokens = Array.from(new Set(flow.workflow?.policies
    .filter((policy) => selectedKind !== "revokeAllowance" || policy.funding === "allowance").map((policy) => policy.token)));
  const needsToken = selectedKind === "withdrawToken" || selectedKind === "revokeAllowance";

  async function run(action: () => Promise<void>) {
    if (busyRef.current) return;
    setBusy(true);
    busyRef.current = true;
    setMessage("");
    try {
      await action();
    } catch (error) {
      setMessage(error instanceof Error && !(error instanceof BaseError) ? error.message
        : "The wallet or network could not verify this operation. Check the transaction before trying again.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  async function sign(reviewed: NonNullable<typeof quote>) {
    setQuote(undefined);
    if (Date.now() - reviewed.checkedAt >= quoteLifetime) throw new Error("The quote expired. Review the operation again.");
    const fresh = await estimate(flow, index, pendingExecutor, { kind: selectedKind, amount, token });
    const call = fresh.call;
    if (JSON.stringify(call) !== JSON.stringify(reviewed.call) || fresh.fee > reviewed.fee) {
      throw new Error("The operation or fee changed. Review it again.");
    }
    const wallet = await reviewedWallet(config, flow.owner, call.chainId);
    const client = createWorkflowPublicClient(call.chainId);
    const nonce = await client.getTransactionCount({ address: flow.owner, blockTag: "pending" });
    const pending: OwnerOperation = {
      ...call, owner: flow.owner, child: flow.address, version: 1, key, attemptId: crypto.randomUUID(), nonce, state: "submitting",
    };
    await claimOwnerOperation(pending);
    setOperation(pending);

    await checkBeforeWalletSend(wallet.matches, () => Date.now() - reviewed.checkedAt < quoteLifetime,
      async () => { setOperation(await settleOwnerOperation(pending, { ...pending, state: "declined" })); }, "The wallet or quote changed. Review the operation again.");
    let hash: Hex;
    try {
      hash = await wallet.send({ to: call.target, data: call.data, value: call.value, nonce });
    } catch (error) {
      if (!walletRequestDeclined(error)) throw error;
      setOperation(await settleOwnerOperation(pending, { ...pending, state: "declined" }));
      return;
    }
    setInput(hash);
    setOperation(await settleOwnerOperation(pending, { ...pending, state: "submitted", hash }));
  }

  async function reconcile(saved: OwnerOperation) {
    const hash = (input ?? saved.hash ?? "").trim();
    if (!/^0x[\da-f]{64}$/i.test(hash)) throw new Error("Enter the transaction hash from the reviewed network.");
    const client = createWorkflowPublicClient(saved.chainId);
    const result = await verifyOwnerReceipt(client, saved, hash.toLowerCase() as Hex);
    setOperation(await settleOwnerOperation(saved, result));
    setInput(undefined);
    if (result.state === "confirmed") onConfirmed();
  }

  return (
    <section aria-label="Owner controls" className="space-y-3 rounded-xl border border-foreground/15 p-4 text-sm">
      <h2 className="text-xl font-semibold">Owner controls</h2>
      <p>Pause stops future triggers. Queued callbacks may still arrive. Disabling the executor blocks destination execution, and revoking an allowance blocks spending from the owner’s wallet through that allowance.</p>
      <p>Withdrawals recover contract balances. Service reserves stay with the network for fees.</p>
      {operation && !unresolved && <p role="status">Last transaction · {ownerActionNames[operation.kind]} · {operation.state}
        {operation.hash && <> · <a className="underline" href={`${testnets[operation.chainId].explorer}/tx/${operation.hash}`}>Receipt</a></>}</p>}
      {unresolved && operation ? (
        <div className="space-y-2">
          <p role="status">{ownerActionNames[operation.kind]} on {testnets[operation.chainId].name}. Check the receipt to continue.</p>
          <label className="block">Transaction or replacement hash
            <input className="mt-1 block w-full rounded border border-foreground/20 px-2 py-1 font-mono"
              value={input ?? operation.hash ?? ""} onChange={(event) => setInput(event.target.value)} />
          </label>
          <button type="button" className={button} disabled={busy} onClick={() => void run(() => reconcile(operation))}>Check owner transaction</button>
        </div>
      ) : operation !== undefined && (
        <div className="space-y-3">
          <label className="block">Action
            <select className="mt-1 block max-w-full rounded border border-foreground/20 px-2 py-1" value={selectedKind}
              disabled={busy} onChange={(event) => { setKind(event.target.value as OwnerActionKind); setToken(undefined); setQuote(undefined); }}>
              {options.map((option) => <option key={option} value={option}>{ownerActionNames[option]}</option>)}
            </select>
          </label>
          {needsToken && <label className="block">Token
            <select value={token ?? ""} disabled={busy} className="mt-1 block max-w-full rounded border border-foreground/20 px-2 py-1"
              onChange={(event) => { setToken(event.target.value as Address); setQuote(undefined); }}>
              <option value="">Choose token</option>
              {tokens.map((address) => <option key={address} value={address}>{address}</option>)}
            </select>
          </label>}
          {needsAmount.has(selectedKind) && <label className="block">Amount in whole-asset units
            <input className="mt-1 block rounded border border-foreground/20 px-2 py-1" value={amount} inputMode="decimal"
              disabled={busy} onChange={(event) => { setAmount(event.target.value); setQuote(undefined); }} />
          </label>}
          <button type="button" className={button} disabled={busy} onClick={() => void run(async () => {
            setQuote(undefined);
            setQuote(await estimate(flow, index, pendingExecutor, { kind: selectedKind, amount, token }));
          })}>Review owner transaction</button>
          {quote && <div className="space-y-1 break-all">
            <p>{ownerActionNames[quote.call.kind]} on {testnets[quote.call.chainId].name}</p>
            <p>Transaction target · {quote.call.target}</p>
            {quote.call.recipient && <p>{quote.call.kind === "revokeAllowance" ? "Allowance spender" : "Recipient"} · {quote.call.recipient}</p>}
            {quote.call.amount !== undefined && <p>Exact amount · {quote.call.asset
              ? `${quote.call.amount} base units of ${quote.call.asset}`
              : `${formatEther(BigInt(quote.call.amount))} ${testnets[quote.call.chainId].symbol}`}</p>}
            <p>Native value · {formatEther(BigInt(quote.call.value))} {testnets[quote.call.chainId].symbol}</p>
            <p>Estimated gas cost · {formatEther(quote.fee)} {testnets[quote.call.chainId].symbol}</p>
            {chainId !== quote.call.chainId && <p>Switch to {testnets[quote.call.chainId].name} before signing.</p>}
            <button type="button" className={button} disabled={busy || chainId !== quote.call.chainId}
              onClick={() => void run(() => sign(quote))}>Sign {ownerActionNames[quote.call.kind].toLowerCase()}</button>
          </div>}
        </div>
      )}
      {message && <p role="alert">{message}</p>}
    </section>
  );
}

function ForOwner(props: Props) {
  const { address, status } = useConnection();
  if (status !== "connected" || !address || !isAddressEqual(address, props.flow.owner)) return null;
  return <WalletOwnerControls key={`${props.flow.address}:${address}`} {...props} />;
}

export default function ConnectedControls(props: Props & { projectId: string }) {
  return <WalletProviders projectId={props.projectId}><ForOwner {...props} /></WalletProviders>;
}
