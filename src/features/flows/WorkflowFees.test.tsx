import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { WorkflowFees } from "./WorkflowFees";

describe("My Flows workflow fees", () => {
  it("shows depletion independently for each network with two known zeros", () => {
    const html = renderToStaticMarkup(<WorkflowFees funding={{
      lasna: { balance: 0n, reserves: 0n, debt: 1n },
      destination: { state: "bound", chainId: 1301, enabled: false, fees: { balance: 0n, reserves: 0n, debt: 0n } },
    }} />);
    expect(html).toContain("Lasna: out of fee funds.");
    expect(html).toContain("Unichain Sepolia: out of fee funds.");
    expect(html).toContain("Debt: 0.000000000000000001 lREACT");
    expect(html).toContain("Executor disabled");
  });

  it("distinguishes partial fee data from depletion and absent permission from disabled", () => {
    const html = renderToStaticMarkup(<WorkflowFees funding={{
      lasna: { balance: undefined, reserves: 0n, debt: undefined },
      destination: { state: "bound", chainId: 84532 },
    }} />);
    expect(html).toContain("0 lREACT");
    expect(html).toContain(">Unavailable</dd>");
    expect(html).toContain("Debt unavailable");
    expect(html).toContain("Fee data unavailable");
    expect(html).toContain("Executor permission unavailable");
    expect(html).not.toMatch(/out of fee funds|Executor disabled|Executor enabled/);
  });

  it.each(["local", "unbound"] as const)("shows Lasna fees alone when the destination is %s", (state) => {
    const html = renderToStaticMarkup(<WorkflowFees funding={{ destination: { state } }} />);
    expect(html.match(/Fee data unavailable/g)).toHaveLength(1);
    expect(html).not.toMatch(/Executor|Sepolia|out of fee funds/);
  });
});
