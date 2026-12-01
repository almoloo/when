"use client";

import { createAppKit, useAppKit, useDisconnect } from "@reown/appkit/react";
import { WagmiAdapter } from "@reown/appkit-adapter-wagmi";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { BaseError, UserRejectedRequestError, http } from "viem";
import { Hydrate, WagmiContext, useConnection, useSwitchChain } from "wagmi";

import { testnets } from "../../config/chains";
import { siteConfig } from "../../config/site";
import { workflowChain, type TestnetChainId } from "../blockchain/client";
import { clearOtherOwnerQueries } from "./owner-queries";

const networks = [workflowChain(5318007), workflowChain(84532), workflowChain(1301)] as const;

function createWalletSession(projectId: string) {
  const origin = window.location.origin;
  const transports = {
    5318007: http(`${origin}/api/rpc/5318007`),
    84532: http(`${origin}/api/rpc/84532`),
    1301: http(`${origin}/api/rpc/1301`),
  };
  // The header and route content share this config, so reconnect must run after render.
  const adapter = new WagmiAdapter({ networks: [...networks], projectId, transports, ssr: true });
  createAppKit({
    adapters: [adapter],
    networks: [...networks],
    defaultNetwork: networks[1],
    projectId,
    enableBaseAccount: false,
    enableCoinbase: false,
    defaultAccountTypes: { eip155: "eoa" },
    metadata: {
      name: siteConfig.name,
      description: siteConfig.tagline,
      url: origin,
      icons: [`${origin}/favicon.ico`],
    },
    features: { email: false, socials: false, analytics: false, swaps: false, onramp: false, pay: false },
  });

  const queryClient = new QueryClient();
  const config = adapter.wagmiConfig;
  config.subscribe(
    (state) => state.current ? state.connections.get(state.current)?.accounts[0] : undefined,
    (owner) => clearOtherOwnerQueries(queryClient, owner),
  );
  return { config, queryClient };
}

let session: ReturnType<typeof createWalletSession> | undefined;

export function WalletProviders({ projectId, children }: { projectId: string; children: ReactNode }) {
  session ??= createWalletSession(projectId);
  return (
    <WagmiContext.Provider value={session.config}>
      <QueryClientProvider client={session.queryClient}>{children}</QueryClientProvider>
    </WagmiContext.Provider>
  );
}

function WalletActions() {
  const { open } = useAppKit();
  const { disconnect } = useDisconnect();
  const { address, chainId, status } = useConnection();
  const { switchChainAsync, isPending } = useSwitchChain();
  const [message, setMessage] = useState("");

  async function switchNetwork(nextChain: TestnetChainId) {
    setMessage("");
    try {
      await switchChainAsync({ chainId: nextChain });
    } catch (error) {
      const rejected = error instanceof UserRejectedRequestError
        || (error instanceof BaseError && error.walk((cause) => cause instanceof UserRejectedRequestError) instanceof UserRejectedRequestError);
      setMessage(rejected ? "Network switch declined." : "Couldn’t switch networks. Select the network in your wallet and try again.");
    }
  }

  async function handleDisconnect() {
    setMessage("");
    try {
      await disconnect();
    } catch {
      setMessage("Couldn’t disconnect. Try again from your wallet.");
    }
  }

  if (!address || status !== "connected") {
    return (
      <div className="flex flex-col items-end gap-1">
        <button
          className="rounded-lg border border-foreground/20 px-3 py-1.5 text-sm font-medium"
          type="button"
          disabled={status === "connecting" || status === "reconnecting"}
          onClick={() => {
            setMessage("");
            void open({ view: "Connect" }).catch(() => setMessage("Couldn’t open wallet connection. Try again."));
          }}
        >
          Connect wallet
        </button>
        {message && <span role="status" className="text-sm">{message}</span>}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex flex-wrap items-center justify-end gap-x-2 gap-y-1 text-sm">
        <span title={address}>{address.slice(0, 6)}…{address.slice(-4)}</span>
        <select
          aria-label="Wallet network"
          className="max-w-full rounded border border-foreground/20 bg-background px-1 py-1"
          value={chainId !== undefined && Object.hasOwn(testnets, chainId) ? chainId : ""}
          disabled={isPending}
          onChange={(event) => {
            const nextChain = Number(event.target.value);
            if (Object.hasOwn(testnets, nextChain)) void switchNetwork(nextChain as TestnetChainId);
          }}
        >
          <option value="" disabled>Unsupported network</option>
          {networks.map((chain) => <option key={chain.id} value={chain.id}>{chain.name}</option>)}
        </select>
        <button type="button" className="underline" onClick={() => void handleDisconnect()}>Disconnect</button>
      </div>
      {message && <span role="status" className="text-sm">{message}</span>}
    </div>
  );
}

export function WalletHydration({ projectId }: { projectId: string }) {
  // The root layout hydrates the shared config once. Wallet views only consume it.
  session ??= createWalletSession(projectId);
  return <Hydrate config={session.config}>{null}</Hydrate>;
}

export default function ConnectedWalletControl({ projectId }: { projectId: string }) {
  return <WalletProviders projectId={projectId}><WalletActions /></WalletProviders>;
}
