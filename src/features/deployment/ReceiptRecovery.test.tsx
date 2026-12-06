import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { testnets } from "../../config/chains";
import { ReceiptRecovery } from "./ReceiptRecovery";
import { recoveryHash } from "./receipt-recovery";

const savedHash = `0x${"ab".repeat(32)}` as const;
const verify = vi.fn();

describe("deployment receipt recovery", () => {
  it("prefills the whole saved hash and links to the operation chain", () => {
    const markup = renderToStaticMarkup(<ReceiptRecovery operation="Deploy executor" chainId={1301}
      savedHash={savedHash} onVerify={verify} />);
    expect(markup).toContain(`value="${savedHash}"`);
    expect(markup).toContain(`${testnets[1301].explorer}/tx/${savedHash}`);
    expect(markup).toContain("Transaction submitted");
    expect(markup).not.toContain("Use wallet hash");
    expect(markup).not.toContain(testnets[5318007].explorer);
    expect(verify).not.toHaveBeenCalled();
  });

  it("shows creation hash recovery without an explorer link for an unknown submission", () => {
    const markup = renderToStaticMarkup(<ReceiptRecovery operation="Create pending workflow" chainId={5318007}
      creation onVerify={verify} />);
    expect(markup).toContain("Submission status unknown");
    expect(markup).toContain("Check creation receipt");
    expect(markup).not.toContain("/tx/");
  });

  it("allows receipt recovery while the wallet request is pending", () => {
    const markup = renderToStaticMarkup(<ReceiptRecovery operation="Deploy executor" chainId={1301}
      awaitingWallet onVerify={verify} />);
    expect(markup).toContain("Awaiting wallet…");
    expect(markup).toContain("Transaction or replacement hash");
    expect(markup).toContain("Check transaction receipt");
    expect(markup).not.toContain("Use wallet hash");
    expect(markup).not.toContain('disabled=""');
  });

  it("normalizes full replacement hashes and rejects partial or malformed input", () => {
    expect(recoveryHash(` ${savedHash.toUpperCase()} \n`)).toBe(savedHash);
    expect(recoveryHash("0x4ec9…b20a")).toBeUndefined();
    expect(recoveryHash("0x" + "z".repeat(64))).toBeUndefined();
  });
});
