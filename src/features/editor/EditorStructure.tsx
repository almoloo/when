"use client";

import { DragDropProvider, DragOverlay, PointerSensor } from "@dnd-kit/react";
import { useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Search, X, Sparkles, GitBranch, Braces, ArrowRight, Zap, Trash2 } from "lucide-react";
import { WorkflowBlocks } from "@/components/blocks/WorkflowBlocks";
import { blockCatalog } from "@/lib/workflow/block-catalog";
import { addStep, moveStep, removeEventField, removeStep, replaceTrigger, updateStep, stepKinds, triggerKinds, type BlockPosition, type StructureError } from "@/lib/workflow/draft-structure";
import type { DraftContent, DraftStep } from "@/lib/workflow/draft-schema";
import type { DraftDiagnostic } from "@/lib/workflow/draft";
import { MAX_BLOCKS } from "@/lib/workflow/schema";
import { ActionFields } from "./ActionFields";
import { DestinationFields } from "./DestinationFields";
import { StepFields } from "./StepFields";
import { TriggerFields } from "./TriggerFields";
import { DragHandle, DropGap, type DragData } from "./PointerSorting";

const actionStyle = "min-h-11 rounded-md border border-foreground/20 px-2 py-1 text-xs font-medium enabled:hover:bg-foreground/5 disabled:opacity-50";
const errors: Record<StructureError, string> = {
  missing: "This block is no longer in the draft.",
  position: "That position is unavailable.",
  limit: "This draft has reached the block limit.",
  depth: "This position would exceed the conditional nesting limit.",
  id: "A new block ID could not be allocated.",
};
const pointerSensors = [PointerSensor];
const categories = ["Logic", "Data", "Action"] as const;
const descriptions: Record<string, string> = {
  tokenReceived: "Start when a matching token transfer arrives.", tokenSent: "Start when a matching token transfer is sent.",
  tokenApproval: "React to a matching token approval event.", scheduled: "Check a configured schedule on Lasna.",
  contractEvent: "React to a supported event from a configured contract.", if: "Choose between two paths based on a condition.",
  compare: "Compare two compatible values.", cooldown: "Limit how often a flow can run.",
  getEventData: "Read a value from the triggering event.", calculate: "Perform a calculation using values.",
  setVariable: "Keep a value for the current execution.", transfer: "Transfer tokens under a spending policy.",
  deposit: "Deposit tokens into a configured vault.", alert: "Record an alert on-chain.", pause: "End the workflow after the current run.",
};
type Picker = { position: BlockPosition; label: string };

function positionKey(position: BlockPosition) {
  return position.parentId === null ? `root-${position.index}` : `${position.parentId}-${position.branch}-${position.index}`;
}

function BlockPicker({ trigger, error, onPick, onCancel }: {
  trigger?: boolean;
  error?: string;
  onPick: (kind: string) => void;
  onCancel: () => void;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("All");
  const choices = trigger ? triggerKinds : stepKinds;
  const matches = choices.filter((kind) => {
    const item = blockCatalog[kind];
    return (trigger || category === "All" || item.category === category) && `${item.label} ${descriptions[kind]}`.toLowerCase().includes(query.toLowerCase());
  });
  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open) onCancel(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[70] bg-black/70" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-[71] flex max-h-[85dvh] w-[calc(100%-2rem)] max-w-[560px] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 rounded-2xl border border-border bg-surface-raised p-5 shadow-xl">
          <div className="flex items-start justify-between gap-3"><div><Dialog.Title className="text-xl font-semibold">{trigger ? "Choose a trigger" : "Choose a block"}</Dialog.Title><Dialog.Description className="mt-1 text-sm text-muted-foreground">{trigger ? "What should start your flow?" : "What should happen next in your flow?"}</Dialog.Description></div><Dialog.Close aria-label="Close picker" className="flex size-11 items-center justify-center rounded-md focus-visible:outline-2 focus-visible:outline-ring"><X size={20} /></Dialog.Close></div>
          <label className="flex min-h-11 items-center gap-2 rounded-lg border border-border-strong px-3 focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-surface-raised"><Search size={18} aria-hidden="true" /><span className="sr-only">Search blocks</span><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search blocks..." className="w-full bg-transparent outline-none" /></label>
          {!trigger && <div className="flex flex-wrap gap-2">{["All", ...categories].map((item) => <button key={item} type="button" aria-pressed={category === item} onClick={() => setCategory(item)} className="min-h-11 rounded-lg border border-border px-3 text-sm aria-pressed:bg-secondary">{item}</button>)}</div>}
          <div className="min-h-0 space-y-5 overflow-y-auto">{matches.length ? (trigger ? ["Trigger"] : categories).map((group) => {
            const groupItems = matches.filter((kind) => blockCatalog[kind].category === group);
            if (!groupItems.length) return null;
            const Icon = group === "Logic" ? GitBranch : group === "Data" ? Braces : group === "Action" ? ArrowRight : Zap;
            const color = group === "Logic" ? "text-warning bg-warning/10" : group === "Data" ? "text-value bg-value-tint" : group === "Action" ? "text-action bg-action/10" : "text-trigger bg-trigger/10";
            return <section key={group} className="space-y-2"><h3 className={`text-xs font-semibold uppercase tracking-wider ${color.split(" ")[0]}`}>{group}</h3>{groupItems.map((kind) => <button key={kind} type="button" onClick={() => onPick(kind)} className="flex min-h-11 w-full items-center gap-3 rounded-lg border border-border bg-card p-3 text-left hover:border-ring focus-visible:outline-2 focus-visible:outline-ring"><span className={`flex size-11 shrink-0 items-center justify-center rounded-lg ${color}`}><Icon size={20} aria-hidden="true" /></span><span className="min-w-0 flex-1"><span className="block font-semibold">{blockCatalog[kind].label}</span><span className="text-xs text-muted-foreground">{descriptions[kind]}</span></span><span aria-hidden="true" className="text-xl text-muted-foreground">+</span></button>)}</section>;
          }) : <p className="py-4 text-sm text-muted-foreground">No matching blocks.</p>}</div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Dialog.Close className="min-h-11 self-end rounded-lg border border-input px-4 text-sm">Cancel</Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function EditorStructure({ draft, diagnostics, onChange, disabled = false }: {
  draft: DraftContent;
  diagnostics: DraftDiagnostic[];
  onChange: (draft: DraftContent) => void;
  disabled?: boolean;
}) {
  const [triggerPicker, setTriggerPicker] = useState(false);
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
  const countSteps = (steps: DraftStep[]): number => steps.reduce((count, step) =>
    count + 1 + (step.kind === "if" ? countSteps(step.then) + countSteps(step.otherwise) : 0), 0);
  const blockCount = countSteps(draft.steps) + (draft.trigger ? 1 : 0);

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
      <div ref={root} className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_360px]" onKeyDown={(event) => {
        if (event.key === "Escape" && moving !== null) cancelMove();
      }}>
        <div className="min-w-0 space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-xl font-semibold">Workflow</h2><p className="text-sm text-muted-foreground">Build your flow from top to bottom.</p><a className="text-sm text-trigger underline lg:hidden" href="#destination-settings" onClick={() => document.getElementById("destination-settings")?.focus()}>Destination and spending</a></div><span className="font-mono text-xs text-muted-foreground">{blockCount} / {MAX_BLOCKS} blocks</span></div>
        <div className="rounded-2xl border border-border bg-background p-3 sm:p-4">
        {moving !== null && (
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm">Choose a position for this block.</p>
            <button type="button" data-cancel-move className={actionStyle} onClick={cancelMove}>Cancel move</button>
          </div>
        )}
        <p role="status" className={message ? "text-sm text-foreground/80" : "sr-only"}>{message}</p>
        <WorkflowBlocks
          mode="editor"
          movingId={moving ?? undefined}
          draft={draft}
          triggerControl={(
            <button type="button" aria-label="Trigger type" className={draft.trigger ? actionStyle : `${actionStyle} border-trigger/50 bg-trigger/10 px-4 text-trigger`} disabled={controlsDisabled} onClick={() => { setMessage(""); setTriggerPicker(true); }}>{draft.trigger ? "Change" : "Choose a trigger"}</button>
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
                disabled={disabled || moving !== null || picker !== null || (dragging !== null && dragging !== block.id)}
                onMove={() => {
                  setPicker(null);
                  setMessage("");
                  setMoving(block.id);
                  focus("[data-move-target]:enabled", "[data-cancel-move]");
                }}
              />
              <button
                type="button"
                aria-label={`Remove ${blockCatalog[block.kind].label}`}
                title={`Remove ${blockCatalog[block.kind].label}`}
                className="inline-flex size-11 items-center justify-center rounded-md text-muted-foreground hover:bg-foreground/5 focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50"
                disabled={controlsDisabled}
                onClick={() => {
                  if (apply(removeStep(draft, block.id))) {
                    setPicker(null);
                    focus("[data-add-position]:enabled");
                  }
                }}
              >
                <Trash2 size={19} aria-hidden="true" />
              </button>
            </div>
          )}
          renderInsertion={(position, label) => {
            const key = positionKey(position);
            if (moving !== null) {
              const result = moveStep(draft, moving, position);
              const isValid = result.ok && result.value !== draft;
              const reason = !result.ok ? errors[result.reason] : !isValid ? "This is the current position." : undefined;
              return (
                <div className="my-2">
                  <button
                    type="button"
                    data-move-target={key}
                    className={`w-full border-dashed ${isValid ? "border-ring bg-accent text-accent-foreground" : "border-border text-muted-foreground"} ${actionStyle}`}
                    aria-label={`Move block ${label}`}
                    aria-describedby={reason ? `move-reason-${key}` : undefined}
                    disabled={!isValid || disabled}
                    onClick={() => {
                      if (apply(result)) cancelMove();
                    }}
                  >
                    Move here
                  </button>
                  {reason && <p id={`move-reason-${key}`} className="mt-1 text-xs text-muted-foreground">{reason}</p>}
                </div>
              );
            }
            if (picker && positionKey(picker.position) === key) {
              return (
                <BlockPicker
                  error={message}
                  onCancel={cancelPicker}
                  onPick={(kind) => {
                    const selected = stepKinds.find((item) => item === kind);
                    if (selected && apply(addStep(draft, selected, position))) cancelPicker();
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
                  className={label.startsWith("before ")
                    ? "flex size-11 items-center justify-center rounded-full border border-border bg-surface-raised text-lg text-muted-foreground hover:border-ring focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50"
                    : `border-dashed px-4 text-muted-foreground ${actionStyle}`}
                  disabled={controlsDisabled}
                  onClick={() => {
                    setMessage("");
                    setPicker({ position, label });
                  }}
                >
                  {label.startsWith("before ") ? <span aria-hidden="true">+</span> : "+ Add block"}
                </button>
              </DropGap>
            );
          }}
        />
        </div></div>
        <aside className="space-y-4">
          <section className="space-y-4 rounded-xl border border-border bg-accent p-5 text-sm"><h2 className="flex items-center gap-2 text-lg font-semibold"><Sparkles size={18} className="text-trigger" aria-hidden="true" />Build your flow</h2><p className="leading-relaxed text-muted-foreground">Every automation starts with a trigger, followed by blocks that define what happens next.</p><ol className="space-y-4">{[
            [draft.trigger ? "Configure the trigger" : "Choose a trigger", draft.trigger ? "Set the event details and required values." : "Decide what starts your flow."],
            [draft.trigger ? "Review the blocks" : "Add blocks", draft.trigger ? "Choose compatible outputs and complete action fields." : "Define what happens when the event matches."],
            [draft.trigger ? "Review before deploying" : "Review your flow", draft.trigger ? "Check destination, permissions and local validation." : "Complete configuration and preview."],
          ].map(([title, detail], index) => <li key={title} className="flex gap-3"><span className="flex size-9 shrink-0 items-center justify-center rounded-md border border-border font-mono text-xs text-muted-foreground">0{index + 1}</span><div><p className="font-semibold">{title}</p><p className="mt-1 text-xs leading-relaxed text-muted-foreground">{detail}</p></div></li>)}</ol><p className="border-t border-border pt-4 text-xs text-muted-foreground">You can build and edit without connecting a wallet.</p></section>
          <div id="destination-settings" tabIndex={-1} className="scroll-mt-32"><DestinationFields draft={draft} diagnostics={diagnostics} disabled={controlsDisabled} onChange={onChange} /></div>
          <section className="rounded-xl border border-border bg-surface-raised p-4 text-sm"><h2 className="font-semibold">Testnet workspace</h2><p className="mt-2 text-xs text-muted-foreground">Drafts stay in this browser. Funding and on-chain readiness are checked during deployment.</p></section>
        </aside>
      </div>
      {triggerPicker && <BlockPicker trigger error={message} onCancel={() => { setTriggerPicker(false); focus('[aria-label="Trigger type"]'); }} onPick={(kind) => { const selected = triggerKinds.find((item) => item === kind); if (selected && apply(replaceTrigger(draft, selected))) { setTriggerPicker(false); focus('[aria-label="Trigger type"]'); } }} />}
      <DragOverlay dropAnimation={null}>
        {(source) => (
          <span aria-hidden="true" className="pointer-events-none inline-flex w-max max-w-[min(16rem,80vw)] items-center rounded-lg border border-foreground/20 bg-background px-3 py-2 text-sm font-medium shadow-sm">
            <span className="truncate">{source.data.label}</span>
          </span>
        )}
      </DragOverlay>
    </DragDropProvider>
  );
}
