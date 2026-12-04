import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { PermissionState } from "./permission-reads";
import { SpendingPolicies } from "./SpendingPolicies";

type Verified = Extract<PermissionState, { state: "verified" }>;
const executor = "0x1111111111111111111111111111111111111111";
const cap = 10n ** 40n;
const remaining = cap * 7n / 10n;
const entry: Verified["policies"][number] = {
  policy: { kind: "transfer", funding: "allowance", token: executor, target: executor, decimals: 6,
    maxPerRun: "25", maxTotal: cap.toString() },
  remaining, funds: 0n, decimalsVerified: true,
};

function markup(policy: Verified["policies"][number]) {
  const verified: Verified = { state: "verified", chainId: 84532, executor, enabled: true, oneShot: false, policies: [policy], fees: undefined };
  return renderToStaticMarkup(<SpendingPolicies verified={verified} knownEmpty={false} loading={false} />);
}

describe("remaining policy budget", () => {
  it("shows a verified zero allowance independently of a large nonzero remaining budget", () => {
    const html = markup(entry);
    expect(html).toContain("width:70%");
    expect(html).toMatch(/Owner-to-executor token allowance<\/dt><dd[^>]*>0 tokens<\/dd>/);
  });

  it("shows unverified quantities in base units without presenting a budget bar", () => {
    const html = markup({ ...entry, decimalsVerified: false });
    expect(html).toContain(`${remaining} / ${cap} base units`);
    expect(html).not.toContain("width:");
    expect(html).toContain("Token decimals could not be verified");
  });

  it("omits a bar for missing balances or a nonpositive denominator", () => {
    expect(markup({ ...entry, remaining: undefined })).not.toContain("width:");
    expect(markup({ ...entry, policy: { ...entry.policy, maxTotal: "0" }, remaining: 0n })).not.toContain("width:");
  });
});
