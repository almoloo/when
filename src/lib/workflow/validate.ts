import {
  MAX_ACTIONS, MAX_DEPTH, ValueKind, workflowSchema,
  type Asset, type Operand, type Step, type Trigger, type Workflow,
} from "./schema";

type ValueType = { kind: number; asset?: Asset };

export class WorkflowValidationError extends Error {}

function requireRule(condition: unknown, message: string): asserts condition {
  if (!condition) throw new WorkflowValidationError(message);
}

function sameType(left: ValueType, right: ValueType) {
  return left.kind === right.kind
    && left.asset?.chainId === right.asset?.chainId
    && left.asset?.token === right.asset?.token
    && left.asset?.decimals === right.asset?.decimals;
}

function eventOutputs(trigger: Trigger): ValueType[] {
  if (trigger.kind === "scheduled") return [{ kind: ValueKind.timestamp }, { kind: ValueKind.uint }];
  if (trigger.kind === "contractEvent") {
    const indexed = trigger.fields.filter((field) => field.indexed).length;
    requireRule(indexed <= 3, "Custom events support at most three indexed fields");
    requireRule(trigger.filters.slice(indexed).every((filter) => filter === null), "Filter targets a missing topic");
    return trigger.fields.map(({ kind }) => ({ kind }));
  }
  return [
    { kind: ValueKind.address },
    { kind: ValueKind.address },
    { kind: ValueKind.amount, asset: { chainId: trigger.chainId, token: trigger.token, decimals: trigger.decimals } },
  ];
}

function resolve(operand: Operand, scope: Map<number, ValueType[]>): ValueType {
  if (operand.source === "literal") return operand;
  const type = scope.get(operand.blockId)?.[operand.port];
  requireRule(type, `Output ${operand.blockId}:${operand.port} is missing or out of scope`);
  return type;
}

const arithmeticKinds: readonly number[] = [ValueKind.uint, ValueKind.amount, ValueKind.basisPoints];
const orderedKinds: readonly number[] = [...arithmeticKinds, ValueKind.timestamp];

function outputTypes(step: Step, scope: Map<number, ValueType[]>, event: ValueType[]): ValueType[] {
  switch (step.kind) {
    case "getEventData": {
      const type = event[step.port];
      requireRule(type, "Selected event field is missing");
      return [type];
    }
    case "setVariable":
      return [resolve(step.value, scope)];
    case "compare": {
      const left = resolve(step.left, scope);
      requireRule(sameType(left, resolve(step.right, scope)), "Comparison operands have different types or units");
      requireRule(step.operator < 2 || orderedKinds.includes(left.kind), "Type supports equality comparisons only");
      return [{ kind: ValueKind.bool }];
    }
    case "calculate": {
      const left = resolve(step.left, scope);
      const right = resolve(step.right, scope);
      requireRule(arithmeticKinds.includes(left.kind), "Invalid arithmetic type");
      if (step.operator < 2) {
        requireRule(sameType(left, right), "Addition and subtraction require the same units");
      } else {
        requireRule(left.kind !== ValueKind.basisPoints, "Scaling requires a uint or token amount");
        requireRule(right.kind === (step.operator === 4 ? ValueKind.basisPoints : ValueKind.uint), "Invalid scaling factor");
        requireRule(step.operator !== 3 || step.right.source !== "literal" || BigInt(step.right.value) !== 0n, "Division by zero");
      }
      return [left];
    }
    default:
      return [];
  }
}

export function validateWorkflow(input: unknown): Workflow {
  const result = workflowSchema.safeParse(input);
  if (!result.success) throw new WorkflowValidationError(zodMessage(result.error.issues));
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
      requireRule(!ids.has(step.id), `Duplicate block ID ${step.id}`);
      ids.add(step.id);
      if (step.kind === "if") {
        requireRule(resolve(step.predicate, scope).kind === ValueKind.bool, "If requires a boolean");
        const thenEnd = index + 1 + step.thenSize;
        const elseEnd = thenEnd + step.elseSize;
        requireRule(elseEnd <= end, "Conditional branch crosses its enclosing range");
        const thenActions = validateRange(index + 1, thenEnd, new Map(scope), depth + 1);
        const elseActions = step.elseSize ? validateRange(thenEnd, elseEnd, new Map(scope), depth + 1) : 0;
        actions += Math.max(thenActions, elseActions);
        index = elseEnd - 1;
        continue;
      }
      if (step.kind === "pause") {
        requireRule(depth === 0 && index === workflow.steps.length - 1, "Pause must be the final top-level block");
      }
      if (step.kind === "transfer" || step.kind === "deposit") {
        const policy = workflow.policies[step.policy];
        requireRule(policy?.kind === step.kind && workflow.destinationChainId, "Action has no matching destination policy");
        const expected = {
          kind: ValueKind.amount,
          asset: { chainId: workflow.destinationChainId, token: policy.token, decimals: policy.decimals },
        };
        requireRule(sameType(resolve(step.amount, scope), expected), "Action amount has the wrong token or units");
        usedPolicies.add(step.policy);
        actions++;
        hasDestinationAction = true;
      }
      if (step.kind === "alert") {
        if (step.detail) resolve(step.detail, scope);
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
