"use client";

import { DragDropProvider, DragOverlay, PointerSensor } from "@dnd-kit/react";
import { useEffect, useRef, useState } from "react";
import { WorkflowBlocks } from "@/components/blocks/WorkflowBlocks";
import { blockCatalog } from "@/lib/workflow/block-catalog";
import { addStep, moveStep, removeEventField, removeStep, replaceTrigger, updateStep, stepKinds, triggerKinds, type BlockPosition, type StructureError } from "@/lib/workflow/draft-structure";
import type { DraftContent, DraftStep } from "@/lib/workflow/draft-schema";
import type { DraftDiagnostic } from "@/lib/workflow/draft";
import { ActionFields } from "./ActionFields";
import { DestinationFields } from "./DestinationFields";
import { StepFields } from "./StepFields";
import { TriggerFields } from "./TriggerFields";
import { DragHandle, DropGap, type DragData } from "./PointerSorting";

const actionStyle = "rounded-md border border-foreground/20 px-2 py-1 text-xs font-medium enabled:hover:bg-foreground/5 disabled:opacity-50";
const selectStyle = "max-w-full rounded-md border border-foreground/20 bg-background px-2 py-1.5 text-sm";
const errors: Record<StructureError, string> = {
  missing: "This block is no longer in the draft.",
  position: "That position is unavailable.",
  limit: "This draft has reached the block limit.",
  depth: "This position would exceed the conditional nesting limit.",
  id: "A new block ID could not be allocated.",
};
const pointerSensors = [PointerSensor];
const categories = ["Logic", "Data", "Action"] as const;
type Picker = { position: BlockPosition; label: string };

function positionKey(position: BlockPosition) {
  return position.parentId === null ? `root-${position.index}` : `${position.parentId}-${position.branch}-${position.index}`;
}

function BlockPicker({ picker, onPick, onCancel }: {
  picker: Picker;
  onPick: (kind: DraftStep["kind"]) => void;
  onCancel: () => void;
}) {
  const select = useRef<HTMLSelectElement>(null);
  useEffect(() => { select.current?.focus(); }, []);

  return (
    <div className="flex flex-wrap items-center gap-2 py-2">
      <select
        ref={select}
        className={selectStyle}
        aria-label={`Choose a block ${picker.label}`}
        value=""
        onChange={(event) => {
          const kind = stepKinds.find((value) => value === event.target.value);
          if (kind) onPick(kind);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") onCancel();
        }}
      >
        <option value="">Choose a block</option>
        {categories.map((category) => (
          <optgroup key={category} label={category}>
            {stepKinds.filter((kind) => blockCatalog[kind].category === category).map((kind) => (
              <option key={kind} value={kind}>{blockCatalog[kind].label}</option>
            ))}
          </optgroup>
        ))}
      </select>
      <button className={actionStyle} type="button" onClick={onCancel}>Cancel</button>
    </div>
  );
}

export function EditorStructure({ draft, diagnostics, onChange, disabled = false }: {
  draft: DraftContent;
  diagnostics: DraftDiagnostic[];
  onChange: (draft: DraftContent) => void;
  disabled?: boolean;
}) {
  const [picker, setPicker] = useState<Picker | null>(null);
  const [moving, setMoving] = useState<number | null>(null);
  const [dragging, setDragging] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const root = useRef<HTMLDivElement>(null);

  function focus(selector: string, fallback?: string) {
    const previous = document.activeElement;
    requestAnimationFrame(() => {
      if (document.activeElement !== previous && document.activeElement !== document.body) return;
      const primary = root.current?.querySelector<HTMLElement>(selector);
      const secondary = fallback && root.current?.querySelector<HTMLElement>(fallback);
      (primary || secondary || null)?.focus();
    });
  }

  function apply(result: ReturnType<typeof moveStep>) {
    if (!result.ok) {
      setMessage(errors[result.reason]);
      return false;
    }
    setMessage("");
    if (result.value !== draft) onChange(result.value);
    return true;
  }

  function cancelPicker() {
    if (picker) focus(`[data-add-position="${positionKey(picker.position)}"]`);
    setPicker(null);
  }

  function cancelMove() {
    if (moving !== null) focus(`[data-move-block="${moving}"]`);
    setMoving(null);
  }

  const controlsDisabled = disabled || moving !== null || dragging !== null;

  return (
    <DragDropProvider<DragData>
      sensors={pointerSensors}
      onDragStart={({ operation }) => {
        const id = operation.source?.id;
        if (typeof id === "number") {
          setMessage("");
          setDragging(id);
        }
      }}
      onDragEnd={({ canceled, operation }) => {
        setDragging(null);
        const id = operation.source?.id;
        const position = operation.target?.data.position;
        if (!canceled && !disabled && typeof id === "number" && position) {
          apply(moveStep(draft, id, position));
        }
      }}
    >
      <div ref={root} className="space-y-2" onKeyDown={(event) => {
        if (event.key === "Escape" && moving !== null) cancelMove();
      }}>
        {moving !== null && (
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm">Choose a position for this block.</p>
            <button type="button" data-cancel-move className={actionStyle} onClick={cancelMove}>Cancel move</button>
          </div>
        )}
        <p role="status" className={message ? "text-sm text-foreground/80" : "sr-only"}>{message}</p>
        <DestinationFields draft={draft} diagnostics={diagnostics} disabled={controlsDisabled} onChange={onChange} />
        <WorkflowBlocks
          mode="editor"
          draft={draft}
          triggerControl={(
            <select
              aria-label="Trigger type"
              value={draft.trigger?.kind ?? ""}
              className={selectStyle}
              disabled={controlsDisabled}
              onChange={(event) => {
                const kind = triggerKinds.find((value) => value === event.target.value);
                if (kind && apply(replaceTrigger(draft, kind))) focus('[aria-label="Trigger type"]');
              }}
            >
              <option value="" disabled>Choose a trigger</option>
              {triggerKinds.map((kind) => <option key={kind} value={kind}>{blockCatalog[kind].label}</option>)}
            </select>
          )}
          triggerFields={draft.trigger && (
            <TriggerFields
              trigger={draft.trigger}
              destinationChainId={draft.destinationChainId}
              disabled={controlsDisabled}
              onChange={(trigger) => onChange({ ...draft, trigger })}
              onRemoveEventField={(index) => apply(removeEventField(draft, index))}
            />
          )}
          renderStepFields={(step, event, visible) => {
            const onChange = (replacement: DraftStep) => apply(updateStep(draft, replacement));
            if (step.kind === "transfer" || step.kind === "deposit" || step.kind === "alert" || step.kind === "pause") {
              return <ActionFields step={step} draft={draft} visible={visible} disabled={controlsDisabled}
                diagnostics={diagnostics} onChange={onChange} />;
            }
            return (
              <StepFields
                step={step}
                event={event}
                visible={visible}
                disabled={controlsDisabled}
                onChange={onChange}
              />
            );
          }}
          renderControls={(block) => (
            <div className="flex flex-wrap items-center gap-2">
              <DragHandle
                id={block.id}
                label={blockCatalog[block.kind].label}
                disabled={disabled || moving !== null || picker !== null}
              />
              <button
                type="button"
                data-move-block={block.id}
                aria-label={`Move ${blockCatalog[block.kind].label}`}
                className={actionStyle}
                disabled={controlsDisabled}
                onClick={() => {
                  setPicker(null);
                  setMessage("");
                  setMoving(block.id);
                  focus("[data-move-target]:enabled", "[data-cancel-move]");
                }}
              >
                Move
              </button>
              <button
                type="button"
                aria-label={`Remove ${blockCatalog[block.kind].label}`}
                className={actionStyle}
                disabled={controlsDisabled}
                onClick={() => {
                  if (apply(removeStep(draft, block.id))) {
                    setPicker(null);
                    focus("[data-add-position]:enabled");
                  }
                }}
              >
                Remove
              </button>
            </div>
          )}
          renderInsertion={(position, label) => {
            const key = positionKey(position);
            if (moving !== null) {
              const result = moveStep(draft, moving, position);
              const isValid = result.ok && result.value !== draft;
              return (
                <button
                  type="button"
                  data-move-target={key}
                  className={`my-1 ${actionStyle}`}
                  aria-label={`Move block ${label}`}
                  disabled={!isValid || disabled}
                  onClick={() => {
                    if (apply(result)) cancelMove();
                  }}
                >
                  Move here
                </button>
              );
            }
            if (picker && positionKey(picker.position) === key) {
              return (
                <BlockPicker
                  picker={picker}
                  onCancel={cancelPicker}
                  onPick={(kind) => {
                    if (apply(addStep(draft, kind, position))) cancelPicker();
                  }}
                />
              );
            }
            const drop = dragging === null ? null : moveStep(draft, dragging, position);
            const invalid = drop !== null && (!drop.ok || drop.value === draft);
            return (
              <DropGap id={key} position={position} dragging={dragging !== null} disabled={disabled || invalid}>
                <button
                  type="button"
                  data-add-position={key}
                  aria-label={`Add block ${label}`}
                  className={`my-1 ${actionStyle}`}
                  disabled={controlsDisabled}
                  onClick={() => {
                    setMessage("");
                    setPicker({ position, label });
                  }}
                >
                  + Add block
                </button>
              </DropGap>
            );
          }}
        />
      </div>
      <DragOverlay dropAnimation={null}>
        {(source) => (
          <span aria-hidden="true" className="pointer-events-none rounded-lg border border-foreground/20 bg-background px-3 py-2 text-sm font-medium shadow-sm">
            {source.data.label}
          </span>
        )}
      </DragOverlay>
    </DragDropProvider>
  );
}
