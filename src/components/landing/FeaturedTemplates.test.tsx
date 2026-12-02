import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { priorityTemplates } from "../../features/templates/priority-templates";
import type { DraftStep } from "../../lib/workflow/draft-schema";
import { FeaturedTemplates } from "./FeaturedTemplates";

function shape(steps: readonly DraftStep[]): unknown[] {
  return steps.map((step) => step.kind === "if"
    ? { kind: step.kind, then: shape(step.then), otherwise: shape(step.otherwise) }
    : step.kind);
}

describe("featured template previews", () => {
  it("keeps the abbreviated block order and branch labels consistent with the source drafts", () => {
    expect(priorityTemplates.map(({ id, draft }) => ({
      id,
      trigger: draft.trigger?.kind,
      steps: shape(draft.steps),
    }))).toEqual([
      {
        id: "automatic-savings",
        trigger: "tokenReceived",
        steps: ["getEventData", "calculate", "deposit"],
      },
      {
        id: "large-transaction-monitor",
        trigger: "tokenSent",
        steps: ["getEventData", "compare", { kind: "if", then: ["cooldown", "alert"], otherwise: [] }],
      },
      {
        id: "cross-chain-payment",
        trigger: "tokenReceived",
        steps: ["getEventData", "compare", { kind: "if", then: ["transfer"], otherwise: [] }],
      },
    ]);

    const markup = renderToStaticMarkup(createElement(FeaturedTemplates));
    const cards = markup.match(/<article\b[\s\S]*?<\/article>/g);
    expect(cards).toHaveLength(3);
    expect(cards?.[0].match(/Steps omitted/g)).toHaveLength(1);
    expect(cards?.[0]).not.toContain("If conditions match");
    expect(cards?.[0]).toContain("Calculate");
    expect(cards?.[0]).toContain("Deposit to Vault");
    expect(cards?.[1].match(/Steps omitted/g)).toHaveLength(2);
    expect(cards?.[1]).toContain("If conditions match");
    expect(cards?.[1]).toContain("Create Alert");
    expect(cards?.[2].match(/Steps omitted/g)).toHaveLength(2);
    expect(cards?.[2]).toContain("If conditions match");
    expect(cards?.[2]).toContain("Transfer Token");
  });
});
