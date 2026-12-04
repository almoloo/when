import { Zap, GitBranch, Braces, ArrowRightLeft } from "lucide-react";
import type { ReactNode } from "react";
import {
  blockCatalog, stepOutputs, triggerOutputs, valueLabel, availableOutputs, operandType, choiceIndex, draftAsset,
  type BlockOutput, type DisplayOutput, type DraftBlock, type VisibleOutputs,
} from "../../lib/workflow/block-catalog";
import { binaryLeftKinds, binaryRightType } from "../../lib/workflow/validate";
import { ValueKind } from "../../lib/workflow/schema";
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
  movingId?: number;
};
type WorkflowBlocksProps =
  | ({ mode: "editor"; draft: DraftContent } & EditorSlots)
  | { mode: "preview"; draft: DraftContent; presentation?: "editor" }
  | { mode: "deployed"; workflow: Workflow };

const categoryStyle = {
  Trigger: "bg-trigger-tint text-trigger",
  Logic: "bg-condition-tint text-condition",
  Data: "bg-value-tint text-value",
  Action: "bg-action-tint text-action",
};

function FieldValue({ value, visible, invalid, deployed }: {
  value: Field["value"]; visible: VisibleOutputs; invalid?: boolean; deployed?: boolean;
}) {
  if (value === null || value === "") return <span className="text-foreground/65">Required</span>;
  if (typeof value === "string") {
    return deployed && /^(?:0x[0-9a-f]+|[0-9]+(?:\.[0-9]+)?)$/i.test(value)
      ? <span className="font-mono tabular-nums">{value}</span> : value;
  }

  if (value.source === "output") {
    const output = visible.get(value.blockId)?.[value.port];
    const label = output && !invalid ? `${output.source} · ${output.label}` : `Unavailable output · Block ${value.blockId}, port ${value.port}`;
    const kind = output && !invalid && valueLabel(output.kind);
    return (
      <span
        title={`Block ${value.blockId}, port ${value.port}`}
        className={deployed
          ? "inline-flex max-w-full flex-wrap gap-x-2 rounded-md bg-value-tint px-2 py-1 text-start text-value"
          : "inline-flex max-w-full flex-wrap gap-x-2 rounded-lg border border-foreground/15 bg-foreground/5 px-2 py-1"}
      >
        <span>{deployed && output && !invalid && <span className="font-mono">#{value.blockId} · </span>}{label}</span>
        {kind && <span className="font-normal text-foreground/65">{kind}</span>}
      </span>
    );
  }

  return (
    <>
      {value.value ? deployed && value.kind !== ValueKind.bool
        ? <span className="font-mono tabular-nums">{value.value}</span> : value.value
        : <span className="text-foreground/65">Required</span>}
      <span className="ml-2 text-foreground/65">{valueLabel(value.kind)}</span>
      {value.asset && (
        <span className="block text-xs text-foreground/65">
          {[chainName(value.asset.chainId), value.asset.token].filter(Boolean).join(" · ")}
        </span>
      )}
    </>
  );
}

function BlockCard({ block, draft, event, visible, controls, editableFields, children, editor, moving, styledPreview, deployed }: {
  block: DraftBlock;
  draft: DraftContent;
  event: readonly DisplayOutput[];
  visible: VisibleOutputs;
  controls?: ReactNode;
  editableFields?: ReactNode;
  children?: ReactNode;
  editor?: boolean;
  moving?: boolean;
  styledPreview?: boolean;
  deployed?: boolean;
}) {
  const { label, category } = blockCatalog[block.kind];
  const fields = blockFields(block, draft, event);
  const Icon = { Trigger: Zap, Logic: GitBranch, Data: Braces, Action: ArrowRightLeft }[category];
  function invalidReference(label: string, value: Field["value"]) {
    if (!value || typeof value === "string" || value.source !== "output") return false;
    let kinds: readonly number[] | undefined;
    let expected;
    if (block.kind === "if" && label === "Condition") kinds = [ValueKind.bool];
    if (block.kind === "compare" || block.kind === "calculate") {
      const operator = choiceIndex(block.operator);
      if (label === "Left value") kinds = binaryLeftKinds(block.kind, operator);
      if (label === "Right value") expected = binaryRightType(block.kind, operator, operandType(block.left, visible));
    }
    if ((block.kind === "transfer" || block.kind === "deposit") && label === "Amount") {
      kinds = [ValueKind.amount];
      const policy = draft.policies[choiceIndex(block.policy)];
      const asset = policy?.kind === block.kind ? draftAsset({ ...policy, chainId: draft.destinationChainId }) : undefined;
      if (asset) expected = { kind: ValueKind.amount, asset };
    }
    return !availableOutputs(visible, kinds, expected).some((item) => item.blockId === value.blockId && item.port === value.port);
  }
  const styled = editor || styledPreview;
  const Heading = deployed ? "h3" : "h2";
  const policyIndex = deployed && (block.kind === "transfer" || block.kind === "deposit") ? choiceIndex(block.policy) : -1;
  const outputs = styled ? (category === "Trigger" ? event : stepOutputs(block as DraftStep, event, visible)) : [];
  return (
    <article data-block-id={block.id} className={`min-w-0 rounded-xl border bg-card ${styled ? "overflow-hidden" : deployed ? "space-y-3 p-2 min-[380px]:p-3 sm:p-4" : "space-y-3 p-3 sm:p-4"} ${moving ? "border-ring ring-2 ring-ring" : "border-border"}`}>
      <header className={`flex flex-wrap items-center justify-between gap-3 ${styled ? "border-b border-border p-4 sm:p-5" : deployed ? "border-b border-border pb-3" : ""}`}>
        <div className={deployed ? "flex min-w-0 items-center gap-2 sm:gap-3" : "flex min-w-0 items-center gap-3"}>
          {(styled || deployed) && <span className={`flex ${deployed ? "size-7 min-[380px]:size-8 sm:size-10" : "size-12"} shrink-0 items-center justify-center rounded-lg ${categoryStyle[category]}`}><Icon size={deployed ? 18 : 22} aria-hidden="true" /></span>}
          <div className={deployed ? "min-w-0 wrap-anywhere" : undefined}>
            <span className={`text-xs font-semibold uppercase tracking-wide ${styled || deployed ? categoryStyle[category].split(" ").filter((part) => part.startsWith("text-")).join(" ") : categoryStyle[category]}`}>{category}</span>
            <Heading className="font-semibold sm:text-lg">{label}</Heading>
            {styled && <span className="font-mono text-xs text-muted-foreground">Block #{block.id}</span>}
          </div>
        </div>
        {deployed && <span className="ms-auto font-mono text-xs text-muted-foreground" aria-label={`Block ${block.id}`}>#{block.id}</span>}
        {controls}
      </header>
      <div className={styled ? "space-y-4 p-4 sm:p-5" : deployed ? "space-y-3" : ""}>
        {editableFields ?? <dl className={styledPreview ? "grid min-w-0 gap-4 text-sm" : deployed ? "grid min-w-0 gap-3 text-sm" : "grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,2fr)] items-baseline gap-x-3 gap-y-2 text-sm"}>
          {(policyIndex >= 0 ? [{ label: "Spending policy", value: `Policy ${policyIndex + 1}` }, ...fields] : fields).map(({ label, value }) => (
            <div className={styledPreview ? "min-w-0 space-y-1"
              : deployed ? "grid min-w-0 gap-x-3 gap-y-1 min-[380px]:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] min-[380px]:items-baseline" : "contents"} key={label}>
              <dt className="wrap-break-word text-foreground/70">{label}</dt>
              <dd className={styledPreview ? "min-h-11 min-w-0 content-center rounded-md border border-border-strong bg-background px-3 py-2 wrap-break-word font-medium"
                : deployed ? "min-w-0 wrap-anywhere min-[380px]:text-end" : "min-w-0 wrap-break-word font-medium"}>
                <FieldValue value={value} visible={visible} invalid={(styledPreview || deployed) && invalidReference(label, value)} deployed={deployed} />
              </dd>
            </div>
          ))}
        </dl>}
        {children}
      </div>
      {styled && outputs.length > 0 && <div className="flex flex-wrap items-center gap-2 border-t border-border px-4 py-3 sm:px-5"><p className="text-xs text-muted-foreground">Available outputs</p>{outputs.map((output, index) => <span key={index} className="rounded-md bg-value-tint px-2 py-1 text-xs text-value">{output.label}{output.kind !== undefined && ` · ${valueLabel(output.kind)}`}</span>)}</div>}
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
  movingId?: number;
  styledPreview?: boolean;
  deployed?: boolean;
};

function register(block: DraftBlock, outputs: DisplayOutput[], visible: Map<number, readonly BlockOutput[]>) {
  if (outputs.length === 0) return;
  const source = sourceLabel(block);
  visible.set(block.id, outputs.map((output) => ({ ...output, source })));
}

function StepList({
  steps, draft, event, visible, renderControls, renderInsertion, renderStepFields, movingId, styledPreview, deployed, label, branch,
}: BlockContext & { steps: DraftStep[]; label: string; branch: BlockBranch }) {
  if (steps.length === 0 && !renderInsertion) return <p className="text-sm text-foreground/65">No blocks yet.</p>;

  const scope = new Map(visible);
  return (
    <ol role="list" aria-label={label} className={renderInsertion || deployed ? "space-y-0" : "space-y-2"}>
      {steps.length === 0 && branch.parentId !== null && <li className="text-sm text-muted-foreground">No blocks yet.</li>}
      {steps.map((block, index) => {
        // Both branches inherit earlier outputs. Their own outputs stay inside each branch.
        const earlier = new Map(scope);
        register(block, stepOutputs(block, event, earlier), scope);
        const shared = { draft, event, visible: earlier, renderControls, renderInsertion, renderStepFields, movingId, styledPreview, deployed };
        return (
          <li key={block.id}>
            {deployed && (index > 0 || branch.parentId === null) && <div aria-hidden="true" className="mx-auto h-4 w-px bg-border-strong" />}
            {styledPreview && index > 0 && <div aria-hidden="true" className="mx-auto my-1 h-6 w-px bg-foreground/20" />}
            {renderInsertion?.({ ...branch, index }, `before ${blockCatalog[block.kind].label} in ${label}`)}
            <BlockCard block={block} draft={draft} event={event} visible={earlier} controls={renderControls?.(block)}
              editableFields={renderStepFields?.(block, event, earlier)} editor={Boolean(renderStepFields)} styledPreview={styledPreview} deployed={deployed} moving={movingId === block.id}>
              {block.kind === "if" && (
                <div className={deployed ? "space-y-3 rounded-lg border border-condition/25 p-1.5 min-[380px]:p-2 sm:p-3" : "space-y-3 border-s border-foreground/15 ps-2 sm:ps-3"}>
                  <div className="space-y-2">
                    <p className={deployed ? "text-sm font-medium text-condition" : "text-sm font-semibold"}>Then</p>
                    <StepList {...shared} steps={block.then} label="Then branch" branch={{ parentId: block.id, branch: "then" }} />
                  </div>
                  <div className={deployed ? "space-y-2 border-t border-border pt-3" : "space-y-2"}>
                      <p className={deployed ? "text-sm font-medium text-condition" : "text-sm font-semibold"}>Otherwise</p>
                      <StepList
                        {...shared} steps={block.otherwise} label="Otherwise branch"
                        branch={{ parentId: block.id, branch: "otherwise" }}
                      />
                  </div>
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
  const deployed = props.mode === "deployed";
  const draft = deployed ? draftFromWorkflow(props.workflow) : props.draft;
  const { renderControls, renderInsertion, triggerControl, triggerFields, renderStepFields, movingId } = props.mode === "editor" ? props : {};
  const styledPreview = props.mode === "preview" && props.presentation === "editor";
  const event = triggerOutputs(draft.trigger);
  const visible = new Map<number, readonly BlockOutput[]>();
  if (draft.trigger) register(draft.trigger, event, visible);
  return (
    <section aria-label="Workflow blocks" className={deployed ? "min-w-0 rounded-xl border border-border bg-background p-2 sm:p-4" : "space-y-3"}>
      {(props.mode === "editor" || styledPreview) && <p className="text-xs font-semibold tracking-wider text-trigger">●  WHEN THIS HAPPENS</p>}
      {draft.trigger ? (
        <BlockCard
          block={draft.trigger}
          draft={draft}
          event={event}
          visible={visible}
          editableFields={triggerFields}
          controls={triggerControl ?? renderControls?.(draft.trigger)}
          editor={props.mode === "editor"}
          styledPreview={styledPreview}
          deployed={deployed}
        />
      ) : (
        <div className="flex min-h-56 flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-trigger/50 bg-trigger/5 p-6 text-center text-sm text-foreground/70">
          {props.mode === "editor" && <span className="rounded-xl bg-trigger/10 p-4 text-trigger"><Zap size={24} aria-hidden="true" /></span>}
          <div className="space-y-2"><p className="text-lg font-semibold text-foreground">No trigger selected.</p>{props.mode === "editor" && <p>Choose the event or schedule that starts your automation.</p>}</div>
          {triggerControl}
        </div>
      )}
      {(props.mode === "editor" || styledPreview) && <p className="pt-3 text-xs font-semibold tracking-wider text-muted-foreground">THEN DO THIS</p>}
      {props.mode === "editor" && draft.steps.length === 0 && <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">Add logic, data or actions to define what happens after your trigger.</p>}
      <StepList
        draft={draft}
        steps={draft.steps}
        event={event}
        visible={visible}
        renderControls={renderControls}
        renderInsertion={renderInsertion}
        renderStepFields={renderStepFields}
        movingId={movingId}
        styledPreview={styledPreview}
        deployed={deployed}
        label="Workflow steps"
        branch={{ parentId: null }}
      />
      {props.mode === "editor" && <p className="text-center text-xs text-muted-foreground">End of flow</p>}
    </section>
  );
}
