import { describe, expect, it } from "vitest";
import { blankDraft } from "../../lib/workflow/draft-schema";
import { diagnosticLabel } from "./diagnostic-label";

describe("diagnostic labels", () => {
  it("identifies trigger, policy and nested asset fields", () => {
    const draft = blankDraft();
    draft.trigger = { id: 1, kind: "tokenReceived", chainId: null, token: null, account: null, decimals: null };
    draft.policies = [{ kind: "deposit", funding: null, token: null, decimals: null, target: null, maxPerRun: null, maxTotal: null }];
    expect(diagnosticLabel("account", draft, 1)).toBe("Recipient address");
    expect(diagnosticLabel("policies.0.target", draft)).toBe("Vault address");
    expect(diagnosticLabel("right.asset.decimals", draft, 2)).toBe("Right value token decimals");
    expect(diagnosticLabel("fields.2.kind", draft, 1)).toBe("Event field 3");
    expect(diagnosticLabel("unrecognized", draft)).toBeUndefined();
  });
});
