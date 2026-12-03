"use client";

import { useAppKit, useAppKitState } from "@reown/appkit/react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, LoaderCircle, TriangleAlert, Wallet } from "lucide-react";
import { useRef, useState } from "react";
import type { Address } from "viem";
import { useConnection } from "wagmi";

import { Button } from "../../components/ui/button";
import { createWorkflowPublicClient } from "../../lib/blockchain/client";
import { ownerQueryKey } from "../../lib/wallet/owner-queries";
import { WalletProviders } from "../../lib/wallet/wallet-session";
import { discoverOwnerFlows, ownerFlowPageSize } from "./discovery";
import { FlowWalletPanel } from "./FlowWalletPanel";
import { OwnerSummary } from "./OwnerSummary";
import { EmptyRegistry, flowGrid, RefreshButton, RegistryError, RegistrySkeletons } from "./RegistryPanels";
import { walletPanelState } from "./wallet-panel-state";
import { WorkflowCard } from "./WorkflowCard";

function OwnerFlows({ owner }: { owner: Address }) {
  const [pages, setPages] = useState<(bigint | undefined)[]>([undefined]);
  const heading = useRef<HTMLHeadingElement>(null);
  const before = pages.at(-1);
  const flows = useQuery({
    queryKey: [...ownerQueryKey(owner), "registry", before?.toString() ?? "latest"],
    queryFn: () => discoverOwnerFlows(createWorkflowPublicClient, owner, before),
    staleTime: 30_000,
    refetchOnWindowFocus: false,
    retry: false,
  });

  const data = flows.data;
  const loading = !data && (flows.isPending || flows.isFetching);
  const initialError = !data && !loading;
  const stale = !!data && flows.isRefetchError;
  const canGoNewer = pages.length > 1;
  const olderCursor = data?.next;
  const range = data?.range ? `Showing ${data.range.first}–${data.range.last} of ${data.total}` : undefined;

  function refresh() {
    if (!flows.isFetching) void flows.refetch({ cancelRefetch: false });
  }

  function retry() {
    heading.current?.focus();
    refresh();
  }

  function goToPage(direction: "newer" | "older") {
    if (flows.isFetching) return;
    if (direction === "older" && olderCursor === undefined) return;
    heading.current?.focus();
    setPages((previous) => direction === "newer" ? previous.slice(0, -1) : [...previous, olderCursor]);
  }

  return (
    <div className="space-y-6 lg:space-y-8">
      <OwnerSummary owner={owner} total={data?.total} />
      <section aria-labelledby="deployed-flows-title" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="deployed-flows-title" ref={heading} tabIndex={-1}
              className="rounded-sm text-xl font-semibold tracking-[-.035em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:text-2xl">Deployed workflows</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {loading ? "Reading your workflows" : initialError ? "Registry unavailable" : "Newest first"}
            </p>
          </div>
          <RefreshButton fetching={flows.isFetching} onRefresh={refresh} />
        </div>

        <p role="status" className={loading ? "flex items-center gap-2 text-sm text-muted-foreground" : "sr-only"}>
          {loading && <LoaderCircle aria-hidden="true" size={16} className="text-ring motion-safe:animate-spin" />}
          {loading ? "Loading workflows…" : flows.isFetching ? "Refreshing workflows…" : stale ? "" : range ?? (data?.total === 0n ? "No deployed flows yet." : "")}
        </p>

        {stale && <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-warning/25 bg-warning/5 p-3">
          <div role="alert" className="flex items-start gap-2.5">
            <TriangleAlert aria-hidden="true" size={16} className="mt-0.5 shrink-0 text-warning" />
            <div>
              <p className="text-sm font-semibold text-warning">Refresh failed</p>
              <p className="mt-1 text-sm text-muted-foreground">Showing the last loaded results. Some information may be outdated.</p>
            </div>
          </div>
          <RefreshButton fetching={flows.isFetching} onRefresh={retry} retry />
        </div>}

        <div aria-busy={flows.isFetching}>
          {loading && <RegistrySkeletons count={ownerFlowPageSize} />}
          {initialError && <RegistryError fetching={flows.isFetching} onRetry={retry} />}
          {data?.total === 0n && <EmptyRegistry />}
          {!!data?.rows.length && <ul className={flowGrid}>
            {data.rows.map((row) => (
              <li key={row.index.toString()} className="min-w-0"><WorkflowCard row={row} /></li>
            ))}
          </ul>}
        </div>

        {(range || canGoNewer) && <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          {range && <p className="text-xs text-muted-foreground">{range}</p>}
          {(canGoNewer || olderCursor !== undefined) && <nav aria-label="Workflow pages" className="ms-auto flex flex-wrap gap-2">
            <Button type="button" variant="outline" className="rounded-lg font-medium" disabled={flows.isFetching || !canGoNewer}
              onClick={() => goToPage("newer")}><ArrowLeft aria-hidden="true" size={16} /> Newer</Button>
            <Button type="button" variant="outline" className="rounded-lg font-medium" disabled={flows.isFetching || olderCursor === undefined}
              onClick={() => goToPage("older")}>Older <ArrowRight aria-hidden="true" size={16} /></Button>
          </nav>}
        </div>}
      </section>
    </div>
  );
}

function ConnectFlowWallet() {
  const { open } = useAppKit();
  const { open: pickerOpen } = useAppKitState();
  const [opening, setOpening] = useState(false);
  const [failed, setFailed] = useState(false);
  const busy = opening || pickerOpen;

  async function connect() {
    setFailed(false);
    setOpening(true);
    try {
      await open({ view: "Connect" });
    } catch {
      setFailed(true);
    } finally {
      setOpening(false);
    }
  }

  return (
    <>
      <Button type="button" className="rounded-lg" disabled={busy} aria-busy={busy} onClick={() => void connect()}>
        <Wallet aria-hidden="true" size={16} />
        {busy ? "Connecting…" : "Connect wallet"}
      </Button>
      {failed && <p role="alert" className="text-sm text-destructive">Couldn’t open wallet connection. Try again.</p>}
    </>
  );
}

function ConnectedOwner() {
  const { address, status } = useConnection();
  const [hadOwner, setHadOwner] = useState(false);

  if (status === "connected" && address) {
    if (!hadOwner) setHadOwner(true);
    return <OwnerFlows key={address.toLowerCase()} owner={address} />;
  }
  const panel = walletPanelState(status, hadOwner);
  if (panel !== "disconnected") return <FlowWalletPanel state={panel} />;
  if (hadOwner) setHadOwner(false);
  return <FlowWalletPanel state="disconnected"><ConnectFlowWallet /></FlowWalletPanel>;
}

export default function ConnectedFlows({ projectId }: { projectId: string }) {
  return <WalletProviders projectId={projectId}><ConnectedOwner /></WalletProviders>;
}
