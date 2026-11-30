"use client";

import dynamic from "next/dynamic";

const ConnectedWalletControl = dynamic(() => import("./wallet-session"), {
  ssr: false,
  loading: () => <span className="text-sm">Loading wallet…</span>,
});

export function WalletControl() {
  const projectId = process.env.NEXT_PUBLIC_REOWN_PROJECT_ID?.trim();
  if (!projectId) return <span className="text-sm text-foreground/60">Wallet unavailable</span>;
  return <ConnectedWalletControl projectId={projectId} />;
}
