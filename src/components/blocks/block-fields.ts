import { hexToBytes } from "viem";
import { testnets } from "../../config/chains";
import { blockCatalog, calculations, choiceIndex, comparisons, valueLabel, type DraftBlock, type DisplayOutput } from "../../lib/workflow/block-catalog";
import type { DraftContent, DraftOperand } from "../../lib/workflow/draft-schema";
import { LASNA_CHAIN_ID } from "../../lib/workflow/schema";

export type Field = { label: string; value: string | DraftOperand | null };

export function chainName(id: string | null) {
  return Object.values(testnets).find((chain) => String(chain.id) === id)?.name ?? id;
}

function textWord(value: string | null) {
  if (value === null || !/^0x[0-9a-f]{64}$/i.test(value)) return value;
  const bytes = hexToBytes(`0x${value.slice(2)}`);
  let end = bytes.length;
  while (end > 0 && bytes[end - 1] === 0) end--;
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(0, end));
    return /\p{C}/u.test(text) ? value : text;
  } catch {
    return value;
  }
}

function spendingFields(block: Extract<DraftBlock, { kind: "transfer" | "deposit" }>, draft: DraftContent): Field[] {
  const policy = draft.policies[choiceIndex(block.policy)];
  const fields: Field[] = [
    { label: "Destination", value: chainName(draft.destinationChainId) },
    { label: "Amount", value: block.amount },
  ];
  if (!policy || policy.kind !== block.kind) return [...fields, { label: "Spending policy", value: null }];
  return [...fields,
    { label: "Token", value: policy.token },
    { label: "Token decimals", value: policy.decimals },
    { label: block.kind === "transfer" ? "Recipient" : "Vault", value: policy.target },
    { label: "Funding", value: policy.funding === "allowance" ? "Owner allowance on destination" : policy.funding === "prefunded" ? "Prefunded balance on destination" : null },
    { label: "Per-run cap", value: policy.maxPerRun },
    { label: "Lifetime cap", value: policy.maxTotal },
  ];
}

export function blockFields(block: DraftBlock, draft: DraftContent, event: readonly DisplayOutput[]): Field[] {
  switch (block.kind) {
    case "tokenReceived":
    case "tokenSent":
    case "tokenApproval": {
      const role = { tokenReceived: "Recipient", tokenSent: "Sender", tokenApproval: "Owner" }[block.kind];
      const fields = [
        { label: "Origin", value: chainName(block.chainId) },
        { label: "Token", value: block.token },
        { label: role, value: block.account },
        { label: "Token decimals", value: block.decimals },
      ];
      if (block.kind === "tokenApproval") fields.push({ label: "Spender", value: block.spender ?? "Any spender" });
      return fields;
    }
    case "scheduled":
      return [
        { label: "Origin", value: testnets[LASNA_CHAIN_ID].name },
        { label: "Start (Unix seconds)", value: block.start },
        { label: "Interval (seconds)", value: block.interval },
        { label: "Cron stride (blocks)", value: block.cron },
      ];
    case "contractEvent":
      return [
        { label: "Origin", value: chainName(block.chainId) },
        { label: "Emitting contract", value: block.emitter },
        { label: "Event signature (topic 0)", value: block.topic },
        ...block.filters.map((value, index) => ({ label: `Topic ${index + 1} filter`, value: value ?? "Any value" })),
        ...block.fields.map(({ kind, indexed }, index) => ({
          label: `Event field ${index + 1}`,
          value: [valueLabel(kind), indexed ? "Indexed" : "Data"].filter(Boolean).join(" · "),
        })),
      ];
    case "if":
      return [{ label: "Condition", value: block.predicate }];
    case "compare":
    case "calculate": {
      const operators = block.kind === "compare" ? comparisons : calculations;
      return [
        { label: "Left value", value: block.left },
        { label: "Operator", value: block.operator === null ? null : operators[choiceIndex(block.operator)] ?? block.operator },
        { label: "Right value", value: block.right },
      ];
    }
    case "cooldown":
      return [{ label: "Wait between runs (seconds)", value: block.seconds }];
    case "getEventData":
      return [{ label: "Field", value: event[choiceIndex(block.port)]?.label ?? null }];
    case "setVariable":
      return [{ label: "Name", value: textWord(block.label) }, { label: "Value", value: block.value }];
    case "transfer":
    case "deposit":
      return spendingFields(block, draft);
    case "alert": {
      const message = textWord(block.message);
      return [
        { label: "Destination", value: chainName(draft.destinationChainId) },
        { label: "Code", value: block.code },
        { label: "Message", value: message === "" ? "Empty message" : message },
        { label: "Detail", value: block.detail ?? "None" },
      ];
    }
    case "pause":
      return [{ label: "Stops", value: "Future triggers for this flow" }];
  }
}

export function sourceLabel(block: DraftBlock) {
  if (block.kind === "setVariable") return textWord(block.label) || blockCatalog[block.kind].label;
  return blockCatalog[block.kind].label;
}
