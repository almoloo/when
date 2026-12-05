"use client";

import { useAppKit, useAppKitState } from "@reown/appkit/react";
import { Wallet } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { BaseError, formatEther, isAddressEqual, zeroAddress, type Address, type Hex } from "viem";
import { useConfig, useConnection } from "wagmi";

import { Button } from "../../components/ui/button";
import { testnets } from "../../config/chains";
import { createWorkflowPublicClient } from "../../lib/blockchain/client";
import { claimOwnerOperation, getOwnerOperation, settleOwnerOperation } from "../../lib/storage/deployments";
import { checkBeforeWalletSend, ensureWalletNetwork, reviewedWallet, walletRequestDeclined } from "../../lib/wallet/reviewed-transaction";
import { WalletProviders } from "../../lib/wallet/wallet-session";
import {
  ownerActionNames, ownerActionOptions, ownerQuoteLifetimeMs, planOwnerAction, prepareReviewedOwnerAction, verifyOwnerReceipt,
  type OwnerActionInput, type OwnerActionKind, type OwnerOperation,
} from "./owner-actions";
import type { OwnerControlFlow, OwnerControlProps as Props } from "./OwnerControls";
import { OwnerActionGroups, OwnerAvailability, OwnerConsequence, OwnerManagement, OwnerOperationSummary,
  OwnerReviewDialog, OwnerTransactionFacts, type OwnerQuote } from "./OwnerManagement";

const button = "rounded-lg border border-foreground/20 px-3 py-1.5 text-sm font-medium disabled:opacity-50";
const needsAmount = new Set<OwnerActionKind>(["fundLasna", "withdrawLasna", "fundExecutor", "withdrawExecutor", "withdrawToken"]);

async function estimate(flow: OwnerControlFlow, index: bigint | undefined, pendingExecutor: Address | undefined, input: OwnerActionInput) {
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

function WalletOwnerControls({ flow, index, pendingExecutor, onConfirmed, readOnly, presentation, permissions }: Props) {
  const config = useConfig();
  const { chainId } = useConnection();
  const details = presentation === "details";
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
  const review = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const panelFocus = useRef<HTMLDivElement>(null);
  const active = useRef(true);
  const latest = useRef({ flow, readOnly, kind, amount, token, quote, index, pendingExecutor });
  useLayoutEffect(() => {
    latest.current = { flow, readOnly, kind, amount, token, quote, index, pendingExecutor };
  }, [flow, readOnly, kind, amount, token, quote, index, pendingExecutor]);
  useLayoutEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);
  const [viewSaved, setViewSaved] = useState(false);
  const [phase, setPhase] = useState<"form" | "quote" | "switch" | "wallet" | "receipt">("form");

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
  const selectedKind = details || options.includes(kind) ? kind : options[0];
  const tokens = Array.from(new Set(flow.workflow?.policies
    .filter((policy) => selectedKind !== "revokeAllowance" || policy.funding === "allowance").map((policy) => policy.token)));
  const needsToken = selectedKind === "withdrawToken" || selectedKind === "revokeAllowance";

  async function run(action: () => Promise<void>, stage: typeof phase = "form") {
    if (busyRef.current) return;
    setBusy(true);
    setPhase(stage);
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
    if (readOnly || !flow.workflow) throw new Error("Refresh verified workflow data before signing.");
    if (Date.now() - reviewed.checkedAt >= ownerQuoteLifetimeMs) throw new Error("The quote expired. Review the operation again.");
    const reviewIsCurrent = () => active.current && (!details || review.current?.open === true) &&
      latest.current.flow === flow && latest.current.readOnly === readOnly &&
      latest.current.kind === kind && latest.current.amount === amount && latest.current.token === token &&
      latest.current.quote === reviewed && latest.current.index === index &&
      latest.current.pendingExecutor === pendingExecutor && Date.now() - reviewed.checkedAt < ownerQuoteLifetimeMs;
    setPhase("switch");
    let connectorUid: string | undefined;
    const fresh = await prepareReviewedOwnerAction(reviewed, async () => {
      try {
        connectorUid = await ensureWalletNetwork(config, flow.owner, reviewed.call.chainId);
      } catch (error) {
        throw new Error(walletRequestDeclined(error) ? "Network switch declined. Try again."
          : `Couldn’t switch networks. Select ${testnets[reviewed.call.chainId].name} in your wallet and try again.`);
      }
    }, reviewIsCurrent, () => estimate(flow, index, pendingExecutor, { kind: selectedKind, amount, token }));
    const call = fresh.call;
    const wallet = await reviewedWallet(config, flow.owner, call.chainId, connectorUid);
    const client = createWorkflowPublicClient(call.chainId);
    const nonce = await client.getTransactionCount({ address: flow.owner, blockTag: "pending" });
    if (!reviewIsCurrent()) throw new Error("The operation or quote changed. Review it again.");
    const pending: OwnerOperation = {
      ...call, owner: flow.owner, child: flow.address, version: 1, key, attemptId: crypto.randomUUID(), nonce, state: "submitting",
    };
    await claimOwnerOperation(pending);
    setOperation(pending);
    if (details) setViewSaved(true);

    await checkBeforeWalletSend(wallet.matches, reviewIsCurrent,
      async () => { setOperation(await settleOwnerOperation(pending, { ...pending, state: "declined" })); }, "The wallet or quote changed. Review the operation again.");
    if (!details) setQuote(undefined);
    let hash: Hex;
    if (details) setPhase("wallet");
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

  async function prepareQuote(action: OwnerActionInput) {
    await run(async () => {
      setQuote(undefined);
      setQuote(await estimate(flow, index, pendingExecutor, action));
    }, "quote");
  }

  function showDialog(button: HTMLButtonElement) {
    opener.current = button;
    review.current?.showModal();
    review.current?.scrollTo(0, 0);
    review.current?.querySelector<HTMLButtonElement>("[data-review-close]")?.focus();
  }

  function openAction(action: OwnerActionKind, button: HTMLButtonElement) {
    if (busyRef.current || unresolved || readOnly || !flow.workflow || operation === undefined) return;
    setKind(action);
    setAmount("");
    setToken(undefined);
    setQuote(undefined);
    setMessage("");
    setViewSaved(false);
    showDialog(button);
    if (!needsAmount.has(action) && action !== "withdrawToken" && action !== "revokeAllowance") {
      void prepareQuote({ kind: action, amount: "" });
    }
  }

  function openSaved(button: HTMLButtonElement) {
    if (busyRef.current || !operation) return;
    setMessage("");
    setQuote(undefined);
    setViewSaved(true);
    showDialog(button);
  }

  function restoreFocus() {
    if (opener.current?.isConnected && opener.current.getAttribute("aria-disabled") !== "true") opener.current.focus();
    else panelFocus.current?.focus();
  }

  if (details) {
    const saved = viewSaved ? operation : undefined;
    const call = saved ?? quote?.call;
    const dialogKind = saved?.kind ?? selectedKind;
    const amountRequired = needsAmount.has(selectedKind);
    const isSavedPending = saved?.state === "submitting" || saved?.state === "submitted";
    const reviewDisabled = readOnly || !flow.workflow;
    const submit = (reviewed: OwnerQuote) => run(() => sign(reviewed), "switch");

    return <OwnerManagement>
      <div ref={panelFocus} tabIndex={-1} aria-label="Owner transaction status" className="space-y-3 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
        {operation && <>
          <OwnerOperationSummary operation={operation} flow={flow} readOnly={readOnly} />
          <Button type="button" variant="outline" aria-disabled={busy} className="w-full whitespace-normal aria-disabled:opacity-50"
            onClick={(event) => openSaved(event.currentTarget)}>
            {unresolved ? "Recover owner transaction" : "View last owner transaction"}
          </Button>
        </>}
        {operation === undefined && <p role={message ? "alert" : "status"} className="text-sm text-muted-foreground">{message || "Checking for saved owner transactions…"}</p>}
        {reviewDisabled && <OwnerAvailability>{flow.workflow ? "Refresh verified workflow data before starting another transaction."
          : "Management unavailable until the required reads can be verified."}</OwnerAvailability>}
      </div>
      {!reviewDisabled && operation !== undefined && !unresolved &&
        <OwnerActionGroups options={options} flow={flow} permissions={permissions} disabled={busy} onSelect={openAction} />}
      <OwnerReviewDialog dialog={review} kind={dialogKind} busy={busy} onClose={restoreFocus}>
        {call && <OwnerTransactionFacts call={call} quote={quote} workflow={flow.address} />}
        <OwnerConsequence kind={dialogKind} />
        {saved && <OwnerOperationSummary operation={saved} flow={flow} readOnly={readOnly} />}
        {busy && <p role="status" className="text-sm text-muted-foreground">{phase === "wallet" ? "Awaiting wallet confirmation…"
          : phase === "switch" ? "Switching networks…" : phase === "receipt" ? "Checking transaction evidence…" : "Checking transaction and estimated fee…"}</p>}
        {message && <p role="alert" className="rounded-lg border border-destructive/25 bg-destructive/5 p-3 text-sm text-destructive">{message}</p>}
        {isSavedPending && saved && <div className="space-y-2.5">
          <label className="block space-y-1 text-sm font-medium">
            <span>Transaction or replacement hash</span>
            <input disabled={busy} className="min-h-11 w-full rounded-md border border-input bg-background px-3 font-mono text-xs focus-visible:outline-2 focus-visible:outline-ring"
              value={input ?? saved.hash ?? ""} onChange={(event) => setInput(event.target.value)} />
          </label>
          <Button type="button" variant="outline" className="w-full" disabled={busy}
            onClick={() => void run(() => reconcile(saved), "receipt")}>Check transaction</Button>
        </div>}
        {!saved && <>
          {reviewDisabled ? <p className="text-sm text-warning">Refresh verified workflow data before signing.</p>
            : !quote ? <form className="space-y-3" onSubmit={(event) => {
              event.preventDefault();
              void prepareQuote({ kind: selectedKind, amount, token });
            }}>
              {needsToken && <label className="block space-y-1 text-sm font-medium">
                <span>Token</span>
                <select required disabled={busy} value={token ?? ""}
                  className="min-h-11 w-full rounded-md border border-input bg-background px-2 font-mono text-xs focus-visible:outline-2 focus-visible:outline-ring"
                  onChange={(event) => setToken(event.target.value ? event.target.value as Address : undefined)}>
                  <option value="">Choose token</option>
                  {tokens.map((address) => <option key={address} value={address}>{address}</option>)}
                </select>
              </label>}
              {amountRequired && <label className="block space-y-1 text-sm font-medium">
                <span>Amount in whole-asset units</span>
                <input required disabled={busy} inputMode="decimal" value={amount}
                  className="min-h-11 w-full rounded-md border border-input bg-background px-3 focus-visible:outline-2 focus-visible:outline-ring"
                  onChange={(event) => setAmount(event.target.value)} />
              </label>}
              <Button type="submit" className="w-full" disabled={busy}>Review transaction</Button>
            </form>
            : <><p className="text-sm text-warning">{chainId !== quote.call.chainId ? `Your wallet will request a switch to ${testnets[quote.call.chainId].name}.` : `Network · ${testnets[quote.call.chainId].name}`}</p>
            <Button type="button" className="w-full" disabled={busy} onClick={() => void submit(quote)}>
              <Wallet size={16} aria-hidden="true" /> Review in wallet
            </Button></>}
        </>}
        <Button type="button" variant="outline" className="w-full" disabled={busy} onClick={() => review.current?.close()}>{saved ? "Close" : "Cancel"}</Button>
      </OwnerReviewDialog>
    </OwnerManagement>;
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
      ) : readOnly ? <p>Refresh verified workflow data before starting another transaction.</p> : operation !== undefined && (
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
            {chainId !== quote.call.chainId && <p>Your wallet will request a switch to {testnets[quote.call.chainId].name}.</p>}
            <button type="button" className={button} disabled={busy}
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
  const { open } = useAppKit();
  const { open: pickerOpen } = useAppKitState();
  const [message, setMessage] = useState("");
  const [opening, setOpening] = useState(false);
  const connected = status === "connected" && !!address;
  if (connected && isAddressEqual(address, props.flow.owner)) return <WalletOwnerControls key={`${props.flow.address}:${address}`} {...props} />;
  if (props.presentation !== "details") return null;
  if (!props.flow.workflow) return <OwnerManagement>
    <OwnerAvailability>Management unavailable until the required reads can be verified.</OwnerAvailability>
  </OwnerManagement>;
  const busy = opening || pickerOpen || status === "connecting" || status === "reconnecting";
  return <OwnerManagement publicViewer>
    <OwnerAvailability>{connected ? "Management requires the verified owner’s wallet. Public details remain available."
      : "Connect the workflow owner’s wallet to manage this automation. You can inspect public workflow details without signing."}</OwnerAvailability>
    {!connected && <Button type="button" disabled={busy} onClick={() => {
      setMessage("");
      setOpening(true);
      void open({ view: "Connect" }).catch(() => setMessage("Couldn’t open wallet connection. Try again.")).finally(() => setOpening(false));
    }}><Wallet size={16} aria-hidden="true" /> {busy ? "Connecting…" : "Connect wallet"}</Button>}
    {message && <p role="alert" className="text-sm text-destructive">{message}</p>}
  </OwnerManagement>;
}

export default function ConnectedControls(props: Props & { projectId: string }) {
  return <WalletProviders projectId={props.projectId}><ForOwner {...props} /></WalletProviders>;
}
