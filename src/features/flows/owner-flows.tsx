"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { BaseError, type Address } from "viem";
import { useConnection } from "wagmi";

import { createWorkflowPublicClient } from "../../lib/blockchain/client";
import { ownerQueryKey } from "../../lib/wallet/owner-queries";
import { WalletProviders } from "../../lib/wallet/wallet-session";
import { discoverOwnerFlows, publicFlowHref } from "./discovery";
import { Funding } from "./Funding";

const button = "rounded-lg border border-foreground/20 px-3 py-1.5 text-sm font-medium disabled:opacity-50";

function OwnerFlows({ owner }: { owner: Address }) {
  const [pages, setPages] = useState<(bigint | undefined)[]>([undefined]);
  const before = pages.at(-1);
  const flows = useQuery({
    queryKey: [...ownerQueryKey(owner), "registry", before?.toString() ?? "latest"],
    queryFn: () => discoverOwnerFlows(createWorkflowPublicClient, owner, before),
    staleTime: 30_000,
    refetchOnWindowFocus: false,
    retry: false,
  });

  if (flows.isPending) return <p role="status">Reading your workflows from Lasna…</p>;
  if (flows.isError && !flows.data) {
    const message = flows.error instanceof BaseError
      ? "Couldn’t read your workflows from Lasna."
      : flows.error.message;
    return <div className="space-y-3">
      <p role="alert">{message}</p>
      <button type="button" className={button} onClick={() => void flows.refetch()}>Retry</button>
    </div>;
  }
  if (!flows.data) return null;
  const { total, rows, next } = flows.data;
  return (
    <div className="space-y-4">
      <p className="break-all text-sm text-foreground/70">{owner} · {total.toString()} registered on Reactive Lasna</p>
      {total === 0n && <p>No deployed workflows yet. <Link className="underline" href="/app">Open your drafts</Link></p>}
      {flows.isError && <p role="alert">Refresh failed. Showing the last loaded results.</p>}
      <ul className="space-y-3">
        {rows.map(({ address, index, view, funding }) => (
          <li key={index.toString()} className="space-y-2 rounded-xl border border-foreground/15 p-4">
            {address
              ? <Link className="break-all font-medium underline" href={publicFlowHref(address, index)}>{address}</Link>
              : <p className="font-medium">Registry entry {index.toString()}</p>}
            {view
              ? <p>{view.state} · {view.requestedCount.toString()} callback requests</p>
              : <p>Workflow details unavailable. Refresh to retry this entry.</p>}
            {funding && <Funding funding={funding} />}
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={button} disabled={flows.isFetching} onClick={() => void flows.refetch()}>
          {flows.isFetching ? "Refreshing…" : "Refresh"}
        </button>
        {pages.length > 1 && <button type="button" className={button}
          onClick={() => setPages((previous) => previous.slice(0, -1))}>Newer workflows</button>}
        {next !== undefined && <button type="button" className={button}
          onClick={() => setPages((previous) => [...previous, next])}>Older workflows</button>}
      </div>
    </div>
  );
}

function ConnectedOwner() {
  const { address, status } = useConnection();
  if (!address || status !== "connected") return <p>Connect your wallet to see workflows deployed by that address.</p>;
  return <OwnerFlows key={address} owner={address} />;
}

export default function ConnectedFlows({ projectId }: { projectId: string }) {
  return <WalletProviders projectId={projectId}><ConnectedOwner /></WalletProviders>;
}
