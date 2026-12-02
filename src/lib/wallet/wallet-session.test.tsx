import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const wallet = vi.hoisted(() => ({
  status: "connected",
  address: "0x1234567890123456789012345678901234567890",
  chainId: 84532 as number | undefined,
  chain: { name: "Base Sepolia", testnet: true } as { name: string; testnet: boolean } | undefined,
  pickerOpen: false,
}));

vi.mock("@reown/appkit/react", () => ({
  useAppKit: () => ({ open: vi.fn() }),
  useAppKitState: () => ({ open: wallet.pickerOpen }),
  useDisconnect: () => ({ disconnect: vi.fn() }),
  createAppKit: vi.fn(),
}));
vi.mock("wagmi", () => ({
  useConnection: () => wallet,
  useSwitchChain: () => ({ switchChainAsync: vi.fn(), isPending: false }),
  Hydrate: () => null,
  WagmiContext: { Provider: ({ children }: { children: ReactNode }) => children },
}));
vi.mock("@radix-ui/react-dropdown-menu", () => {
  const Wrapper = ({ children }: { children: ReactNode }) => createElement("div", null, children);
  return { Root: Wrapper, Trigger: Wrapper, Portal: Wrapper, Content: Wrapper, Separator: () => null, Label: Wrapper, Item: Wrapper };
});

import { WalletActions } from "./wallet-session";

describe("wallet header states", () => {
  beforeEach(() => {
    wallet.status = "connected";
    wallet.chainId = 84532;
    wallet.chain = { name: "Base Sepolia", testnet: true };
    wallet.pickerOpen = false;
  });

  it("shows the actual connected account and testnet", () => {
    const html = renderToStaticMarkup(createElement(WalletActions));
    expect(html).toContain(wallet.address);
    expect(html).toContain("Base Sepolia");
    expect(html).toContain("Testnet");
    expect(html).not.toContain("Unsupported network");
  });

  it("shows unsupported chain details without inventing a testnet label", () => {
    wallet.chainId = 1;
    wallet.chain = undefined;
    const html = renderToStaticMarkup(createElement(WalletActions));
    expect(html).toContain("Chain 1");
    expect(html).toContain("Unsupported network");
    expect(html).toContain("Switch network");
    expect(html).not.toContain(">Testnet<");
  });

  it("shows an unknown network without claiming it is unsupported", () => {
    wallet.chainId = undefined;
    wallet.chain = undefined;
    const html = renderToStaticMarkup(createElement(WalletActions));
    expect(html).toContain("Network unknown");
    expect(html).not.toContain("Unsupported network");
    expect(html).not.toContain(">Testnet<");
  });

  it("uses configured metadata when a known chain is missing from the provider", () => {
    wallet.chain = undefined;
    const html = renderToStaticMarkup(createElement(WalletActions));
    expect(html).toContain("Base Sepolia");
    expect(html).toContain(">Testnet<");
  });

  it("disables a second connection request while the picker is open", () => {
    wallet.status = "disconnected";
    wallet.pickerOpen = true;
    const html = renderToStaticMarkup(createElement(WalletActions));
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain("disabled");
    expect(html).toContain("Connecting");
  });
});
