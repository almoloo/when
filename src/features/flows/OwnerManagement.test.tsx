import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { zeroAddress } from "viem";

import type { OwnerControlFlow } from "./OwnerControls";
import { OwnerActionGroups, OwnerOperationSummary } from "./OwnerManagement";
import { ownerActionOptions, type OwnerOperation } from "./owner-actions";

const owner = "0x1111111111111111111111111111111111111111";
const child = "0x2222222222222222222222222222222222222222";
const paused: OwnerControlFlow = {
  owner, address: child, workflow: null,
  view: { state: "Paused", requestedCount: 0n, lastRequestedAt: 0n, destination: 0n, executor: zeroAddress },
  funding: { lasna: { chainId: 5318007, balance: undefined, reserves: 1n, debt: 0n } },
};
const operation: OwnerOperation = {
  owner, child, version: 1, key: "", attemptId: "", kind: "pause", chainId: 5318007, target: child,
  data: "0x", value: "0", state: "confirmed", nonce: 0,
};

describe("owner operation presentation", () => {
  it("explains an unavailable reserve read without offering resume", () => {
    const html = renderToStaticMarkup(<OwnerActionGroups options={ownerActionOptions(paused)} flow={paused}
      disabled={false} onSelect={() => {}} />);
    expect(html).toMatch(/aria-disabled="true"[^>]+aria-describedby="owner-action-reason-resume"/);
    expect(html).toContain("Resume requires verified fee funding and cleared debt.");
    expect(html).not.toContain("Re-enable pending executor");
  });

  it("keeps a confirmed receipt distinct from a stale workflow readback", () => {
    const stale = renderToStaticMarkup(<OwnerOperationSummary flow={paused} operation={operation} readOnly />);
    expect(stale).toContain("Transaction receipt verified.");
    expect(stale).not.toContain("Pause confirmed");
    const fresh = renderToStaticMarkup(<OwnerOperationSummary flow={paused} operation={operation} />);
    expect(fresh).toContain("Pause confirmed");
  });
});
