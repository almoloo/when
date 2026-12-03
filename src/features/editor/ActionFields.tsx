import { testnets } from "@/config/chains";
import { blockCatalog, choiceIndex, draftAsset, type VisibleOutputs } from "@/lib/workflow/block-catalog";
import type { DraftDiagnostic } from "@/lib/workflow/draft";
import type { DraftContent, DraftStep } from "@/lib/workflow/draft-schema";
import { ValueKind } from "@/lib/workflow/schema";
import { EditorField, OperandField, fieldControl } from "./OperandField";

export function ActionFields({ step, draft, visible, disabled, diagnostics, onChange }: {
  step: Extract<DraftStep, { kind: "transfer" | "deposit" | "alert" | "pause" }>;
  draft: DraftContent;
  visible: VisibleOutputs;
  disabled: boolean;
  diagnostics: DraftDiagnostic[];
  onChange: (step: DraftStep) => void;
}) {
  function error(field: string) {
    return diagnostics.find((entry) => entry.blockId === step.id && entry.field === field)?.message;
  }

  if (step.kind === "pause") {
    return <p className={draft.steps.at(-1)?.id === step.id ? "text-foreground/70" : "text-destructive"}>
      {draft.steps.at(-1)?.id === step.id
        ? "Ends this workflow after the current run."
        : "Move Pause to the final position outside any If or Otherwise branch."}
    </p>;
  }

  if (step.kind === "alert") {
    return (
      <fieldset disabled={disabled} className="space-y-2">
        <div className="grid gap-2 sm:grid-cols-2">
          <EditorField label="Alert code" error={error("code")}>
            {(attributes) => <input {...attributes} className={fieldControl} inputMode="numeric" value={step.code ?? ""}
              onChange={(event) => onChange({ ...step, code: event.target.value || null })} />}
          </EditorField>
          <EditorField label="Alert message" error={error("message")}>
            {(attributes) => <input {...attributes} className={fieldControl} value={step.message ?? ""}
              onChange={(event) => onChange({ ...step, message: event.target.value || null })} />}
          </EditorField>
        </div>
        <p className="text-xs text-foreground/70">Use a whole-number code up to 4,294,967,295 and a message up to 32 UTF-8 bytes.</p>
        <OperandField label="Alert detail (optional)" value={step.detail} visible={visible}
          error={error("detail")} onChange={(detail) => onChange({ ...step, detail })} />
        <p className="text-xs text-foreground/70">Records an alert on the destination chain.</p>
      </fieldset>
    );
  }

  const selected = choiceIndex(step.policy);
  const policy = draft.policies[selected];
  const matches = policy?.kind === step.kind;
  const asset = matches ? draftAsset({ ...policy, chainId: draft.destinationChainId }) : undefined;
  const chain = Object.values(testnets).find(({ id }) => id === choiceIndex(draft.destinationChainId));

  return (
    <fieldset disabled={disabled} className="space-y-2">
      <EditorField label="Spending policy" error={!matches ? `Choose a ${blockCatalog[step.kind].label} policy in Destination and spending.` : undefined}>
        {(attributes) => (
          <select {...attributes} className={fieldControl} value={matches ? selected : ""}
            onChange={(event) => onChange({ ...step, policy: event.target.value || null })}>
            <option value="">Choose a policy…</option>
            {draft.policies.map((policy, index) => policy.kind === step.kind &&
              <option key={index} value={index}>Policy {index + 1} {policy.target ? `· ${policy.target}` : ""}</option>)}
          </select>
        )}
      </EditorField>
      {!matches && <a className="inline-block text-xs text-trigger underline" href="#destination-settings" onClick={() => document.getElementById("destination-settings")?.focus()}>Go to Destination and spending</a>}
      <p className="wrap-break-word text-xs text-foreground/70">
        {asset ? `Amount on ${chain?.name} · ${asset.token} · ${asset.decimals} decimals`
          : "Set the destination network, token address and decimals to match amount units."}
      </p>
      {(asset || step.amount) &&
        <OperandField label="Destination amount" value={step.amount} visible={visible} kinds={[ValueKind.amount]}
          expected={asset && { kind: ValueKind.amount, asset }} error={error("amount")} onChange={(amount) => onChange({ ...step, amount })} />}
    </fieldset>
  );
}
