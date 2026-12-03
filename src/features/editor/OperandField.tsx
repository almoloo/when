import { useId, type ReactNode } from "react";
import "./editor-fields.css";
import { testnets } from "../../config/chains";
import { availableOutputs, matchesOperandType, operandType, valueLabel, type VisibleOutputs } from "../../lib/workflow/block-catalog";
import { draftLiteralError } from "../../lib/workflow/draft";
import type { DraftOperand } from "../../lib/workflow/draft-schema";
import { ValueKind } from "../../lib/workflow/schema";
import type { ValueType } from "../../lib/workflow/validate";

export const fieldControl = `w-full min-w-0 min-h-11 rounded-md border border-border-strong bg-background px-3 py-2 editor-field-control`;
type Attributes = { id: string; "aria-invalid": boolean; "aria-describedby"?: string };

export function EditorField({ label, error, hint, children }: {
  label: string;
  error?: string;
  hint?: string;
  children: (attributes: Attributes) => ReactNode;
}) {
  const id = useId();
  return (
    <div className="min-w-0 space-y-1">
      <label htmlFor={id} className="block font-medium">{label}</label>
      {children({
        id,
        "aria-invalid": Boolean(error),
        "aria-describedby": [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(" ") || undefined,
      })}
      {error && <p id={`${id}-error`} className="text-xs text-destructive">{error}</p>}
      {hint && <p id={`${id}-hint`} className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

type Literal = Extract<DraftOperand, { source: "literal" }>;

const literalLabels: Record<number, string> = {
  [ValueKind.uint]: "Whole number",
  [ValueKind.address]: "20-byte address",
  [ValueKind.bool]: "Boolean value",
  [ValueKind.bytes32]: "32-byte hex value",
  [ValueKind.timestamp]: "Unix seconds",
  [ValueKind.basisPoints]: "Basis points (10,000 = 100%)",
  [ValueKind.amount]: "Exact decimal amount",
};

const blankAsset = { chainId: null, token: null, decimals: null };

function LiteralFields({ label, value, onChange, error }: {
  label: string;
  value: Literal;
  onChange: (value: Literal) => void;
  error?: string;
}) {
  const asset = value.asset ?? blankAsset;
  return (
    <div className="space-y-2 border-s border-foreground/15 ps-3">
      {value.kind === ValueKind.amount && (
        <div className="grid gap-2 sm:grid-cols-2">
          <EditorField label={`${label} token network`}>
            {(attributes) => (
              <select {...attributes} className={fieldControl} value={asset.chainId ?? ""}
                onChange={(event) => onChange({ ...value, asset: { ...asset, chainId: event.target.value || null } })}>
                <option value="">Choose…</option>
                {[testnets[84532], testnets[1301]].map((chain) => <option key={chain.id} value={chain.id}>{chain.name}</option>)}
              </select>
            )}
          </EditorField>
          <EditorField label={`${label} token address`}>
            {(attributes) => (
              <input {...attributes} className={fieldControl} value={asset.token ?? ""} spellCheck={false}
                onChange={(event) => onChange({ ...value, asset: { ...asset, token: event.target.value || null } })} />
            )}
          </EditorField>
          <EditorField label={`${label} token decimals`}>
            {(attributes) => (
              <input {...attributes} className={fieldControl} value={asset.decimals ?? ""} inputMode="numeric"
                onChange={(event) => onChange({ ...value, asset: { ...asset, decimals: event.target.value || null } })} />
            )}
          </EditorField>
        </div>
      )}
      <EditorField label={`${label} · ${literalLabels[value.kind]}`} error={error ?? draftLiteralError(value)}>
        {(attributes) => value.kind === ValueKind.bool ? (
          <select {...attributes} className={fieldControl} value={value.value ?? ""}
            onChange={(event) => onChange({ ...value, value: event.target.value || null })}>
            <option value="">Choose…</option>
            <option value="true">True</option>
            <option value="false">False</option>
          </select>
        ) : (
          <input {...attributes} className={fieldControl} value={value.value ?? ""} spellCheck={false}
            inputMode={value.kind === ValueKind.amount ? "decimal" : [ValueKind.uint, ValueKind.basisPoints, ValueKind.timestamp].some((kind) => kind === value.kind) ? "numeric" : undefined}
            onChange={(event) => onChange({ ...value, value: event.target.value || null })} />
        )}
      </EditorField>
    </div>
  );
}

export function OperandField({ label, value, visible, kinds, expected, onChange, error }: {
  label: string;
  value: DraftOperand | null;
  visible: VisibleOutputs;
  kinds?: readonly number[];
  expected?: ValueType;
  onChange: (value: DraftOperand | null) => void;
  error?: string;
}) {
  const literals = Object.values(ValueKind).filter((kind) => (!kinds || kinds.includes(kind)) && (!expected || expected.kind === kind));
  const outputs = availableOutputs(visible, kinds, expected).map(({ blockId, port, output }) => ({
    value: `output:${blockId}:${port}`, reference: { source: "output" as const, blockId, port },
    label: `${output.source} · ${output.label} (${valueLabel(output.kind)}, block ${blockId})`,
  }));
  const selection = value?.source === "literal" ? `literal:${value.kind}`
    : value?.source === "output" ? `output:${value.blockId}:${value.port}` : "";
  const selectedOutput = value?.source === "output" ? visible.get(value.blockId)?.[value.port] : undefined;
  const asset = selectedOutput?.asset;
  const invalidOutput = value?.source === "output" && !outputs.some((option) => option.value === selection);
  const invalidLiteral = value?.source === "literal" && !literals.some((kind) => kind === value.kind);
  const wrongUnits = value?.source === "literal" && expected?.asset && !matchesOperandType(operandType(value, visible), kinds, expected);

  return (
    <div className="min-w-0 space-y-2">
      <EditorField label={label} error={invalidOutput ? "Choose an available output with compatible type and units" : invalidLiteral ? "Choose a compatible literal type" : undefined}>
        {(attributes) => (
          <select {...attributes} className={`${fieldControl} ${value?.source === "output" && !invalidOutput ? "border-value bg-value-tint text-value" : ""}`} value={selection} onChange={(event) => {
            const selected = event.target.value;
            const output = outputs.find((option) => option.value === selected);
            if (output) return onChange(output.reference);
            const kind = literals.find((literal) => `literal:${literal}` === selected);
            if (!kind) return onChange(null);
            const asset = expected?.asset;
            onChange({
              source: "literal", kind, value: null,
              ...(kind === ValueKind.amount && { asset: asset ? {
                chainId: String(asset.chainId), token: asset.token, decimals: String(asset.decimals),
              } : blankAsset }),
            });
          }}>
            <option value="">Choose a value…</option>
            {invalidOutput && <option value={selection} disabled>Unavailable output · Block {value.blockId}, port {value.port}</option>}
            {invalidLiteral && <option value={selection} disabled>{valueLabel(value.kind)} (incompatible)</option>}
            {outputs.length > 0 && <optgroup label="Earlier outputs">
              {outputs.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </optgroup>}
            <optgroup label="Literal values">
              {literals.map((kind) => <option key={kind} value={`literal:${kind}`}>{valueLabel(kind)}</option>)}
            </optgroup>
          </select>
        )}
      </EditorField>
      {outputs.length === 0 && !value && <p className="text-xs text-muted-foreground">No compatible earlier outputs are available in this scope. Choose a permitted literal value.</p>}
      {selectedOutput && !invalidOutput && value?.source === "output" && <p className="break-words text-xs text-value">{selectedOutput.source} · {selectedOutput.label} · Block #{value.blockId} · {valueLabel(selectedOutput.kind)}</p>}
      {asset && <p className="wrap-break-word text-xs text-foreground/70">
        {Object.values(testnets).find((chain) => chain.id === asset.chainId)?.name} · {asset.token} · {asset.decimals} decimals
      </p>}
      {value?.source === "literal" &&
        <LiteralFields label={label} value={value} onChange={onChange} error={error ?? (wrongUnits ? "Token network, address and decimals must match the other value" : undefined)} />}
    </div>
  );
}
