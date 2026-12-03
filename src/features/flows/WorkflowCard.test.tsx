import { renderToStaticMarkup } from "react-dom/server";
import { zeroAddress } from "viem";
import { describe, expect, it } from "vitest";

import { WorkflowCard } from "./WorkflowCard";

const address = "0x0000000000000000000000000000000000001234";
const index = 2n ** 80n;
const funding = { destination: { state: "unbound" } } as const;
const view = { state: "Active" as const, destination: 84532n, requestedCount: index, lastRequestedAt: 1796221920n, executor: zeroAddress };

describe("My Flows workflow card", () => {
  it("uses the indexed detail route, an exact request count and a UTC date", () => {
    const html = renderToStaticMarkup(<WorkflowCard row={{ address, index, view, funding }} />);
    expect(html).toContain(`href="/flows/5318007/${address}?index=${index}"`);
    expect(html).toContain(`aria-label="View flow ${address}"`);
    expect(html).toContain(`>${index}</dd>`);
    expect(html).toMatch(/datetime="2026-12-02T14:32:00\.000Z"/i);
    expect(html).toContain("UTC");
  });

  it.each([0n, 8_640_000_000_001n])("keeps unavailable timestamps out of Date formatting (%s seconds)", (lastRequestedAt) => {
    const html = renderToStaticMarkup(<WorkflowCard row={{ address, index, view: { ...view, lastRequestedAt }, funding }} />);
    expect(html).toContain("Unavailable");
    expect(html).not.toContain("<time");
  });

  it("keeps details reachable after a summary failure only when the address was read", () => {
    const partial = renderToStaticMarkup(<WorkflowCard row={{ address, index, view: null, funding: null }} />);
    const unreadable = renderToStaticMarkup(<WorkflowCard row={{ address: undefined, index, view: null, funding: null }} />);
    expect(partial).toContain(`?index=${index}`);
    expect(partial).not.toContain("Callback requests");
    expect(unreadable).toContain(`Registry entry #${index}`);
    expect(unreadable).not.toContain("<a ");
  });

  it("distinguishes local execution from an unsupported destination", () => {
    const local = renderToStaticMarkup(<WorkflowCard row={{ address, index, view: { ...view, destination: 0n }, funding }} />);
    const unsupported = renderToStaticMarkup(<WorkflowCard row={{ address, index, view: { ...view, destination: index }, funding }} />);
    expect(local).toContain("Local execution");
    expect(unsupported).toContain(`Unsupported chain (${index})`);
  });
});
