"use client";

import { useEffect, useState } from "react";
import { BaseError, formatEther, formatUnits, type Address } from "viem";
import { useConnection } from "wagmi";

import { testnets } from "../../config/chains";
import { createWorkflowPublicClient, type TestnetChainId } from "../../lib/blockchain/client";
import { WalletProviders } from "../../lib/wallet/wallet-session";
import type { Workflow } from "../../lib/workflow/schema";
import { PendingChild } from "./PendingChild";
import { deploymentIntent, deploymentQuoteLifetimeMs, reviewDeployment } from "./plan";

type ReviewState =
  | { status: "idle" | "loading" | "stale" }
  | { status: "error"; message: string }
  | { status: "ready"; quote: Awaited<ReturnType<typeof reviewDeployment>> };

function errorMessage(error: unknown) {
  if (!(error instanceof Error) || error instanceof BaseError) {
    return "Couldn’t complete preflight. Check the testnet RPC configuration and try again.";
  }
  return error.message;
}

function Review({ draftId, workflow, owner, chainId }: { draftId: string; workflow: Workflow | null; owner: Address; chainId?: number }) {
  const [state, setState] = useState<ReviewState>({ status: "idle" });
  const [request, setRequest] = useState(0);

  useEffect(() => {
    if (request === 0 || !workflow) return;
    let active = true;
    let expiry: ReturnType<typeof setTimeout> | undefined;
    void reviewDeployment(workflow, owner, createWorkflowPublicClient).then((quote) => {
      if (!active) return;
      setState({ status: "ready", quote });
      expiry = setTimeout(() => setState({ status: "stale" }), deploymentQuoteLifetimeMs);
    }).catch((error: unknown) => {
      if (active) setState({ status: "error", message: errorMessage(error) });
    });
    return () => {
      active = false;
      clearTimeout(expiry);
    };
  }, [request, workflow, owner]);

  const recovery = <PendingChild draftId={draftId} workflow={workflow} owner={owner} chainId={chainId}
    quote={state.status === "ready" ? state.quote : undefined} />;
  if (!workflow) return recovery;

  let intent: ReturnType<typeof deploymentIntent>;
  try {
    intent = deploymentIntent(workflow, owner);
  } catch (error) {
    return <><p role="alert">{errorMessage(error)}</p>{recovery}</>;
  }

  const origin = workflow.trigger.kind === "scheduled" ? 5318007 : workflow.trigger.chainId;
  const destination = intent.destination === null ? null : testnets[intent.destination];

  return (
    <>
      <p className="break-all">Owner <span className="font-mono">{owner}</span></p>
      <p>Origin on {testnets[origin as TestnetChainId].name} · Reactive Lasna
        {destination ? ` · Destination on ${destination.name}` : " · Local execution"}</p>
      <ol className="list-decimal space-y-1 ps-5">
        <li>Create a pending child on Lasna with {formatEther(intent.lasnaFunding)} lREACT for reactions.</li>
        {destination && <li>Deploy the dedicated executor on {destination.name} with {formatEther(intent.executorFunding)} ETH for callback fees.</li>}
        {intent.assets.map((asset) => (
          <li key={asset.token} className="break-all">
            {asset.prefund > 0n && <>Prefund {formatUnits(asset.prefund, asset.decimals)} token units. </>}
            {asset.allowance > 0n && <>Approve exactly {formatUnits(asset.allowance, asset.decimals)} token units. </>}
            Token {asset.token}. The confirmed executor receives the funds or becomes the allowance spender.
          </li>
        ))}
        <li>Activate the confirmed child on Lasna after funding and permissions are verified.</li>
      </ol>
      {workflow.policies.length > 0 && (
        <ul className="space-y-1">
          {workflow.policies.map((policy, index) => (
            <li key={index} className="break-all">
              {policy.kind === "deposit" ? "Vault" : "Recipient"} {policy.target} · Up to {formatUnits(BigInt(policy.maxPerRun), policy.decimals)} per run and {formatUnits(BigInt(policy.maxTotal), policy.decimals)} total
            </li>
          ))}
        </ul>
      )}
      {chainId !== 5318007 && <p>Creation will require switching your wallet to Reactive Lasna.</p>}
      <button type="button" className="rounded-lg border border-foreground/20 px-3 py-1.5 font-medium"
        disabled={state.status === "loading"}
        onClick={() => {
          setState({ status: "loading" });
          setRequest((value) => value + 1);
        }}>
        {state.status === "loading" ? "Checking testnets…" : "Check deployment readiness"}
      </button>
      {state.status === "error" && <p role="alert">{state.message}</p>}
      {state.status === "stale" && <p role="status">Preflight expired. Check again for a current quote.</p>}
      {state.status === "ready" && (
        <div role="status" className="space-y-1">
          <p>Estimated creation gas cost on Lasna · {formatEther(state.quote.lasnaQuote.estimatedGasFee)} lREACT.</p>
          {state.quote.destinationQuote &&
            <p>Estimated executor deployment gas cost · {formatEther(state.quote.destinationQuote.estimatedGasFee)} ETH.</p>}
          <p>Network fees can change. Activation and funding transactions need fresh estimates once the contract addresses are confirmed.</p>
        </div>
      )}
      {recovery}
    </>
  );
}

function ReviewForWallet({ draftId, workflow }: { draftId: string; workflow: Workflow | null }) {
  const { address, chainId, status } = useConnection();
  if (!address || status !== "connected") return <p>Connect a wallet to review the deployment.</p>;
  return <Review key={`${address}:${chainId}`} draftId={draftId} workflow={workflow} owner={address} chainId={chainId} />;
}

export default function ConnectedReview({ draftId, workflow, projectId }: { draftId: string; workflow: Workflow | null; projectId: string }) {
  return (
    <section aria-label="Deployment review" className="space-y-3 rounded-xl border border-foreground/20 p-4 text-sm">
      <h2 className="font-semibold">Deployment review</h2>
      <WalletProviders projectId={projectId}><ReviewForWallet draftId={draftId} workflow={workflow} /></WalletProviders>
    </section>
  );
}
