import type { DraftContent } from "../../lib/workflow/draft-schema";

const labels: Record<string, string> = {
  chainId: "Network", token: "Token address", decimals: "Token decimals", account: "Account address",
  spender: "Spender address", start: "Start time", interval: "Repeat interval", cron: "Cron cadence",
  emitter: "Emitting contract address", topic: "Event signature or topic", fields: "Event fields", filters: "Topic filters",
  predicate: "Condition", operator: "Operator", left: "Left value", right: "Right value", seconds: "Wait between runs",
  port: "Event field", label: "Variable name", value: "Value", policy: "Spending policy", amount: "Destination amount",
  code: "Alert code", message: "Alert message", detail: "Alert detail", funding: "Funding mode", target: "Recipient or vault",
  maxPerRun: "Cap per run", maxTotal: "Lifetime cap", route: "Network route", id: "Block ID",
};

export function diagnosticLabel(field: string | undefined, draft: DraftContent, blockId?: number): string | undefined {
  if (!field) return;
  const path = field.replace(/^policies\.\d+\./, "").split(".");
  const name = path[0];
  const trigger = draft.trigger;
  if (name === "account" && trigger && trigger.id === blockId) {
    if (trigger.kind === "tokenReceived") return "Recipient address";
    if (trigger.kind === "tokenSent") return "Sender address";
    if (trigger.kind === "tokenApproval") return "Token owner address";
  }
  if (name === "target" && field.startsWith("policies.")) {
    const index = Number(field.split(".")[1]);
    return draft.policies[index]?.kind === "deposit" ? "Vault address" : "Fixed recipient";
  }
  if (name === "fields" && /^\d+$/.test(path[1] ?? "")) return `Event field ${Number(path[1]) + 1}`;
  if (name === "filters" && /^\d+$/.test(path[1] ?? "")) return `Topic ${Number(path[1]) + 1} filter`;
  const label = labels[name];
  if (!label) return;
  if (path[1] === "asset") {
    const asset = { chainId: "network", token: "address", decimals: "decimals" }[path[2]];
    return asset ? `${label} token ${asset}` : label;
  }
  return label;
}
