import { Activity, ArrowLeftRight, CalendarClock, Gift, HeartHandshake, ShieldAlert, Split, Vault, Workflow } from "lucide-react";
import { testnets } from "../../config/chains";
import { blockCatalog } from "../../lib/workflow/block-catalog";
import type { DraftContent, DraftStep } from "../../lib/workflow/draft-schema";

const categories = {
  "automatic-savings": { category: "Savings", icon: Vault, tone: "action" },
  "large-transaction-monitor": { category: "Monitoring", icon: Activity, tone: "trigger" },
  "cross-chain-payment": { category: "Payments", icon: ArrowLeftRight, tone: "value" },
  "approval-watchdog": { category: "Monitoring", icon: ShieldAlert, tone: "trigger" },
  "automatic-donation": { category: "Giving", icon: HeartHandshake, tone: "action" },
  "recurring-payment": { category: "Payments", icon: CalendarClock, tone: "value" },
  "revenue-splitter": { category: "Finance", icon: Split, tone: "action" },
  "one-time-reward": { category: "Rewards", icon: Gift, tone: "condition" },
} as const;

export const toneClasses = {
  action: "bg-action-tint text-action",
  trigger: "bg-trigger-tint text-trigger",
  value: "bg-value-tint text-value",
  condition: "bg-condition-tint text-condition",
} as const;

function actionKinds(steps: DraftStep[]): DraftStep["kind"][] {
  return steps.flatMap((step) => {
    if (step.kind === "if") return [...actionKinds(step.then), ...actionKinds(step.otherwise)];
    return blockCatalog[step.kind].category === "Action" ? [step.kind] : [];
  });
}

function chainName(id: string | null) {
  return Object.values(testnets).find((chain) => String(chain.id) === id)?.name ?? "Network required";
}

export function getTemplatePresentation(id: string, draft: DraftContent) {
  const category = categories[id as keyof typeof categories] ?? { category: "Workflow", icon: Workflow, tone: "trigger" as const };
  const kinds = actionKinds(draft.steps);
  const unique = [...new Set(kinds)];
  const does = unique.map((kind) => {
    const count = kinds.filter((item) => item === kind).length;
    const label = kind === "pause" ? "Pause" : blockCatalog[kind].label;
    return count > 1 ? `${label} ×${count}` : label;
  }).join(" · ") || "No action";
  const origin = draft.trigger?.kind === "scheduled" ? testnets[5318007].name : chainName(draft.trigger?.chainId ?? null);
  const destination = chainName(draft.destinationChainId);
  return {
    ...category,
    when: draft.trigger ? blockCatalog[draft.trigger.kind].label : "Trigger required",
    does,
    networks: origin === destination ? origin : `${origin} → ${destination}`,
  };
}
