import { decodeAbiParameters, encodeAbiParameters, isAddress, isHex, keccak256, parseAbiParameters, size, toHex, zeroAddress, type Hex } from "viem";
import { verifiedCallbackRoutes } from "../../config/chains";
import { LASNA_CHAIN_ID, MAX_CONFIG_BYTES, Opcode, VERSION, type Operand, type Step, type Trigger, type Workflow } from "./schema";
import { validateWorkflow, WorkflowValidationError } from "./validate";

const policyTuple = "(uint8 kind, uint8 funding, address token, uint8 decimals, address target, uint256 maxPerRun, uint256 maxTotal)";
const policyAbi = parseAbiParameters(`${policyTuple}[] policies`);
const configAbi = parseAbiParameters(
  `(uint16 version, uint64 destinationChainId, (uint16 id, uint8 opcode, bytes32[] args)[] instructions, ${policyTuple}[] policies) config`,
);
const ZERO = toHex(0n, { size: 32 });

function word(value: bigint | number | Hex): Hex {
  return toHex(BigInt(value), { size: 32 });
}

function operandWords(value: Operand): Hex[] {
  if (value.source === "output") return [word(1), word(value.blockId), word(value.port), ZERO, ZERO, ZERO];
  return [
    ZERO, word(value.kind), value.value, word(value.asset?.chainId ?? 0),
    word(value.asset?.token ?? 0), word(value.asset?.decimals ?? 0),
  ];
}

function instruction(block: Trigger | Step) {
  const base = { id: block.id, opcode: Opcode[block.kind] };
  let args: Hex[];
  switch (block.kind) {
    case "tokenReceived":
    case "tokenSent":
    case "tokenApproval":
      args = [word(block.chainId), word(block.token), word(block.decimals), word(block.account)];
      if (block.kind === "tokenApproval") args.push(word(block.spender ?? 0));
      break;
    case "scheduled":
      args = [word(block.start), word(block.interval), word(block.cron)];
      break;
    case "contractEvent": {
      const mask = block.filters.reduce((bits, filter, index) => bits | (filter === null ? 0 : 1 << index), 0);
      args = [
        word(block.chainId), word(block.emitter), block.topic, word(mask),
        ...block.filters.map((filter) => filter ?? ZERO),
        ...block.fields.map((field) => word(field.kind | (field.indexed ? 16 : 0))),
      ];
      break;
    }
    case "if":
      args = [...operandWords(block.predicate), word(block.thenSize), word(block.elseSize)];
      break;
    case "compare":
    case "calculate":
      args = [word(block.operator), ...operandWords(block.left), ...operandWords(block.right)];
      break;
    case "cooldown":
      args = [word(block.seconds)];
      break;
    case "getEventData":
      args = [word(block.port)];
      break;
    case "setVariable":
      args = [block.label, ...operandWords(block.value)];
      break;
    case "transfer":
    case "deposit":
      args = [word(block.policy), ...operandWords(block.amount)];
      break;
    case "alert":
      args = [word(block.code), block.message, ...(block.detail ? operandWords(block.detail) : [])];
      break;
    case "pause":
      args = [];
      break;
  }
  return { ...base, args };
}

export function policyTuples(policies: Workflow["policies"]) {
  return policies.map((policy) => ({
    kind: policy.kind === "transfer" ? 1 : 2,
    funding: policy.funding === "allowance" ? 1 : 2,
    token: policy.token,
    decimals: policy.decimals,
    target: policy.target,
    maxPerRun: BigInt(policy.maxPerRun),
    maxTotal: BigInt(policy.maxTotal),
  }));
}

export function policyHash(input: unknown): Hex {
  return keccak256(encodeAbiParameters(policyAbi, [policyTuples(validateWorkflow(input).policies)]));
}

export function encodeWorkflow(input: unknown): Hex {
  return prepareWorkflow(input).bytes;
}

export function prepareWorkflow(input: unknown) {
  const workflow = validateWorkflow(input);
  return { workflow, bytes: encodeConfig(workflow) };
}

export function hasVerifiedWorkflowRoute({ trigger, destinationChainId }: { trigger: Workflow["trigger"]; destinationChainId: number | null }) {
  const origin = trigger.kind === "scheduled" ? LASNA_CHAIN_ID : trigger.chainId;
  return verifiedCallbackRoutes.some((route) =>
    origin === route.originChainId && (destinationChainId === null || destinationChainId === route.destinationChainId),
  );
}

// Use this entry point before a wallet signs a factory creation.
export function encodeWorkflowForDeployment(input: unknown, owner: Hex): Hex {
  const ownerAddress = owner.toLowerCase();
  if (!isAddress(ownerAddress) || ownerAddress === zeroAddress) {
    throw new WorkflowValidationError("Invalid workflow owner");
  }
  const config = validateWorkflow(input);
  if (!hasVerifiedWorkflowRoute(config)) throw new WorkflowValidationError("Workflow route is unsupported for deployment");
  if (config.policies.some((policy) =>
    policy.kind === "transfer" && policy.funding === "allowance" && policy.target === ownerAddress,
  )) {
    throw new WorkflowValidationError("An allowance-backed transfer cannot pay its owner");
  }
  return encodeConfig(config);
}

function encodeConfig(config: Workflow): Hex {
  const bytes = encodeAbiParameters(configAbi, [{
    version: VERSION,
    destinationChainId: BigInt(config.destinationChainId ?? 0),
    instructions: [instruction(config.trigger), ...config.steps.map(instruction)],
    policies: policyTuples(config.policies),
  }]);
  if (size(bytes) > MAX_CONFIG_BYTES) throw new WorkflowValidationError("Workflow ABI exceeds the size limit");
  return bytes;
}

function address(value: Hex): Hex {
  return `0x${value.slice(-40)}`;
}

function readOperand(args: readonly Hex[], offset: number) {
  const [tag, first, second, chain, token, decimals] = args.slice(offset, offset + 6);
  if (Number(tag) === 1) return { source: "output", blockId: Number(first), port: Number(second) };
  return {
    source: "literal",
    kind: Number(first),
    value: second,
    asset: Number(chain) ? { chainId: Number(chain), token: address(token), decimals: Number(decimals) } : undefined,
  };
}

const kinds = new Map<number, string>(Object.entries(Opcode).map(([kind, opcode]) => [opcode, kind]));

function readInstruction({ id, opcode, args }: { id: number; opcode: number; args: readonly Hex[] }) {
  const kind = kinds.get(opcode);
  const base = { id, kind };
  const n = (offset: number) => Number(args[offset]);
  switch (kind) {
    case "tokenReceived":
    case "tokenSent":
    case "tokenApproval":
      return {
        ...base, chainId: n(0), token: address(args[1]), decimals: n(2), account: address(args[3]),
        ...(kind === "tokenApproval" ? { spender: n(4) ? address(args[4]) : null } : {}),
      };
    case "scheduled":
      return { ...base, start: n(0), interval: n(1), cron: n(2) };
    case "contractEvent":
      return {
        ...base, chainId: n(0), emitter: address(args[1]), topic: args[2],
        filters: [0, 1, 2].map((offset) => n(3) & (1 << offset) ? args[4 + offset] : null),
        fields: args.slice(7).map((field) => ({ kind: Number(field) & 15, indexed: Boolean(Number(field) & 16) })),
      };
    case "if":
      return { ...base, predicate: readOperand(args, 0), thenSize: n(6), elseSize: n(7) };
    case "compare":
    case "calculate":
      return { ...base, operator: n(0), left: readOperand(args, 1), right: readOperand(args, 7) };
    case "cooldown":
      return { ...base, seconds: n(0) };
    case "getEventData":
      return { ...base, port: n(0) };
    case "setVariable":
      return { ...base, label: args[0], value: readOperand(args, 1) };
    case "transfer":
    case "deposit":
      return { ...base, policy: n(0), amount: readOperand(args, 1) };
    case "alert":
      return { ...base, code: n(0), message: args[1], detail: args.length > 2 ? readOperand(args, 2) : null };
    case "pause":
      return base;
    default:
      throw new WorkflowValidationError(`Unknown workflow opcode ${opcode}`);
  }
}

export function decodeWorkflow(bytes: Hex) {
  if (!isHex(bytes) || size(bytes) > MAX_CONFIG_BYTES) throw new WorkflowValidationError("Invalid workflow ABI length");
  try {
    const [encoded] = decodeAbiParameters(configAbi, bytes);
    const [trigger, ...steps] = encoded.instructions.map(readInstruction);
    const config = validateWorkflow({
      version: encoded.version,
      destinationChainId: Number(encoded.destinationChainId) || null,
      trigger,
      steps,
      policies: encoded.policies.map((policy) => ({
        ...policy,
        kind: policy.kind === 1 ? "transfer" : "deposit",
        funding: policy.funding === 1 ? "allowance" : "prefunded",
        maxPerRun: policy.maxPerRun.toString(),
        maxTotal: policy.maxTotal.toString(),
      })),
    });
    if (encodeWorkflow(config) !== bytes.toLowerCase()) throw new WorkflowValidationError("Noncanonical workflow ABI");
    return config;
  } catch (error) {
    if (error instanceof WorkflowValidationError) throw error;
    throw new WorkflowValidationError("Malformed workflow ABI", { cause: error });
  }
}
