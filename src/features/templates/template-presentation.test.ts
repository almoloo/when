import { describe, expect, it } from "vitest";
import { templateCatalog } from "./template-catalog";
import { getTemplatePresentation } from "./template-presentation";

describe("template presentation", () => {
  it("derives trigger, nested actions and network relationships from each draft", () => {
    const expected = [
      ["Token Received", "Deposit to Vault", "Base Sepolia"],
      ["Token Sent", "Create Alert", "Base Sepolia"],
      ["Token Received", "Transfer Token", "Base Sepolia → Unichain Sepolia"],
      ["Token Approval", "Create Alert", "Base Sepolia"],
      ["Token Received", "Transfer Token", "Base Sepolia"],
      ["Scheduled Trigger", "Transfer Token", "Reactive Lasna → Base Sepolia"],
      ["Token Received", "Transfer Token ×2", "Base Sepolia"],
      ["Contract Event", "Transfer Token · Pause", "Base Sepolia"],
    ];
    expect(templateCatalog).toHaveLength(expected.length);
    templateCatalog.forEach((template, index) => {
      const presentation = getTemplatePresentation(template.id, template.draft);
      expect([presentation.when, presentation.does, presentation.networks]).toEqual(expected[index]);
    });
  });

  it("renders new catalog IDs with a generic category", () => {
    const presentation = getTemplatePresentation("new-template", templateCatalog[0].draft);
    expect(presentation.category).toBe("Workflow");
    expect(presentation.does).toBe("Deposit to Vault");
  });
});
