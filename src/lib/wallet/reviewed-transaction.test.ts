import { describe, expect, it, vi } from "vitest";

import { checkBeforeWalletSend } from "./reviewed-transaction";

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
