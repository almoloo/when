import { testnets } from "@/config/chains";
import { blockCatalog } from "@/lib/workflow/block-catalog";
import { changeDraftDestination, removeDraftPolicy } from "@/lib/workflow/draft-policies";
import type { DraftDiagnostic } from "@/lib/workflow/draft";
import type { DraftContent } from "@/lib/workflow/draft-schema";
import { LASNA_CHAIN_ID, MAX_POLICIES } from "@/lib/workflow/schema";
import { EditorField, fieldControl } from "./OperandField";

type Policy = DraftContent["policies"][number];
const button = "min-h-11 rounded-md border border-foreground/20 px-2 py-1.5 font-medium disabled:opacity-50";
const textFields = [
  ["token", "Token address"],
  ["decimals", "Token decimals"],
  ["target", "Fixed recipient"],
  ["maxPerRun", "Cap per run"],
  ["maxTotal", "Lifetime cap"],
] as const;

export function DestinationFields({ draft, diagnostics, disabled, onChange }: {
  draft: DraftContent;
  diagnostics: DraftDiagnostic[];
  disabled: boolean;
  onChange: (draft: DraftContent) => void;
}) {
  function addPolicy(kind: Policy["kind"]) {
    const policy = { kind, funding: null, token: null, decimals: null, target: null, maxPerRun: null, maxTotal: null };
    onChange({ ...draft, policies: [...draft.policies, policy] });
  }

  const origin = draft.trigger && (draft.trigger.kind === "scheduled" ? String(LASNA_CHAIN_ID) : draft.trigger.chainId);

  return (
    <fieldset disabled={disabled} className="space-y-3 rounded-xl border border-border bg-surface-raised p-4 text-sm">
      <legend className="px-1 font-semibold">Destination and spending</legend>
      <p className="text-xs text-muted-foreground">Choose where actions run and how tokens can be spent.</p>
      <EditorField label="Destination network">
        {(attributes) => <select {...attributes} className={fieldControl} value={draft.destinationChainId ?? ""}
          onChange={(event) => onChange(changeDraftDestination(draft, event.target.value || null))}>
          <option value="">No destination</option>
          {[testnets[84532], testnets[1301]].map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </select>}
      </EditorField>
      {draft.policies.length > 0 && <p className="text-xs text-foreground/70">Changing the network clears policy token and target addresses. Review the caps and amount units for the new network.</p>}
      {draft.policies.length === 0 && <p className="text-xs text-muted-foreground">No spending policies. Transfer and deposit actions require a matching policy.</p>}
      {draft.policies.map((policy, index) => {
        function change(next: Policy) {
          onChange({ ...draft, policies: draft.policies.map((current, position) => position === index ? next : current) });
        }

        const crossChainPayment = origin && draft.destinationChainId && origin !== draft.destinationChainId && policy.funding === "prefunded";
        return (
          <fieldset key={index} className="min-w-0 space-y-2 rounded-lg border border-foreground/15 p-3">
            <legend className="px-1 font-medium">Policy {index + 1} · {blockCatalog[policy.kind].label}</legend>
            <EditorField label="Funding mode" error={diagnostics.find(({ field }) => field === `policies.${index}.funding`)?.message}>
              {(attributes) => <select {...attributes} className={fieldControl} value={policy.funding ?? ""}
                onChange={(event) => {
                  const value = event.target.value;
                  change({ ...policy, funding: value === "allowance" || value === "prefunded" ? value : null });
                }}>
                <option value="">Choose funding…</option>
                <option value="allowance">Owner allowance on destination</option>
                <option value="prefunded">Tokens prefunded on destination</option>
              </select>}
            </EditorField>
            {crossChainPayment && <p className="text-xs text-foreground/70">The origin event triggers a payment from tokens already on the destination. Tokens stay on their own chains.</p>}
            <div className="grid gap-3">
              {textFields.map(([field, label]) => (
                <EditorField key={field} label={field === "target" && policy.kind === "deposit" ? "Vault address" : label}
                  error={diagnostics.find((entry) => entry.field === `policies.${index}.${field}`)?.message}>
                  {(attributes) => <input {...attributes} className={fieldControl} value={policy[field] ?? ""} spellCheck={false}
                    inputMode={field === "decimals" ? "numeric" : field.startsWith("max") ? "decimal" : undefined}
                    onChange={(event) => change({ ...policy, [field]: event.target.value || null })} />}
                </EditorField>
              ))}
            </div>
            <p className="text-xs text-foreground/70">Enter both caps in destination token units.</p>
            {policy.kind === "deposit" && <p className="text-xs text-foreground/70">Vault setup unverified. Deployment must check the destination vault, token and executor authorization.</p>}
            <button type="button" className={button} onClick={() => onChange(removeDraftPolicy(draft, index))}>Remove policy {index + 1}</button>
          </fieldset>
        );
      })}
      <div className="grid gap-2">
        <button type="button" className={`${button} w-full border-dashed`} disabled={draft.policies.length >= MAX_POLICIES}
          onClick={() => addPolicy("transfer")}>Add transfer policy</button>
        <button type="button" className={`${button} w-full border-dashed`} disabled={draft.policies.length >= MAX_POLICIES}
          onClick={() => addPolicy("deposit")}>Add vault policy</button>
      </div>
    </fieldset>
  );
}
