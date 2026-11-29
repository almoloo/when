import {
  MAX_ACTIONS, MAX_DEPTH, ValueKind, workflowSchema,
  type Asset, type Operand, type Step, type Trigger, type Workflow,
} from "./schema";

export type ValueType = { kind: number; asset?: Asset };

export type ValidationLocation = { blockId?: number; field?: string };
type SchemaIssue = { path: ReadonlyArray<PropertyKey>; message: string };

export class WorkflowValidationError extends Error {
  constructor(
    message: string,
    readonly details?: ErrorOptions & ValidationLocation & { issues?: readonly SchemaIssue[] },
  ) {
    super(message, details);
  }
}

function requireRule(condition: unknown, message: string, location?: ValidationLocation): asserts condition {
  if (!condition) throw new WorkflowValidationError(message, location);
}

export function sameType(left: ValueType, right: ValueType) {
  return left.kind === right.kind
    && left.asset?.chainId === right.asset?.chainId
    && left.asset?.token === right.asset?.token
    && left.asset?.decimals === right.asset?.decimals;
}

export function validateEventTopics(trigger: Extract<Trigger, { kind: "contractEvent" }>) {
  const indexed = trigger.fields.filter((field) => field.indexed).length;
  requireRule(indexed <= 3, "Custom events support at most three indexed fields", { blockId: trigger.id, field: "fields" });
  requireRule(trigger.filters.slice(indexed).every((filter) => filter === null), "Filter targets a missing topic", { blockId: trigger.id, field: "filters" });
}

function eventOutputs(trigger: Trigger): ValueType[] {
  if (trigger.kind === "scheduled") return [{ kind: ValueKind.timestamp }, { kind: ValueKind.uint }];
  if (trigger.kind === "contractEvent") {
    validateEventTopics(trigger);
    return trigger.fields.map(({ kind }) => ({ kind }));
  }
  return [
    { kind: ValueKind.address },
    { kind: ValueKind.address },
    { kind: ValueKind.amount, asset: { chainId: trigger.chainId, token: trigger.token, decimals: trigger.decimals } },
  ];
}

function resolve(operand: Operand, scope: Map<number, ValueType[]>, blockId: number, field: string): ValueType {
  if (operand.source === "literal") return operand;
  const type = scope.get(operand.blockId)?.[operand.port];
  requireRule(type, `Output ${operand.blockId}:${operand.port} is missing or out of scope`, { blockId, field });
  return type;
}

const arithmeticKinds: readonly number[] = [ValueKind.uint, ValueKind.amount, ValueKind.basisPoints];
const orderedKinds: readonly number[] = [...arithmeticKinds, ValueKind.timestamp];

export function binaryLeftKinds(kind: "compare" | "calculate", operator: number) {
  if (kind === "calculate") return operator >= 2 ? [ValueKind.uint, ValueKind.amount] : arithmeticKinds;
  return operator >= 2 ? orderedKinds : undefined;
}

export function binaryRightType(kind: "compare" | "calculate", operator: number, left: ValueType | undefined): ValueType | undefined {
  if (kind === "calculate" && operator >= 2) {
    return { kind: operator === 4 ? ValueKind.basisPoints : ValueKind.uint };
  }
  return left;
}

function outputTypes(step: Step, scope: Map<number, ValueType[]>, event: ValueType[]): ValueType[] {
  const blockId = step.id;
  switch (step.kind) {
    case "getEventData": {
      const type = event[step.port];
      requireRule(type, "Selected event field is missing", { blockId, field: "port" });
      return [type];
    }
    case "setVariable":
      return [resolve(step.value, scope, blockId, "value")];
    case "compare": {
      const left = resolve(step.left, scope, blockId, "left");
      requireRule(sameType(left, resolve(step.right, scope, blockId, "right")), "Comparison operands have different types or units", { blockId, field: "right" });
      requireRule(step.operator < 2 || binaryLeftKinds(step.kind, step.operator)?.includes(left.kind), "Type supports equality comparisons only", { blockId, field: "operator" });
      return [{ kind: ValueKind.bool }];
    }
    case "calculate": {
      const left = resolve(step.left, scope, blockId, "left");
      const right = resolve(step.right, scope, blockId, "right");
      requireRule(arithmeticKinds.includes(left.kind), "Invalid arithmetic type", { blockId, field: "left" });
      if (step.operator < 2) {
        requireRule(sameType(left, right), "Addition and subtraction require the same units", { blockId, field: "right" });
      } else {
        requireRule(binaryLeftKinds(step.kind, step.operator)?.includes(left.kind), "Scaling requires a uint or token amount", { blockId, field: "left" });
        requireRule(right.kind === binaryRightType(step.kind, step.operator, left)?.kind, "Invalid scaling factor", { blockId, field: "right" });
        requireRule(step.operator !== 3 || step.right.source !== "literal" || BigInt(step.right.value) !== 0n, "Division by zero", { blockId, field: "right" });
      }
      return [left];
    }
    default:
      return [];
  }
}

export function validateWorkflow(input: unknown): Workflow {
  const result = workflowSchema.safeParse(input);
  if (!result.success) throw new WorkflowValidationError(zodMessage(result.error.issues), { issues: result.error.issues });
  const workflow = result.data;
  const event = eventOutputs(workflow.trigger);
  const ids = new Set([workflow.trigger.id]);
  const usedPolicies = new Set<number>();
  let hasDestinationAction = false;

  function validateRange(start: number, end: number, scope: Map<number, ValueType[]>, depth: number): number {
    requireRule(depth <= MAX_DEPTH, "Conditional nesting exceeds the limit");
    let actions = 0;
    for (let index = start; index < end; index++) {
      const step = workflow.steps[index];
      const blockId = step.id;
      requireRule(!ids.has(step.id), `Duplicate block ID ${step.id}`, { blockId, field: "id" });
      ids.add(step.id);
      if (step.kind === "if") {
        requireRule(resolve(step.predicate, scope, blockId, "predicate").kind === ValueKind.bool, "If requires a boolean", { blockId, field: "predicate" });
        const thenEnd = index + 1 + step.thenSize;
        const elseEnd = thenEnd + step.elseSize;
        requireRule(elseEnd <= end, "Conditional branch crosses its enclosing range", { blockId, field: "thenSize" });
        const thenActions = validateRange(index + 1, thenEnd, new Map(scope), depth + 1);
        const elseActions = step.elseSize ? validateRange(thenEnd, elseEnd, new Map(scope), depth + 1) : 0;
        actions += Math.max(thenActions, elseActions);
        index = elseEnd - 1;
        continue;
      }
      if (step.kind === "pause") {
        requireRule(depth === 0 && index === workflow.steps.length - 1, "Pause must be the final top-level block", { blockId });
      }
      if (step.kind === "transfer" || step.kind === "deposit") {
        const policy = workflow.policies[step.policy];
        requireRule(policy?.kind === step.kind && workflow.destinationChainId, "Action has no matching destination policy", { blockId, field: "policy" });
        const expected = {
          kind: ValueKind.amount,
          asset: { chainId: workflow.destinationChainId, token: policy.token, decimals: policy.decimals },
        };
        requireRule(sameType(resolve(step.amount, scope, blockId, "amount"), expected), "Action amount has the wrong token or units", { blockId, field: "amount" });
        usedPolicies.add(step.policy);
        actions++;
        hasDestinationAction = true;
      }
      if (step.kind === "alert") {
        if (step.detail) resolve(step.detail, scope, blockId, "detail");
        actions++;
        hasDestinationAction = true;
      }
      scope.set(step.id, outputTypes(step, scope, event));
    }
    return actions;
  }

  const actions = validateRange(0, workflow.steps.length, new Map([[workflow.trigger.id, event]]), 0);
  requireRule(actions <= MAX_ACTIONS, "Too many destination actions on one path");
  requireRule(hasDestinationAction === (workflow.destinationChainId !== null), "Destination must match the requested actions");
  requireRule(hasDestinationAction || workflow.steps.at(-1)?.kind === "pause", "Workflow has no action");
  requireRule(usedPolicies.size === workflow.policies.length, "Unused spending policy");
  return workflow;
}

function zodMessage(issues: ReadonlyArray<{ path: PropertyKey[]; message: string }>) {
  return issues.map(({ path, message }) => `${path.join(".")}: ${message}`).join("; ");
}
