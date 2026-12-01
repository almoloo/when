"use client";

import dynamic from "next/dynamic";

const WalletHydration = dynamic(
  () => import("./wallet-session").then((module) => module.WalletHydration),
  { ssr: false },
);

export function WalletBootstrap() {
  const projectId = process.env.NEXT_PUBLIC_REOWN_PROJECT_ID?.trim();
  return projectId ? <WalletHydration projectId={projectId} /> : null;
}
