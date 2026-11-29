import { calculations, choiceIndex, comparisons, operandType, valueLabel, type DisplayOutput, type VisibleOutputs } from "@/lib/workflow/block-catalog";
import { simpleStepError } from "@/lib/workflow/draft";
import type { DraftStep } from "@/lib/workflow/draft-schema";
import { ValueKind } from "@/lib/workflow/schema";
import { binaryLeftKinds, binaryRightType } from "@/lib/workflow/validate";
import { EditorField, fieldControl, OperandField } from "./OperandField";

export function StepFields({ step, event, visible, onChange, disabled }: {
  step: DraftStep;
  event: readonly DisplayOutput[];
  visible: VisibleOutputs;
  onChange: (step: DraftStep) => void;
  disabled: boolean;
}) {
  const operandProps = { visible };
  let fields;
  switch (step.kind) {
    case "if":
      fields = <OperandField {...operandProps} label="Condition" kinds={[ValueKind.bool]} value={step.predicate}
        onChange={(predicate) => onChange({ ...step, predicate })} />;
      break;
    case "compare":
    case "calculate": {
      const operator = choiceIndex(step.operator);
      const operators = step.kind === "compare" ? comparisons : calculations;
      const left = operandType(step.left, visible);
      const expected = binaryRightType(step.kind, operator, left);
      const divisionByZero = step.kind === "calculate" && operator === 3
        && step.right?.source === "literal" && /^0+$/.test(step.right.value ?? "");
      fields = (
        <>
          <EditorField label="Operator">
            {(attributes) => (
              <select {...attributes} className={fieldControl} value={operator < operators.length ? operator : -1}
                onChange={(event) => onChange({ ...step, operator: event.target.value === "-1" ? null : event.target.value })}>
                <option value={-1}>Choose…</option>
                {operators.map((label, index) => <option key={label} value={index}>{label}</option>)}
              </select>
            )}
          </EditorField>
          <OperandField {...operandProps} label="Left value" kinds={binaryLeftKinds(step.kind, operator)} value={step.left}
            onChange={(left) => onChange({ ...step, left })} />
          <OperandField {...operandProps} label="Right value" expected={expected} value={step.right}
            error={divisionByZero ? "Choose a nonzero divisor" : undefined} onChange={(right) => onChange({ ...step, right })} />
        </>
      );
      break;
    }
    case "cooldown":
      fields = (
        <EditorField label="Wait between runs (seconds)" error={simpleStepError(step)}>
          {(attributes) => (
            <input {...attributes} className={fieldControl} inputMode="numeric" value={step.seconds ?? ""}
              onChange={(event) => onChange({ ...step, seconds: event.target.value || null })} />
          )}
        </EditorField>
      );
      break;
    case "getEventData": {
      const port = choiceIndex(step.port);
      const missing = step.port !== null && event[port]?.kind === undefined;
      fields = (
        <EditorField label="Event field" error={missing ? "Choose an available event field" : undefined}>
          {(attributes) => (
            <select {...attributes} className={fieldControl} value={step.port === null ? -1 : port}
              onChange={(change) => onChange({ ...step, port: change.target.value === "-1" ? null : change.target.value })}>
              <option value={-1}>Choose…</option>
              {missing && port !== -1 && <option value={port} disabled>Unavailable event field · Port {port}</option>}
              {event.map(({ label, kind }, index) => kind === undefined ? null : (
                <option key={index} value={index}>{label} ({valueLabel(kind)})</option>
              ))}
            </select>
          )}
        </EditorField>
      );
      break;
    }
    case "setVariable":
      fields = (
        <>
          <EditorField label="Variable name" error={simpleStepError(step)}>
            {(attributes) => (
              <input {...attributes} className={fieldControl} value={step.label ?? ""}
                onChange={(event) => onChange({ ...step, label: event.target.value || null })} />
            )}
          </EditorField>
          <OperandField {...operandProps} label="Value" value={step.value} onChange={(value) => onChange({ ...step, value })} />
        </>
      );
      break;
    default:
      return null;
  }

  return (
    <fieldset disabled={disabled} className="min-w-0 space-y-3 text-sm">
      <legend className="sr-only">Block settings</legend>
      {fields}
    </fieldset>
  );
}
