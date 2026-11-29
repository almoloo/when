import { blockCatalog, choiceIndex } from "./block-catalog";
import type { DraftContent, DraftOperand, DraftStep, DraftTrigger } from "./draft-schema";
import { MAX_BLOCKS, MAX_DEPTH, Opcode } from "./schema";

type TriggerKind = DraftTrigger["kind"];
type StepKind = DraftStep["kind"];
export type BlockBranch = { parentId: null } | { parentId: number; branch: "then" | "otherwise" };
export type BlockPosition = BlockBranch & { index: number };

const blockKinds = Object.keys(Opcode).filter((kind): kind is keyof typeof Opcode => Object.hasOwn(Opcode, kind));
export const triggerKinds = blockKinds.filter((kind): kind is TriggerKind => blockCatalog[kind].category === "Trigger");
export const stepKinds = blockKinds.filter((kind): kind is StepKind => blockCatalog[kind].category !== "Trigger");

export type StructureError = "missing" | "position" | "limit" | "depth" | "id";
type Result<T> = { ok: true; value: T } | { ok: false; reason: StructureError };

const root: BlockBranch = { parentId: null };
const rejected = (reason: StructureError): Result<never> => ({ ok: false, reason });

const tokenEvent = { chainId: null, token: null, decimals: null, account: null };

function newTrigger(kind: TriggerKind, id: number): DraftTrigger {
  switch (kind) {
    case "tokenReceived": return { id, kind, ...tokenEvent };
    case "tokenSent": return { id, kind, ...tokenEvent };
    case "tokenApproval": return { id, kind, ...tokenEvent, spender: null };
    case "scheduled": return { id, kind, start: null, interval: null, cron: null };
    case "contractEvent": return { id, kind, chainId: null, emitter: null, topic: null, fields: [], filters: [null, null, null] };
  }
}

function newStep(kind: StepKind, id: number): DraftStep {
  switch (kind) {
    case "if": return { id, kind, predicate: null, then: [], otherwise: [] };
    case "compare": return { id, kind, operator: null, left: null, right: null };
    case "cooldown": return { id, kind, seconds: null };
    case "getEventData": return { id, kind, port: null };
    case "calculate": return { id, kind, operator: null, left: null, right: null };
    case "setVariable": return { id, kind, label: null, value: null };
    case "transfer": return { id, kind, policy: null, amount: null };
    case "deposit": return { id, kind, policy: null, amount: null };
    case "alert": return { id, kind, code: null, message: null, detail: null };
    case "pause": return { id, kind };
  }
}

function operands(step: DraftStep): (DraftOperand | null)[] {
  switch (step.kind) {
    case "if": return [step.predicate];
    case "compare":
    case "calculate": return [step.left, step.right];
    case "setVariable": return [step.value];
    case "transfer":
    case "deposit": return [step.amount];
    case "alert": return [step.detail];
    default: return [];
  }
}

function* walk(steps: DraftStep[]): IterableIterator<DraftStep> {
  for (const step of steps) {
    yield step;
    if (step.kind === "if") {
      yield* walk(step.then);
      yield* walk(step.otherwise);
    }
  }
}

function nextBlockId(draft: DraftContent, steps: Iterable<DraftStep>) {
  const used = new Set(draft.trigger ? [draft.trigger.id] : []);
  for (const step of steps) {
    used.add(step.id);
    // Keep dangling references reserved so a new block cannot silently become their producer.
    for (const operand of operands(step)) {
      if (operand?.source === "output") used.add(operand.blockId);
    }
  }
  for (let id = 1; id <= 65_535; id++) {
    if (!used.has(id)) return id;
  }
}

function remapEventPorts(
  steps: DraftStep[],
  mapPort: (port: string | null) => string | null,
  mapOperand: (operand: DraftOperand | null) => DraftOperand | null = (operand) => operand,
): DraftStep[] {
  return steps.map((step) => {
    switch (step.kind) {
      case "if":
        return {
          ...step, predicate: mapOperand(step.predicate),
          then: remapEventPorts(step.then, mapPort, mapOperand),
          otherwise: remapEventPorts(step.otherwise, mapPort, mapOperand),
        };
      case "getEventData": return { ...step, port: mapPort(step.port) };
      case "compare":
      case "calculate": return { ...step, left: mapOperand(step.left), right: mapOperand(step.right) };
      case "setVariable": return { ...step, value: mapOperand(step.value) };
      case "transfer":
      case "deposit": return { ...step, amount: mapOperand(step.amount) };
      case "alert": return { ...step, detail: mapOperand(step.detail) };
      default: return step;
    }
  });
}

export function replaceTrigger(draft: DraftContent, kind: TriggerKind): Result<DraftContent> {
  if (draft.trigger?.kind === kind) return { ok: true, value: draft };
  if (!draft.trigger && [...walk(draft.steps)].length >= MAX_BLOCKS) return rejected("limit");
  const id = nextBlockId(draft, walk(draft.steps));
  if (id === undefined) return rejected("id");
  const steps = remapEventPorts(draft.steps, () => null);
  return { ok: true, value: { ...draft, trigger: newTrigger(kind, id), steps } };
}

export function removeEventField(draft: DraftContent, index: number): Result<DraftContent> {
  const trigger = draft.trigger;
  if (trigger?.kind !== "contractEvent" || !Number.isInteger(index) || !trigger.fields[index]) return rejected("position");
  if (trigger.fields[index].indexed && trigger.filters.some((filter) => filter !== null)) return rejected("position");
  const removedId = nextBlockId(draft, walk(draft.steps));
  if (removedId === undefined) return rejected("id");

  const fields = trigger.fields;
  function mapPort(raw: string | null) {
    const port = choiceIndex(raw);
    if (port === index) return null;
    return port > index && port < fields.length ? String(port - 1) : raw;
  }

  const steps = remapEventPorts(draft.steps, mapPort, (operand) => {
    if (operand?.source !== "output" || operand.blockId !== trigger.id) return operand;
    // Reserve an unavailable producer ID so even an optional operand still needs explicit repair.
    if (operand.port === index) return { ...operand, blockId: removedId };
    return { ...operand, port: Number(mapPort(String(operand.port))) };
  });
  return { ok: true, value: { ...draft, steps, trigger: { ...trigger, fields: fields.toSpliced(index, 1) } } };
}

type EditBranch = (steps: DraftStep[], depth: number) => Result<DraftStep[]>;

function editBranch(steps: DraftStep[], branch: BlockBranch, edit: EditBranch, depth = 0): Result<DraftStep[]> | undefined {
  if (branch.parentId === null) return edit(steps, depth);
  for (const [index, step] of steps.entries()) {
    if (step.kind !== "if") continue;
    if (step.id === branch.parentId) {
      const updated = edit(step[branch.branch], depth + 1);
      if (!updated.ok) return updated;
      return { ok: true, value: steps.with(index, { ...step, [branch.branch]: updated.value }) };
    }
    for (const side of ["then", "otherwise"] as const) {
      const updated = editBranch(step[side], branch, edit, depth + 1);
      if (!updated) continue;
      if (!updated.ok) return updated;
      return { ok: true, value: steps.with(index, { ...step, [side]: updated.value }) };
    }
  }
}

function locate(steps: DraftStep[], id: number, branch: BlockBranch = root): { block: DraftStep; position: BlockPosition } | undefined {
  for (const [index, block] of steps.entries()) {
    if (block.id === id) return { block, position: { ...branch, index } };
    if (block.kind !== "if") continue;
    const nested = locate(block.then, id, { parentId: block.id, branch: "then" })
      ?? locate(block.otherwise, id, { parentId: block.id, branch: "otherwise" });
    if (nested) return nested;
  }
}

export function updateStep(draft: DraftContent, replacement: DraftStep): Result<DraftContent> {
  const match = locate(draft.steps, replacement.id);
  if (!match || match.block.kind !== replacement.kind) return rejected("missing");
  return withSteps(draft, editBranch(draft.steps, match.position, (steps) => ({
    ok: true, value: steps.with(match.position.index, replacement),
  })) ?? rejected("position"));
}

function conditionalDepth(block: DraftStep): number {
  if (block.kind !== "if") return 0;
  return 1 + Math.max(0, ...block.then.map(conditionalDepth), ...block.otherwise.map(conditionalDepth));
}

function insert(steps: DraftStep[], target: BlockPosition, block: DraftStep): Result<DraftStep[]> {
  return editBranch(steps, target, (branch, depth) => {
    if (!Number.isInteger(target.index) || target.index < 0 || target.index > branch.length) return rejected("position");
    if (depth + conditionalDepth(block) > MAX_DEPTH) return rejected("depth");
    return { ok: true, value: branch.toSpliced(target.index, 0, block) };
  }) ?? rejected("position");
}

function withSteps(draft: DraftContent, result: Result<DraftStep[]>): Result<DraftContent> {
  return result.ok ? { ok: true, value: { ...draft, steps: result.value } } : result;
}

export function addStep(draft: DraftContent, kind: StepKind, target: BlockPosition): Result<DraftContent> {
  const steps = [...walk(draft.steps)];
  // Leave room for the required trigger even when its slot is empty.
  if (steps.length >= MAX_BLOCKS - 1) return rejected("limit");
  const id = nextBlockId(draft, steps);
  return id === undefined ? rejected("id") : withSteps(draft, insert(draft.steps, target, newStep(kind, id)));
}

function removeAt(steps: DraftStep[], position: BlockPosition): Result<DraftStep[]> {
  return editBranch(steps, position, (branch) => ({
    ok: true, value: branch.toSpliced(position.index, 1),
  })) ?? rejected("missing");
}

export function removeStep(draft: DraftContent, id: number): Result<DraftContent> {
  const source = locate(draft.steps, id);
  return source ? withSteps(draft, removeAt(draft.steps, source.position)) : rejected("missing");
}

export function moveStep(draft: DraftContent, id: number, target: BlockPosition): Result<DraftContent> {
  if (!Number.isInteger(target.index) || target.index < 0) return rejected("position");
  const source = locate(draft.steps, id);
  if (!source) return rejected("missing");

  const { position } = source;
  const sameBranch = target.parentId === position.parentId
    && (target.parentId === null || (position.parentId !== null && position.branch === target.branch));
  const index = sameBranch && target.index > position.index ? target.index - 1 : target.index;
  if (sameBranch && index === position.index) return { ok: true, value: draft };

  const removed = removeAt(draft.steps, position);
  if (!removed.ok) return removed;
  // A target inside the removed subtree cannot be found in the remaining tree.
  return withSteps(draft, insert(removed.value, { ...target, index }, source.block));
}
