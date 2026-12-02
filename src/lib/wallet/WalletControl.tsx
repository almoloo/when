"use client";

import dynamic from "next/dynamic";

const ConnectedWalletControl = dynamic(() => import("./wallet-session"), {
  ssr: false,
  loading: () => <button type="button" disabled className="min-h-11 rounded-md border border-border px-3 text-sm text-muted-foreground" aria-label="Loading wallet">Loading…</button>,
});

export function WalletControl() {
  const projectId = process.env.NEXT_PUBLIC_REOWN_PROJECT_ID?.trim();
  if (!projectId) return <span className="text-sm text-foreground/60">Wallet unavailable</span>;
  return <ConnectedWalletControl projectId={projectId} />;
}
