import { renderToStaticMarkup } from "react-dom/server";
import { zeroHash } from "viem";
import { describe, expect, it } from "vitest";

import { ActivationOutcome } from "./ActivationOutcome";

const child = "0x3333333333333333333333333333333333333333";

describe("verified activation outcome", () => {
  it.each([true, false])("links to the deployed workflow with subscription evidence %s", (subscriptionReceipt) => {
    const markup = renderToStaticMarkup(<ActivationOutcome child={child} registryIndex="3" chainId={5318007}
      destination={1301} hash={zeroHash} subscriptionReceipt={subscriptionReceipt} />);
    expect(markup).toContain(`href="/flows/5318007/${child}?index=3"`);
    expect(markup).toContain(`/tx/${zeroHash}`);
    expect(markup).toContain("Lifecycle at verification");
    expect(markup.includes("Subscription unverified")).toBe(!subscriptionReceipt);
    expect(markup.includes("Current filter status is unavailable")).toBe(subscriptionReceipt);
  });
});
