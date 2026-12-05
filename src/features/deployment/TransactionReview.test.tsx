import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { nativeTransactionFact, TransactionReview } from "./TransactionReview";

const factory = "0x2222222222222222222222222222222222222222";
const props = {
  operation: "Create pending workflow",
  facts: [
    { label: "Transaction target", value: factory, monospace: true },
    { label: "Funding beneficiary", value: "New workflow" },
    nativeTransactionFact("Native value", 60000000000000000n, "lREACT"),
    nativeTransactionFact("Estimated gas cost", 3000000000000000n, "lREACT"),
  ],
  hint: "Check the creation receipt.",
  description: "Review the factory call.",
  onConfirm: vi.fn(),
};

describe("transaction review", () => {
  it.each(["review", "checking", "awaiting-wallet"] as const)("preserves the reviewed facts in %s", (phase) => {
    const markup = renderToStaticMarkup(<TransactionReview {...props} phase={phase} />);
    expect(markup).toContain(factory);
    expect(markup).toContain("New workflow");
    expect(markup).toContain("0.06 lREACT");
    expect(markup).toContain("60000000000000000 base units");
    expect(markup).toContain("0.003 lREACT");
  });

  it("announces the wallet wait and disables further confirmation", () => {
    const markup = renderToStaticMarkup(<TransactionReview {...props} phase="awaiting-wallet" />);
    expect(markup).toContain('role="status"');
    expect(markup).toContain("Awaiting wallet…");
    expect(markup).toContain('disabled=""');
  });
});
