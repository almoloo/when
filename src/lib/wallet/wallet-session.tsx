"use client";

import { createAppKit, useAppKit, useAppKitState, useDisconnect } from "@reown/appkit/react";
import { WagmiAdapter } from "@reown/appkit-adapter-wagmi";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useRef, useState, type ReactNode } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { ChevronDown, LogOut, Network, Wallet } from "lucide-react";
import { Button } from "../../components/ui/button";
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

export function WalletActions() {
  const { open } = useAppKit();
  const { open: pickerOpen } = useAppKitState();
  const { disconnect } = useDisconnect();
  const { address, chainId, status, chain } = useConnection();
  const { switchChainAsync, isPending } = useSwitchChain();
  const [message, setMessage] = useState("");
  const [opening, setOpening] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const connectRef = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);
  useEffect(() => {
    if (restoreFocus.current && status === "disconnected") {
      connectRef.current?.focus();
      restoreFocus.current = false;
    }
  }, [status]);
  const supported = chainId !== undefined && Object.hasOwn(testnets, chainId);
  const configuredChain = networks.find((item) => item.id === chainId);
  const networkName = chain?.name ?? configuredChain?.name ?? (chainId !== undefined ? `Chain ${chainId}` : "Unknown network");
  const networkStatus = chainId === undefined ? "network unknown" : supported ? "supported" : "unsupported network";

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
    setDisconnecting(true);
    try {
      restoreFocus.current = true;
      await disconnect();
      setMenuOpen(false);
    } catch {
      restoreFocus.current = false;
      setMessage("Couldn’t disconnect. Try again from your wallet.");
    } finally {
      setDisconnecting(false);
    }
  }

  const pending = opening || pickerOpen || status === "connecting" || status === "reconnecting";
  if (!address || status !== "connected") {
    return (
      <div className="relative">
        <Button ref={connectRef} type="button" aria-label={pending ? "Connecting wallet" : "Connect wallet"} aria-busy={pending} disabled={pending} className="min-h-11 px-3" onClick={() => {
          setMessage("");
          setOpening(true);
          void open({ view: "Connect" }).catch(() => setMessage("Couldn’t open wallet connection. Try again.")).finally(() => setOpening(false));
        }}>
          <Wallet size={16} aria-hidden="true" />
          {pending ? "Connecting…" : <><span className="md:hidden">Connect</span><span className="hidden md:inline">Connect wallet</span></>}
        </Button>
        {message && <span role="status" className="fixed inset-x-4 top-[72px] z-50 mt-2 rounded-md md:absolute md:inset-x-auto md:right-0 md:top-full md:w-64 border border-border bg-popover p-2 text-sm">{message}</span>}
      </div>
    );
  }

  const shortAddress = `${address.slice(0, 6)}…${address.slice(-4)}`;
  return (
    <div className="relative">
      <DropdownMenu.Root open={menuOpen} onOpenChange={setMenuOpen}>
        <DropdownMenu.Trigger asChild>
          <Button variant="outline" type="button" aria-label={`Connected wallet ${address}, ${networkName}, ${networkStatus}`} className="min-h-11 border-border bg-card px-3 data-[state=open]:border-input">
            <span aria-hidden="true" className={`size-2 rounded-full ${supported ? "bg-success" : "bg-warning"}`} />
            <span className="font-mono"><span className="min-[380px]:hidden">{address.slice(0, 4)}…{address.slice(-3)}</span><span className="hidden min-[380px]:inline">{shortAddress}</span></span><ChevronDown size={16} aria-hidden="true" className="transition-transform motion-reduce:transition-none [[data-state=open]_&]:rotate-180" />
          </Button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content align="end" sideOffset={8} collisionPadding={8} className="z-[70] max-h-[var(--radix-dropdown-menu-content-available-height)] w-[280px] max-w-[calc(100vw-16px)] overflow-y-auto rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-lg">
            <div className="p-3"><p className="text-xs text-muted-foreground">Connected wallet</p><div className="mt-2 flex items-center gap-2"><span className="flex size-9 items-center justify-center rounded-full bg-secondary"><Wallet size={16} aria-hidden="true" /></span><div><p className="font-mono text-sm">{shortAddress}</p><p className="text-xs text-success">Connected</p></div></div></div>
            <DropdownMenu.Separator className="h-px bg-border" />
            <div className="p-3"><p className="text-xs text-muted-foreground">Current network</p><div className="mt-2 flex items-center gap-2"><span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-secondary"><Network size={16} aria-hidden="true" /></span><span className="min-w-0 break-words text-sm">{networkName}</span>{(chain?.testnet ?? configuredChain?.testnet) && <span className="ml-auto rounded bg-accent px-2 py-1 text-xs text-accent-foreground">Testnet</span>}</div>
              {!supported && <p className="mt-2 text-xs text-warning">{chainId === undefined ? "Network unknown" : "Unsupported network"}</p>}

            </div>
            {!supported && <>
              <DropdownMenu.Separator className="h-px bg-border" />
              <DropdownMenu.Label className="px-3 pt-3 text-xs text-muted-foreground">Switch network</DropdownMenu.Label>
              {networks.map((item) => <DropdownMenu.Item key={item.id} disabled={isPending || disconnecting} onSelect={(event) => { event.preventDefault(); void switchNetwork(item.id as TestnetChainId); }} className="min-h-11 cursor-pointer rounded-md px-3 py-3 text-sm outline-none focus:bg-secondary data-[disabled]:opacity-50">{item.name}</DropdownMenu.Item>)}
            </>}
            {message && <p role="status" className="px-3 py-2 text-sm text-destructive">{message}</p>}
            <DropdownMenu.Separator className="h-px bg-border" />
            <DropdownMenu.Item disabled={disconnecting || isPending} onSelect={(event) => { event.preventDefault(); void handleDisconnect(); }} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-3 text-sm text-destructive outline-none focus:bg-destructive-tint data-[disabled]:opacity-50"><LogOut size={16} aria-hidden="true" />{disconnecting ? "Disconnecting…" : "Disconnect wallet"}</DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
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
