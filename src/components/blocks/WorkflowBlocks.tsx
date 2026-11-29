import type { ReactNode } from "react";
import {
  blockCatalog, stepOutputs, triggerOutputs, valueLabel,
  type BlockOutput, type DisplayOutput, type DraftBlock, type VisibleOutputs,
} from "../../lib/workflow/block-catalog";
import { draftFromWorkflow } from "../../lib/workflow/draft";
import type { DraftContent, DraftStep } from "../../lib/workflow/draft-schema";
import type { Workflow } from "../../lib/workflow/schema";
import type { BlockBranch, BlockPosition } from "../../lib/workflow/draft-structure";
import { blockFields, chainName, sourceLabel, type Field } from "./block-fields";

type RenderControls = (block: DraftBlock) => ReactNode;
type RenderInsertion = (position: BlockPosition, label: string) => ReactNode;
type RenderStepFields = (step: DraftStep, event: readonly DisplayOutput[], visible: VisibleOutputs) => ReactNode;
type EditorSlots = {
  renderStepFields?: RenderStepFields;
  renderControls?: RenderControls;
  renderInsertion?: RenderInsertion;
  triggerControl?: ReactNode;
  triggerFields?: ReactNode;
};
type WorkflowBlocksProps =
  | ({ mode: "editor"; draft: DraftContent } & EditorSlots)
  | { mode: "preview"; draft: DraftContent }
  | { mode: "deployed"; workflow: Workflow };

const categoryStyle = {
  Trigger: "bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-200",
  Logic: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
  Data: "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200",
  Action: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
};

function FieldValue({ value, visible }: { value: Field["value"]; visible: VisibleOutputs }) {
  if (value === null || value === "") return <span className="text-foreground/65">Required</span>;
  if (typeof value === "string") return value;

  if (value.source === "output") {
    const output = visible.get(value.blockId)?.[value.port];
    const label = output ? `${output.source} · ${output.label}` : `Unavailable output · Block ${value.blockId}, port ${value.port}`;
    const kind = output && valueLabel(output.kind);
    return (
      <span
        title={`Block ${value.blockId}, port ${value.port}`}
        className="inline-flex max-w-full flex-wrap gap-x-2 rounded-lg border border-foreground/15 bg-foreground/5 px-2 py-1"
      >
        <span>{label}</span>
        {kind && <span className="font-normal text-foreground/65">{kind}</span>}
      </span>
    );
  }

  return (
    <>
      {value.value || <span className="text-foreground/65">Required</span>}
      <span className="ml-2 text-foreground/65">{valueLabel(value.kind)}</span>
      {value.asset && (
        <span className="block text-xs text-foreground/65">
          {[chainName(value.asset.chainId), value.asset.token].filter(Boolean).join(" · ")}
        </span>
      )}
    </>
  );
}

function BlockCard({ block, draft, event, visible, controls, editableFields, children }: {
  block: DraftBlock;
  draft: DraftContent;
  event: readonly DisplayOutput[];
  visible: VisibleOutputs;
  controls?: ReactNode;
  editableFields?: ReactNode;
  children?: ReactNode;
}) {
  const { label, category } = blockCatalog[block.kind];
  const fields = blockFields(block, draft, event);
  return (
    <article data-block-id={block.id} className="min-w-0 space-y-3 rounded-xl border border-foreground/15 bg-background p-3 sm:p-4">
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${categoryStyle[category]}`}>{category}</span>
          <h2 className="font-semibold">{label}</h2>
        </div>
        {controls}
      </header>
      {editableFields ?? <dl className="grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,2fr)] items-baseline gap-x-3 gap-y-2 text-sm">
        {fields.map(({ label, value }) => (
          <div className="contents" key={label}>
            <dt className="wrap-break-word text-foreground/70">{label}</dt>
            <dd className="min-w-0 wrap-break-word font-medium"><FieldValue value={value} visible={visible} /></dd>
          </div>
        ))}
      </dl>}
      {children}
    </article>
  );
}

type BlockContext = {
  draft: DraftContent;
  event: readonly DisplayOutput[];
  visible: VisibleOutputs;
  renderControls?: RenderControls;
  renderInsertion?: RenderInsertion;
  renderStepFields?: RenderStepFields;
};

function register(block: DraftBlock, outputs: DisplayOutput[], visible: Map<number, readonly BlockOutput[]>) {
  if (outputs.length === 0) return;
  const source = sourceLabel(block);
  visible.set(block.id, outputs.map((output) => ({ ...output, source })));
}

function StepList({
  steps, draft, event, visible, renderControls, renderInsertion, renderStepFields, label, branch,
}: BlockContext & { steps: DraftStep[]; label: string; branch: BlockBranch }) {
  if (steps.length === 0 && !renderInsertion) return <p className="text-sm text-foreground/65">No blocks yet.</p>;

  const scope = new Map(visible);
  return (
    <ol role="list" aria-label={label} className="space-y-2">
      {steps.map((block, index) => {
        // Both branches inherit earlier outputs. Their own outputs stay inside each branch.
        const earlier = new Map(scope);
        register(block, stepOutputs(block, event, earlier), scope);
        const shared = { draft, event, visible: earlier, renderControls, renderInsertion, renderStepFields };
        return (
          <li key={block.id}>
            {renderInsertion?.({ ...branch, index }, `before ${blockCatalog[block.kind].label} in ${label}`)}
            <BlockCard block={block} draft={draft} event={event} visible={earlier} controls={renderControls?.(block)}
              editableFields={renderStepFields?.(block, event, earlier)}>
              {block.kind === "if" && (
                <div className="space-y-3 border-s border-foreground/15 ps-2 sm:ps-3">
                  <div className="space-y-2">
                    <p className="text-sm font-semibold">Then</p>
                    <StepList {...shared} steps={block.then} label="Then branch" branch={{ parentId: block.id, branch: "then" }} />
                  </div>
                  {(block.otherwise.length > 0 || renderInsertion) && (
                    <div className="space-y-2">
                      <p className="text-sm font-semibold">Otherwise</p>
                      <StepList
                        {...shared} steps={block.otherwise} label="Otherwise branch"
                        branch={{ parentId: block.id, branch: "otherwise" }}
                      />
                    </div>
                  )}
                </div>
              )}
            </BlockCard>
          </li>
        );
      })}
      {renderInsertion && <li>{renderInsertion({ ...branch, index: steps.length }, `at the end of ${label}`)}</li>}
    </ol>
  );
}

export function WorkflowBlocks(props: WorkflowBlocksProps) {
  const draft = props.mode === "deployed" ? draftFromWorkflow(props.workflow) : props.draft;
  const { renderControls, renderInsertion, triggerControl, triggerFields, renderStepFields } = props.mode === "editor" ? props : {};
  const event = triggerOutputs(draft.trigger);
  const visible = new Map<number, readonly BlockOutput[]>();
  if (draft.trigger) register(draft.trigger, event, visible);
  return (
    <section aria-label="Workflow blocks" className="space-y-3">
      {draft.trigger ? (
        <BlockCard
          block={draft.trigger}
          draft={draft}
          event={event}
          visible={visible}
          editableFields={triggerFields}
          controls={triggerControl ?? renderControls?.(draft.trigger)}
        />
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-foreground/20 p-4 text-sm text-foreground/70">
          <p>No trigger selected.</p>
          {triggerControl}
        </div>
      )}
      <StepList
        draft={draft}
        steps={draft.steps}
        event={event}
        visible={visible}
        renderControls={renderControls}
        renderInsertion={renderInsertion}
        renderStepFields={renderStepFields}
        label="Workflow steps"
        branch={{ parentId: null }}
      />
    </section>
  );
}
