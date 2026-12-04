import { renderToStaticMarkup } from "react-dom/server";
import { isHex } from "viem";
import { describe, expect, it } from "vitest";
import golden from "../../../contracts/test/fixtures/workflow-v1.json";
import { blankDraft } from "../../lib/workflow/draft-schema";
import { draftFromWorkflow } from "../../lib/workflow/draft";
import { blockCatalog } from "../../lib/workflow/block-catalog";
import { decodeWorkflow } from "../../lib/workflow/codec";
import { Opcode } from "../../lib/workflow/schema";
import { WorkflowBlocks } from "./WorkflowBlocks";

const { config } = golden;
if (!isHex(config, { strict: true })) throw new Error("Expected the Workflow V1 fixture");
const workflow = decodeWorkflow(config);

describe("shared workflow block view", () => {
  it("catalogs every frozen opcode with the committed category counts", () => {
    expect(Object.keys(blockCatalog).sort()).toEqual(Object.keys(Opcode).sort());
    const counts = Object.values(blockCatalog).map(({ category }) => category);
    expect(counts.filter((value) => value === "Trigger")).toHaveLength(5);
    expect(counts.filter((value) => value === "Logic")).toHaveLength(3);
    expect(counts.filter((value) => value === "Data")).toHaveLength(3);
    expect(counts.filter((value) => value === "Action")).toHaveLength(4);
  });

  it("preserves the full read-only configuration across preview and deployed presentations", () => {
    const preview = renderToStaticMarkup(<WorkflowBlocks mode="preview" draft={draftFromWorkflow(workflow)} />);
    const deployed = renderToStaticMarkup(<WorkflowBlocks mode="deployed" workflow={workflow} />);

    for (const markup of [preview, deployed]) {
      expect([...markup.matchAll(/data-block-id="(\d+)"/g)].map((match) => Number(match[1]))).toEqual([9, 11, 15, 24, 25, 30, 31]);
      expect(markup).toMatch(/Then branch[\s\S]+data-block-id="24"[\s\S]+Otherwise branch[\s\S]+data-block-id="30"/);
      for (const value of ["Token Received · Amount", "Compare Values · Result", "Calculate · Result", "Token amount", "Boolean", "Per-run cap", "Below threshold"]) {
        expect(markup).toContain(value);
      }
      expect(markup).not.toMatch(/<button|<input|<select|draggable=/);
    }
    expect(deployed).toContain("Spending policy");
    expect(deployed).toContain("Policy 1");
    expect(deployed).toContain('aria-label="Block 9"');
    expect(preview).not.toContain('aria-label="Block 9"');
  });

  it("renders editor-style previews with read-only fields and branch references", () => {
    const markup = renderToStaticMarkup(<WorkflowBlocks mode="preview" presentation="editor" draft={draftFromWorkflow(workflow)} />);
    expect(markup).toContain("WHEN THIS HAPPENS");
    expect(markup).toContain("Available outputs");
    expect(markup).toContain("Block #11");
    expect(markup).toContain("Compare Values · Result");
    expect(markup).toMatch(/Then branch[\s\S]+Otherwise branch/);
    expect(markup).not.toMatch(/<button|<input|<select|draggable=/);
  });

  it("marks an output without compatible asset metadata unavailable in styled previews", () => {
    const draft = draftFromWorkflow(workflow);
    if (!draft.trigger || draft.trigger.kind !== "tokenReceived") throw new Error("Expected a token trigger");
    draft.trigger.token = null;
    draft.steps.unshift({ id: 99, kind: "compare", operator: "0", left: { source: "output", blockId: draft.trigger.id, port: 2 }, right: null });
    const markup = renderToStaticMarkup(<WorkflowBlocks mode="preview" presentation="editor" draft={draft} />);
    expect(markup).toContain("Unavailable output · Block 9, port 2");
  });

  it("shows an empty Otherwise branch in read-only previews", () => {
    const draft = draftFromWorkflow(workflow);
    const condition = draft.steps[1];
    if (condition.kind !== "if") throw new Error("Expected a conditional branch");
    condition.otherwise = [];
    const markup = renderToStaticMarkup(<WorkflowBlocks mode="preview" draft={draft} />);
    expect(markup).toMatch(/Otherwise<\/p><p[^>]*>No blocks yet\.<\/p>/);
  });

  it("lets the editor supply controls without changing order", () => {
    const markup = renderToStaticMarkup(
      <WorkflowBlocks
        mode="editor"
        draft={draftFromWorkflow(workflow)}
        renderControls={(block) => <button type="button">Edit {blockCatalog[block.kind].label}</button>}
      />,
    );
    expect(markup.match(/<button/g)).toHaveLength(7);
    expect(markup).toContain("Edit Create Alert");
    expect([...markup.matchAll(/data-block-id="(\d+)"/g)].map((match) => Number(match[1]))).toEqual([9, 11, 15, 24, 25, 30, 31]);
  });

  it("shows editor-only output metadata and highlights the selected move block", () => {
    const draft = draftFromWorkflow(workflow);
    const markup = renderToStaticMarkup(
      <WorkflowBlocks
        mode="editor"
        draft={draft}
        movingId={11}
        renderStepFields={() => <span>Editable settings</span>}
        renderInsertion={() => <button type="button">Add here</button>}
      />,
    );
    const preview = renderToStaticMarkup(<WorkflowBlocks mode="preview" draft={draft} />);
    expect(markup).toContain("WHEN THIS HAPPENS");
    expect(markup).toContain("Available outputs");
    expect(markup).toContain("Block #11");
    expect(markup).toMatch(/data-block-id="11"[^>]*ring-2 ring-ring/);
    expect(markup).toMatch(/Then branch[\s\S]+Otherwise branch/);
    expect(preview).not.toContain("WHEN THIS HAPPENS");
    expect(preview).not.toContain("Available outputs");
    expect(preview).not.toContain("Block #11");
  });

  it("shows incomplete drafts and keeps sibling outputs outside the visible scope", () => {
    const blank = renderToStaticMarkup(<WorkflowBlocks mode="editor" draft={blankDraft()} />);
    expect(blank).toContain("No trigger selected.");
    expect(blank).toContain("No blocks yet.");

    const draft = draftFromWorkflow(workflow);
    const condition = draft.steps[1];
    if (condition.kind !== "if") throw new Error("Expected a conditional branch");
    condition.otherwise = [
      { id: 30, kind: "alert", code: "7", message: "Notice", detail: { source: "output", blockId: 24, port: 0 } },
    ];
    const markup = renderToStaticMarkup(<WorkflowBlocks mode="editor" draft={draft} />);
    expect(markup).toContain("Unavailable output · Block 24, port 0");
  });
});
