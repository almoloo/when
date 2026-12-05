import { describe, expect, it, vi } from "vitest";

import { getConnection, getWalletClient, switchChain } from "wagmi/actions";
import type { Config } from "wagmi";
import { checkBeforeWalletSend, ensureWalletNetwork, reviewedWallet } from "./reviewed-transaction";

vi.mock("wagmi/actions", () => ({ getConnection: vi.fn(), getWalletClient: vi.fn(), switchChain: vi.fn() }));

describe("wallet network preparation", () => {
  const owner = "0x0000000000000000000000000000000000000001";
  const config = {} as Config;
  const connector = { uid: "wallet", getChainId: vi.fn() };
  const session = { status: "connected", address: owner, connector };

  it("checks the provider and skips switching on the target network", async () => {
    vi.mocked(getConnection).mockReturnValue(session as never);
    connector.getChainId.mockReset().mockResolvedValue(5318007);
    vi.mocked(switchChain).mockClear();
    await ensureWalletNetwork(config, owner, 5318007);
    expect(switchChain).not.toHaveBeenCalled();
    expect(connector.getChainId).toHaveBeenCalledTimes(2);
  });

  it("waits for the switch and verifies the provider on the same connector", async () => {
    vi.mocked(getConnection).mockReturnValue(session as never);
    connector.getChainId.mockReset().mockResolvedValueOnce(84532).mockResolvedValueOnce(5318007);
    let resolveSwitch!: () => void;
    vi.mocked(switchChain).mockImplementationOnce(() => new Promise((resolve) => { resolveSwitch = () => resolve({} as never); }));
    const result = ensureWalletNetwork(config, owner, 5318007);
    await vi.waitFor(() => expect(switchChain).toHaveBeenCalledWith(config, { chainId: 5318007, connector }));
    expect(connector.getChainId).toHaveBeenCalledTimes(1);
    resolveSwitch();
    await expect(result).resolves.toBe("wallet");
  });

  it("stops on rejected switches, wrong confirmations and failed reads", async () => {
    vi.mocked(getConnection).mockReturnValue(session as never);
    connector.getChainId.mockReset().mockResolvedValue(84532);
    vi.mocked(switchChain).mockRejectedValueOnce(new Error("Rejected")).mockResolvedValueOnce({} as never);
    await expect(ensureWalletNetwork(config, owner, 5318007)).rejects.toThrow("Rejected");
    await expect(ensureWalletNetwork(config, owner, 5318007)).rejects.toThrow("Select Reactive Lasna");
    connector.getChainId.mockRejectedValueOnce(new Error("Unavailable"));
    await expect(ensureWalletNetwork(config, owner, 5318007)).rejects.toThrow("Unavailable");
    expect(getWalletClient).not.toHaveBeenCalled();
  });

  it.each([
    { ...session, address: "0x0000000000000000000000000000000000000002" },
    { ...session, connector: { ...connector, uid: "other" } },
  ])("stops if the account or connector changes during the switch", async (changed) => {
    vi.mocked(getConnection).mockReset().mockReturnValueOnce(session as never).mockReturnValueOnce(session as never)
      .mockReturnValueOnce(session as never).mockReturnValue(changed as never);
    connector.getChainId.mockReset().mockResolvedValueOnce(84532).mockResolvedValueOnce(5318007);
    vi.mocked(switchChain).mockResolvedValueOnce({} as never);
    await expect(ensureWalletNetwork(config, owner, 5318007)).rejects.toThrow();
  });

  it("rejects a replacement connector before acquiring the reviewed wallet", async () => {
    vi.mocked(getConnection).mockReturnValue({ ...session, chainId: 5318007, connector: { ...connector, uid: "other" } } as never);
    vi.mocked(getWalletClient).mockClear();
    await expect(reviewedWallet(config, owner, 5318007, "wallet")).rejects.toThrow("Connect the owner wallet");
    expect(getWalletClient).not.toHaveBeenCalled();
  });
});

describe("pre-send journal claim", () => {
  it("releases the claim when the provider throws before any send", async () => {
    const release = vi.fn().mockResolvedValue(undefined);
    const matches = vi.fn().mockRejectedValue(new Error("Wallet disconnected"));
    await expect(checkBeforeWalletSend(matches, () => true, release, "Review again")).rejects.toThrow("Review again");
    expect(release).toHaveBeenCalledOnce();
  });

  it("releases a stale quote and keeps a valid claim for submission", async () => {
    const release = vi.fn().mockResolvedValue(undefined);
    const matches = vi.fn().mockResolvedValue(true);
    await expect(checkBeforeWalletSend(matches, () => false, release, "Quote expired")).rejects.toThrow("Quote expired");
    await checkBeforeWalletSend(matches, () => true, release, "Quote expired");
    expect(release).toHaveBeenCalledOnce();
  });
});

describe("reviewed wallet request ordering", () => {
  const owner = "0x0000000000000000000000000000000000000001";
  const config = {} as Config;
  const hash = `0x${"a".repeat(64)}` as const;

  it.each([5318007, 84532, 1301] as const)("switches to chain %i before requesting a transaction", async (target) => {
    let chainId = 1;
    const calls: string[] = [];
    const connector = { uid: "wallet", getChainId: vi.fn(async () => { calls.push("chain"); return chainId; }) };
    vi.mocked(getConnection).mockImplementation(() => ({ status: "connected", address: owner, chainId, connector }) as never);
    vi.mocked(switchChain).mockImplementation(async (_config, parameters) => {
      calls.push("switch");
      chainId = parameters.chainId;
      return {} as never;
    });
    const request = vi.fn(async () => { calls.push("send"); return hash; });
    vi.mocked(getWalletClient).mockResolvedValue({
      account: { address: owner }, getChainId: connector.getChainId, request,
    } as never);
    const uid = await ensureWalletNetwork(config, owner, target);
    const wallet = await reviewedWallet(config, owner, target, uid);
    await checkBeforeWalletSend(wallet.matches, () => true, vi.fn(), "Review again");
    await expect(wallet.send({ to: owner, data: "0x", value: "0", nonce: 0 })).resolves.toBe(hash);
    expect(calls).toEqual(["chain", "switch", "chain", "chain", "send"]);
    expect(request).toHaveBeenCalledOnce();
  });

  it("never acquires or sends with a wallet after the switch is declined", async () => {
    const connector = { uid: "wallet", getChainId: vi.fn().mockResolvedValue(1) };
    vi.mocked(getConnection).mockReturnValue({ status: "connected", address: owner, chainId: 1, connector } as never);
    vi.mocked(switchChain).mockRejectedValueOnce(new Error("Declined"));
    vi.mocked(getWalletClient).mockClear();
    await expect(ensureWalletNetwork(config, owner, 5318007)).rejects.toThrow("Declined");
    expect(getWalletClient).not.toHaveBeenCalled();
  });
});
