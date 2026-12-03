import { describe, expect, it } from "vitest";

import { walletPanelState } from "./wallet-panel-state";

describe("wallet panel before an owner is resolved", () => {
  it.each(["connecting", "reconnecting"] as const)("distinguishes initial %s from a transition after a connection", (status) => {
    expect(walletPanelState(status, false)).toBe("loading");
    expect(walletPanelState(status, true)).toBe("switching");
  });

  it("uses the connection prompt after an explicit disconnect", () => {
    expect(walletPanelState("disconnected", true)).toBe("disconnected");
  });
});
