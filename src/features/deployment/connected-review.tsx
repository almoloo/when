"use client";

import { useAppKit, useAppKitState } from "@reown/appkit/react";
import { useEffect, useRef, useState } from "react";
import { BaseError, formatEther, formatUnits, type Address } from "viem";
import { useConnection } from "wagmi";

import { Button } from "../../components/ui/button";
import { createWorkflowPublicClient } from "../../lib/blockchain/client";
import { WalletProviders } from "../../lib/wallet/wallet-session";
import type { Workflow } from "../../lib/workflow/schema";
import { DeploymentPanel, DeploymentProgress, deploymentNetworkName } from "./DeploymentPanel";
import { PendingChild } from "./PendingChild";
import { deploymentQuoteLifetimeMs, InsufficientNativeBalanceError, reviewDeployment } from "./plan";

type Quote = Awaited<ReturnType<typeof reviewDeployment>>;
type ReviewState =
  | { status: "idle" | "loading" | "stale" }
  | { status: "error"; message: string }
  | { status: "insufficient"; error: InsufficientNativeBalanceError }
  | { status: "ready"; quote: Quote };

function errorMessage(error: unknown) {
  if (!(error instanceof Error) || error instanceof BaseError) {
    return "Couldn’t complete preflight. Check the testnet RPC configuration and try again.";
  }
  return error.message;
}

function FundingShortfall({ error }: { error: InsufficientNativeBalanceError }) {
  const amounts = [
    ["Native funding", error.funding, null],
    ["Estimated gas cost", error.estimatedGasFee, "Unavailable until funding is covered"],
    [error.estimatedGasFee === null ? "Minimum required balance" : "Required balance", error.requiredBalance, null],
    ["Wallet balance", error.balance, null],
    ["Shortfall", error.shortfall, "Unavailable until gas is estimated"],
  ] as const;
  return (
    <div role="alert" className="space-y-2 rounded-lg border border-warning/30 bg-warning-tint p-3">
      <p className="font-semibold">Insufficient {error.label} balance</p>
      <p className="text-warning">Add native funds on this network, then check readiness again.</p>
      <dl className="space-y-1">
        {amounts.map(([label, amount, unavailableMessage]) => (
          <div key={label} className="flex flex-wrap justify-between gap-x-3">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="font-mono">{amount === null ? unavailableMessage : `${formatEther(amount)} ${error.asset}`}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function FundingSummary({ quote, workflow }: { quote: Quote; workflow: Workflow }) {
  const budgets = [
    { name: "Reactive Lasna", symbol: "lREACT", label: "Reaction funding", value: quote.lasnaFunding, ...quote.lasnaQuote },
    ...(quote.destination !== null && quote.destinationQuote ? [{
      name: deploymentNetworkName(quote.destination), symbol: "ETH", label: "Callback funding", value: quote.executorFunding, ...quote.destinationQuote,
    }] : []),
  ];
  return (
    <div className="space-y-3">
      {budgets.map(({ name, symbol, label, value, estimatedGasFee, balance }) => (
        <dl key={name} className="space-y-1 rounded-lg border border-border bg-card p-3">
          <div className="font-semibold"><dt className="sr-only">Network</dt><dd>{name}</dd></div>
          {[
            [label, value],
            ["Estimated gas cost", estimatedGasFee],
            ["Required balance", value + estimatedGasFee],
            ["Wallet balance", balance],
          ].map(([label, amount]) => (
            <div key={label} className="flex flex-wrap justify-between gap-x-3">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="font-mono" title={`${amount} base units`}>{formatEther(BigInt(amount))} {symbol}</dd>
            </div>
          ))}
        </dl>
      ))}
      {workflow.policies.length > 0 && (
        <div className="space-y-2">
          <h4 className="font-semibold">Token funding and permissions</h4>
          <ul className="space-y-2">
            {workflow.policies.map((policy, index) => (
              <li key={index} className="space-y-1 rounded-lg border border-border bg-card p-3">
                <p className="font-semibold">Policy {index + 1} · {policy.kind === "deposit" ? "Deposit to Vault" : "Transfer Token"}</p>
                <p>{deploymentNetworkName(quote.destination ?? undefined)} · Token <span className="font-mono">{policy.token}</span></p>
                <p>{policy.kind === "deposit" ? "Vault" : "Recipient"} <span className="font-mono">{policy.target}</span></p>
                <p>Max per run · {formatUnits(BigInt(policy.maxPerRun), policy.decimals)} tokens</p>
                <p title={`${policy.maxTotal} base units`}>{policy.funding === "allowance" ? "Exact allowance" : "Prefund"} · {formatUnits(BigInt(policy.maxTotal), policy.decimals)} tokens</p>
              </li>
            ))}
          </ul>
          {workflow.policies.length > 1 && (
            <dl className="space-y-2 rounded-lg border border-border bg-card p-3">
              {quote.assets.map(({ token, decimals, prefund, allowance }) => (
                <div key={token}>
                  <dt className="font-mono">{token}</dt>
                  {prefund > 0n && <dd title={`${prefund} base units`}>Total prefund · {formatUnits(prefund, decimals)} tokens</dd>}
                  {allowance > 0n && <dd title={`${allowance} base units`}>Total allowance · {formatUnits(allowance, decimals)} tokens</dd>}
                </div>
              ))}
            </dl>
          )}
          {quote.origin !== quote.destination &&
            <p className="text-muted-foreground">The executor uses tokens already on {deploymentNetworkName(quote.destination ?? undefined)}.</p>}
        </div>
      )}
      <p className="text-muted-foreground">Gas is additional. Later transactions use fresh estimates.</p>
    </div>
  );
}

function Review({ draftId, workflow, owner, chainId }: { draftId: string; workflow: Workflow | null; owner: Address; chainId?: number }) {
  const [state, setState] = useState<ReviewState>({ status: "idle" });
  const [continued, setContinued] = useState(false);
  const [reviewScope, setReviewScope] = useState({ workflow });
  const request = useRef(0);
  const readinessHeading = useRef<HTMLHeadingElement>(null);
  const focusReadinessResult = useRef(false);

  if (reviewScope.workflow !== workflow) {
    setReviewScope({ workflow });
    setState({ status: state.status === "idle" ? "idle" : "stale" });
    setContinued(false);
  }

  useEffect(() => {
    if (state.status !== "ready") return;
    const timeout = setTimeout(() => {
      setState((current) => current === state ? { status: "stale" } : current);
      setContinued(false);
    }, Math.max(0, state.quote.checkedAt + deploymentQuoteLifetimeMs - Date.now()));
    return () => clearTimeout(timeout);
  }, [state]);

  useEffect(() => {
    return () => { request.current += 1; };
  }, [workflow]);

  useEffect(() => {
    if (!focusReadinessResult.current || state.status === "loading") return;
    focusReadinessResult.current = false;
    readinessHeading.current?.focus();
  }, [state]);

  function invalidateQuote() {
    request.current += 1;
    setContinued(false);
    setState({ status: "stale" });
  }

  async function checkReadiness() {
    if (!workflow) return;
    const attempt = ++request.current;
    focusReadinessResult.current = true;
    setContinued(false);
    setState({ status: "loading" });
    try {
      const quote = await reviewDeployment(workflow, owner, createWorkflowPublicClient);
      if (request.current === attempt) setState({ status: "ready", quote });
    } catch (error) {
      if (request.current !== attempt) return;
      if (error instanceof InsufficientNativeBalanceError) setState({ status: "insufficient", error });
      else setState({ status: "error", message: errorMessage(error) });
    }
  }

  const quote = state.status === "ready" ? state.quote : undefined;
  const readiness = !workflow ? <h3 className="text-base font-semibold">Changes needed before deployment</h3> : (
    <div className="space-y-3">
      <p className="text-muted-foreground">Current wallet network · {deploymentNetworkName(chainId)}</p>
      {state.status === "ready" ? (
        <>
          <h3 ref={readinessHeading} tabIndex={-1} className="text-base font-semibold">{continued ? "Create pending workflow" : "Readiness passed"}</h3>
          <FundingSummary quote={state.quote} workflow={workflow} />
          {!continued && (
            <Button className="w-full" onClick={() => setContinued(true)}>Continue to creation</Button>
          )}
        </>
      ) : (
        <>
          <h3 ref={readinessHeading} tabIndex={-1} className="text-base font-semibold">{state.status === "stale" ? "Check readiness again" : state.status === "insufficient" ? "Add funds and recheck" : "Check deployment readiness"}</h3>
          <p className="text-muted-foreground">Check testnet configuration, balances and estimated fees. This check is read-only.</p>
          {state.status === "error" && <p role="alert" className="text-warning">{state.message}</p>}
          {state.status === "insufficient" && <FundingShortfall error={state.error} />}
          {state.status === "stale" && <p role="status">Refresh readiness for a current quote.</p>}
          {state.status === "loading" && <p role="status">Checking testnets…</p>}
          <Button className="w-full" disabled={state.status === "loading"} onClick={() => void checkReadiness()}>
            {state.status === "loading" ? "Checking testnets…" : state.status === "idle" ? "Check deployment readiness" : "Check again"}
          </Button>
        </>
      )}
    </div>
  );

  return (
    <PendingChild draftId={draftId} workflow={workflow} owner={owner} chainId={chainId}
      quote={continued ? quote : undefined} creationStage={continued}
      readiness={readiness} onQuoteInvalid={invalidateQuote} />
  );
}

function ReviewForWallet({ draftId, workflow }: { draftId: string; workflow: Workflow | null }) {
  const { address, chainId, connector, status } = useConnection();
  const { open } = useAppKit();
  const { open: pickerOpen } = useAppKitState();
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState("");
  if (address && status === "connected") {
    return <Review key={`${draftId}:${address}:${connector?.uid}`} draftId={draftId} workflow={workflow} owner={address} chainId={chainId} />;
  }

  const connecting = opening || pickerOpen || status === "connecting" || status === "reconnecting";
  return (
    <>
      <DeploymentProgress workflow={workflow} />
      <div className="space-y-3 p-4 sm:p-5">
        <h3 className="text-base font-semibold">Connect wallet to deploy</h3>
        <p className="text-muted-foreground">Use the workflow owner wallet to check readiness or continue a saved deployment.</p>
        {error && <p role="alert">{error}</p>}
        <Button className="w-full" disabled={connecting} aria-busy={connecting} onClick={() => {
          setOpening(true);
          setError("");
          void open({ view: "Connect" }).catch(() => setError("Couldn’t open wallet connection. Try again.")).finally(() => setOpening(false));
        }}>{connecting ? "Connecting…" : "Connect wallet"}</Button>
      </div>
    </>
  );
}

export default function ConnectedReview({ draftId, workflow, projectId }: { draftId: string; workflow: Workflow | null; projectId: string }) {
  return (
    <DeploymentPanel>
      <WalletProviders projectId={projectId}><ReviewForWallet draftId={draftId} workflow={workflow} /></WalletProviders>
    </DeploymentPanel>
  );
}
