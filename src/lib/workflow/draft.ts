import { formatUnits, maxUint256, parseUnits, stringToHex, toEventSelector, toHex } from "viem";
import { hasVerifiedWorkflowRoute, prepareWorkflow } from "./codec";
import { draftContentSchema, type DraftContent, type DraftOperand, type DraftStep, type DraftTrigger } from "./draft-schema";
import { MAX_BLOCKS, operandSchema, stepSchema, triggerSchema, ValueKind, VERSION, type Operand, type Step, type Trigger, type Workflow } from "./schema";
import { validateEventTopics, validateWorkflow, WorkflowValidationError, type ValidationLocation } from "./validate";

export type DraftDiagnostic = ValidationLocation & { message: string };

type StepCandidate = Pick<Step, "id" | "kind"> & Record<string, unknown>;

type DraftResult =
  | { ok: true; workflow: Workflow }
  | { ok: false; diagnostics: DraftDiagnostic[] };

const wordPattern = /^0x[0-9a-f]{64}$/i;
const addressPattern = /^0x[0-9a-f]{40}$/i;

function uint(value: string) {
  if (!/^\d{1,78}$/.test(value)) throw new Error("Enter an unsigned whole number");
  const number = BigInt(value);
  if (number > maxUint256) throw new Error("Value exceeds uint256");
  return number;
}

function small(value: string) {
  const number = Number(uint(value));
  if (!Number.isSafeInteger(number)) throw new Error("Whole number is too large");
  return number;
}

function tokenDecimals(value: string) {
  const decimals = small(value);
  if (decimals > 36) throw new Error("Enter token decimals from 0 to 36");
  return decimals;
}

function tokenAmount(value: string, decimals: number) {
  if (!/^\d{1,78}(\.\d{1,36})?$/.test(value)) throw new Error("Enter a decimal token amount");
  const fraction = value.split(".")[1] ?? "";
  if (fraction.length > decimals) throw new Error(`Amount allows at most ${decimals} decimal places`);
  const amount = parseUnits(value, decimals);
  if (amount > maxUint256) throw new Error("Amount exceeds uint256");
  return amount;
}

function word(value: string) {
  if (!wordPattern.test(value)) throw new Error("Enter a 32-byte hex value");
  return value.toLowerCase();
}

function textWord(value: string) {
  if (wordPattern.test(value)) return word(value);
  if (new TextEncoder().encode(value).length > 32) throw new Error("Enter up to 32 UTF-8 bytes or a 32-byte hex value");
  return stringToHex(value, { size: 32 });
}

function literalWord(kind: number, value: string, decimals: number | undefined) {
  switch (kind) {
    case ValueKind.address:
      if (!addressPattern.test(value)) throw new Error("Enter a 20-byte hex address");
      return toHex(BigInt(value), { size: 32 });
    case ValueKind.bool:
      if (value !== "true" && value !== "false") throw new Error("Choose true or false");
      return toHex(value === "true" ? 1n : 0n, { size: 32 });
    case ValueKind.bytes32:
      return word(value);
    case ValueKind.amount:
      if (decimals === undefined) throw new Error("Set token decimals before entering an amount");
      return toHex(tokenAmount(value, decimals), { size: 32 });
    default:
      return toHex(uint(value), { size: 32 });
  }
}

function readFields(diagnostics: DraftDiagnostic[], blockId?: number, prefix = "") {
  function read<T>(field: string, value: string | null, parse: (value: string) => T): T | undefined {
    try {
      if (value === null) throw new Error("Enter a value");
      return parse(value);
    } catch (error) {
      if (!(error instanceof Error)) throw error;
      diagnostics.push({ blockId, field: prefix + field, message: error.message });
    }
  }

  function operand(field: string, value: DraftOperand | null) {
    if (value === null) {
      diagnostics.push({ blockId, field, message: "Choose a literal or an earlier output" });
      return;
    }
    if (value.source === "output") return value;
    const asset = value.asset && {
      chainId: read(`${field}.asset.chainId`, value.asset.chainId, small),
      token: value.asset.token,
      decimals: read(`${field}.asset.decimals`, value.asset.decimals, tokenDecimals),
    };
    return {
      ...value,
      value: read(field, value.value, (raw) => literalWord(value.kind, raw, asset?.decimals)),
      asset,
    };
  }

  return { read, operand };
}

export function draftLiteralError(value: Extract<DraftOperand, { source: "literal" }>) {
  const diagnostics: DraftDiagnostic[] = [];
  const compiled = readFields(diagnostics).operand("value", value);
  if (diagnostics.length) return diagnostics[0].message;
  const result = operandSchema.safeParse(compiled);
  if (result.success) return;
  if (result.error.issues.some((issue) => issue.path[0] === "asset")) return "Enter a valid token network, address and decimals";
  if (value.kind === ValueKind.basisPoints) return "Enter 0 to 10,000 basis points";
  if (value.kind === ValueKind.timestamp) return "Enter a Unix timestamp within uint64";
  return "Enter a value that matches the selected type";
}

export function simpleStepError(step: Extract<DraftStep, { kind: "cooldown" | "setVariable" }>) {
  const diagnostics: DraftDiagnostic[] = [];
  const { read } = readFields(diagnostics, step.id);
  if (step.kind === "setVariable") {
    const name = read("label", step.label, textWord);
    return diagnostics[0]?.message ?? (name && BigInt(name) === 0n ? "Enter a nonempty variable name" : undefined);
  }
  const seconds = read("seconds", step.seconds, small);
  if (diagnostics.length) return diagnostics[0].message;
  if (!stepSchema.safeParse({ ...step, seconds }).success) return "Enter 1 to 4,294,967,295 seconds";
}

export const staticEventTypes = {
  [ValueKind.uint]: "uint256",
  [ValueKind.address]: "address",
  [ValueKind.bool]: "bool",
  [ValueKind.bytes32]: "bytes32",
} as const;

function eventTopic(raw: string, fields: Extract<DraftTrigger, { kind: "contractEvent" }>["fields"]) {
  const value = raw.trim();
  if (wordPattern.test(value)) return word(value);
  const signature = /^([A-Za-z_$][\w$]*)\(([^()]*)\)$/.exec(value);
  if (!signature) throw new Error("Enter a static event signature or a 32-byte topic");
  const types = signature[2].trim() ? signature[2].split(",").map((type) => type.trim()) : [];
  if (types.some((type) => !Object.values(staticEventTypes).some((supported) => supported === type))) {
    throw new Error("Event signatures support uint256, address, bool and bytes32");
  }
  const descriptors = fields.map(({ kind }) => Object.entries(staticEventTypes).find(([id]) => id === kind)?.[1]);
  if (types.length !== descriptors.length || types.some((type, index) => type !== descriptors[index])) {
    throw new Error("Match the event field types to the signature in declaration order");
  }
  return toEventSelector(`${signature[1]}(${types.join(",")})`);
}

function prepareDraftTrigger(trigger: DraftTrigger, diagnostics: DraftDiagnostic[]) {
  const candidate = compileTrigger(trigger, diagnostics);
  const result = triggerSchema.safeParse(candidate);
  if (!result.success) {
    for (const issue of result.error.issues) {
      const field = issue.path.join(".");
      if (!diagnostics.some((item) => item.blockId === trigger.id && item.field === field)) {
        diagnostics.push({ blockId: trigger.id, field, message: issue.message });
      }
    }
    return;
  }
  if (result.data.kind === "contractEvent") {
    try {
      validateEventTopics(result.data);
    } catch (error) {
      if (!(error instanceof WorkflowValidationError)) throw error;
      diagnostics.push({ blockId: trigger.id, field: error.details?.field, message: error.message });
      return;
    }
  }
  return result.data;
}

export function diagnoseDraftTrigger(trigger: DraftTrigger, destinationChainId: string | null) {
  const diagnostics: DraftDiagnostic[] = [];
  const prepared = prepareDraftTrigger(trigger, diagnostics);
  if (prepared && !hasVerifiedWorkflowRoute({ trigger: prepared, destinationChainId: destinationChainId === null ? null : Number(destinationChainId) })) {
    diagnostics.push({ blockId: trigger.id, field: "route", message: "Choose a verified origin and destination route" });
  }
  return diagnostics;
}

function compileTrigger(trigger: DraftTrigger, diagnostics: DraftDiagnostic[]) {
  const { read } = readFields(diagnostics, trigger.id);
  switch (trigger.kind) {
    case "scheduled":
      return {
        ...trigger,
        start: read("start", trigger.start, small),
        interval: read("interval", trigger.interval, small),
        cron: read("cron", trigger.cron, small),
      };
    case "contractEvent":
      return {
        ...trigger,
        chainId: read("chainId", trigger.chainId, small),
        topic: read("topic", trigger.topic, (value) => eventTopic(value, trigger.fields)),
        fields: trigger.fields.map((field, index) => ({
          ...field,
          kind: read(`fields.${index}.kind`, field.kind, small),
        })),
        filters: trigger.filters.map((filter, index) => filter === null ? null : read(`filters.${index}`, filter, word)),
      };
    default:
      return {
        ...trigger,
        chainId: read("chainId", trigger.chainId, small),
        decimals: read("decimals", trigger.decimals, tokenDecimals),
      };
  }
}

function compileSteps(steps: DraftStep[], diagnostics: DraftDiagnostic[]): StepCandidate[] {
  return steps.flatMap((step): StepCandidate[] => {
    const { read, operand } = readFields(diagnostics, step.id);
    switch (step.kind) {
      case "if": {
        const { then, otherwise, predicate, ...node } = step;
        const branch = compileSteps(then, diagnostics);
        const alternate = compileSteps(otherwise, diagnostics);
        return [
          { ...node, predicate: operand("predicate", predicate), thenSize: branch.length, elseSize: alternate.length },
          ...branch,
          ...alternate,
        ];
      }
      case "compare":
      case "calculate":
        return [{
          ...step,
          operator: read("operator", step.operator, small),
          left: operand("left", step.left),
          right: operand("right", step.right),
        }];
      case "cooldown":
        return [{ ...step, seconds: read("seconds", step.seconds, small) }];
      case "getEventData":
        return [{ ...step, port: read("port", step.port, small) }];
      case "setVariable":
        return [{ ...step, label: read("label", step.label, textWord), value: operand("value", step.value) }];
      case "transfer":
      case "deposit":
        return [{ ...step, policy: read("policy", step.policy, small), amount: operand("amount", step.amount) }];
      case "alert":
        return [{
          ...step,
          code: read("code", step.code, small),
          message: read("message", step.message, textWord),
          detail: step.detail === null ? null : operand("detail", step.detail),
        }];
      case "pause":
        return [step];
    }
  });
}

function compilePolicy(policy: DraftContent["policies"][number], index: number, diagnostics: DraftDiagnostic[]) {
  const { read } = readFields(diagnostics, undefined, `policies.${index}.`);
  const decimals = read("decimals", policy.decimals, tokenDecimals);
  function address(value: string) {
    if (!addressPattern.test(value) || BigInt(value) === 0n) throw new Error("Enter a nonzero 20-byte address");
    return value;
  }
  function bound(value: string) {
    if (decimals === undefined) throw new Error("Enter token decimals from 0 to 36 first");
    const amount = tokenAmount(value, decimals);
    if (amount === 0n) throw new Error("Enter a cap greater than zero");
    return amount.toString();
  }
  const maxPerRun = read("maxPerRun", policy.maxPerRun, bound);
  const maxTotal = read("maxTotal", policy.maxTotal, bound);
  if (maxPerRun && maxTotal && BigInt(maxPerRun) > BigInt(maxTotal)) {
    diagnostics.push({ field: `policies.${index}.maxPerRun`, message: "Per-run cap must be at most the lifetime cap" });
  }
  if (!policy.funding) diagnostics.push({ field: `policies.${index}.funding`, message: "Choose how this action is funded" });
  return {
    ...policy,
    decimals,
    token: read("token", policy.token, address),
    target: read("target", policy.target, address),
    maxPerRun,
    maxTotal,
  };
}

function maxLiteralSpend(steps: Step[], policy: number, start = 0, end = steps.length): bigint {
  let total = 0n;
  for (let index = start; index < end; index++) {
    const step = steps[index];
    if (step.kind === "if") {
      const thenEnd = index + 1 + step.thenSize;
      const elseEnd = thenEnd + step.elseSize;
      if (step.predicate.source === "literal") {
        total += BigInt(step.predicate.value) === 0n
          ? maxLiteralSpend(steps, policy, thenEnd, elseEnd)
          : maxLiteralSpend(steps, policy, index + 1, thenEnd);
      } else {
        const thenSpend = maxLiteralSpend(steps, policy, index + 1, thenEnd);
        const otherwiseSpend = maxLiteralSpend(steps, policy, thenEnd, elseEnd);
        total += thenSpend > otherwiseSpend ? thenSpend : otherwiseSpend;
      }
      index = elseEnd - 1;
    } else if ((step.kind === "transfer" || step.kind === "deposit") && step.policy === policy && step.amount.source === "literal") {
      total += BigInt(step.amount.value);
    }
  }
  return total;
}

export function compileDraft(input: DraftContent): DraftResult {
  const diagnostics: DraftDiagnostic[] = [];
  const trigger = input.trigger && prepareDraftTrigger(input.trigger, diagnostics);
  if (!input.trigger) diagnostics.push({ field: "trigger", message: "Choose a trigger" });

  const steps = compileSteps(input.steps, diagnostics);
  if (steps.length === 0) diagnostics.push({ field: "steps", message: "Add at least one block after the trigger" });
  if (steps.length >= MAX_BLOCKS) {
    diagnostics.push({ field: "steps", message: `Use at most ${MAX_BLOCKS} blocks including the trigger` });
  }
  const ids = new Set(trigger ? [trigger.id] : []);
  for (const { id } of steps) {
    if (ids.has(id)) diagnostics.push({ blockId: id, field: "id", message: `Duplicate block ID ${id}` });
    ids.add(id);
  }

  const { read } = readFields(diagnostics);
  const destinationChainId = input.destinationChainId === null ? null : read("destinationChainId", input.destinationChainId, small);
  const policies = input.policies.map((policy, index) => compilePolicy(policy, index, diagnostics));
  if (diagnostics.length) return { ok: false, diagnostics };

  try {
    const { workflow } = prepareWorkflow({ version: VERSION, trigger, steps, destinationChainId, policies });
    for (const step of workflow.steps) {
      if ((step.kind !== "transfer" && step.kind !== "deposit") || step.amount.source !== "literal") continue;
      const amount = BigInt(step.amount.value);
      const cap = BigInt(workflow.policies[step.policy].maxPerRun);
      if (amount === 0n || amount > cap) {
        diagnostics.push({
          blockId: step.id, field: "amount", message: "Enter an amount greater than zero and at most the per-run cap",
        });
      }
    }
    if (diagnostics.length) return { ok: false, diagnostics };
    for (const [index, policy] of workflow.policies.entries()) {
      if (maxLiteralSpend(workflow.steps, index) > BigInt(policy.maxPerRun)) {
        diagnostics.push({
          field: `policies.${index}.maxPerRun`,
          message: "Combined literal spending can exceed the per-run cap on one path",
        });
      }
    }
    if (diagnostics.length) return { ok: false, diagnostics };
    if (!hasVerifiedWorkflowRoute(workflow)) {
      return { ok: false, diagnostics: [{ field: "route", message: "Choose a verified origin and destination route" }] };
    }
    return { ok: true, workflow };
  } catch (error) {
    if (!(error instanceof WorkflowValidationError)) throw error;
    const issues = error.details?.issues;
    return {
      ok: false,
      diagnostics: issues ? issues.map(({ path, message }) => {
        const [section, index, ...rest] = path;
        if (section === "trigger") return { blockId: trigger?.id, field: path.slice(1).join("."), message };
        if (section === "steps" && typeof index === "number") {
          const field = rest.join(".");
          return { blockId: steps[index]?.id, field: field === "thenSize" ? "then" : field, message };
        }
        return { field: path.join("."), message };
      }) : [{ blockId: error.details?.blockId, field: error.details?.field, message: error.message }],
    };
  }
}

function draftOperand(value: Operand): DraftOperand {
  if (value.source === "output") return { ...value };
  const { kind, asset } = value;
  let raw: string;
  switch (kind) {
    case ValueKind.address: raw = `0x${value.value.slice(-40)}`; break;
    case ValueKind.bool: raw = BigInt(value.value) ? "true" : "false"; break;
    case ValueKind.bytes32: raw = value.value; break;
    case ValueKind.amount:
      if (!asset) throw new WorkflowValidationError("Token amount requires an asset");
      raw = formatUnits(BigInt(value.value), asset.decimals);
      break;
    default: raw = BigInt(value.value).toString();
  }
  return {
    source: "literal",
    kind,
    value: raw,
    ...(asset && { asset: { ...asset, chainId: String(asset.chainId), decimals: String(asset.decimals) } }),
  };
}

function draftTrigger(trigger: Trigger): DraftTrigger {
  switch (trigger.kind) {
    case "scheduled":
      return { ...trigger, start: String(trigger.start), interval: String(trigger.interval), cron: String(trigger.cron) };
    case "contractEvent":
      return {
        ...trigger,
        chainId: String(trigger.chainId),
        fields: trigger.fields.map((field) => ({ ...field, kind: String(field.kind) })),
        filters: [...trigger.filters],
      };
    default:
      return { ...trigger, chainId: String(trigger.chainId), decimals: String(trigger.decimals) };
  }
}

function draftSteps(steps: Step[], start = 0, end = steps.length): DraftStep[] {
  const nodes: DraftStep[] = [];
  for (let index = start; index < end; index++) {
    const step = steps[index];
    switch (step.kind) {
      case "if": {
        const thenEnd = index + 1 + step.thenSize;
        const elseEnd = thenEnd + step.elseSize;
        nodes.push({
          id: step.id, kind: "if", predicate: draftOperand(step.predicate),
          then: draftSteps(steps, index + 1, thenEnd),
          otherwise: draftSteps(steps, thenEnd, elseEnd),
        });
        index = elseEnd - 1;
        break;
      }
      case "compare":
      case "calculate":
        nodes.push({
          ...step, operator: String(step.operator), left: draftOperand(step.left), right: draftOperand(step.right),
        });
        break;
      case "cooldown":
        nodes.push({ ...step, seconds: String(step.seconds) });
        break;
      case "getEventData":
        nodes.push({ ...step, port: String(step.port) });
        break;
      case "setVariable":
        nodes.push({ ...step, value: draftOperand(step.value) });
        break;
      case "transfer":
      case "deposit":
        nodes.push({ ...step, policy: String(step.policy), amount: draftOperand(step.amount) });
        break;
      case "alert":
        nodes.push({ ...step, code: String(step.code), detail: step.detail && draftOperand(step.detail) });
        break;
      case "pause":
        nodes.push({ ...step });
        break;
    }
  }
  return nodes;
}

export function draftFromWorkflow(input: Workflow, title = "Untitled Flow"): DraftContent {
  const workflow = validateWorkflow(input);
  return draftContentSchema.parse({
    title,
    trigger: draftTrigger(workflow.trigger),
    steps: draftSteps(workflow.steps),
    destinationChainId: workflow.destinationChainId?.toString() ?? null,
    policies: workflow.policies.map((policy) => ({
      ...policy,
      decimals: String(policy.decimals),
      maxPerRun: formatUnits(BigInt(policy.maxPerRun), policy.decimals),
      maxTotal: formatUnits(BigInt(policy.maxTotal), policy.decimals),
    })),
  });
}
