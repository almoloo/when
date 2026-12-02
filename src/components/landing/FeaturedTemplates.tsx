import { Activity, ArrowDownToLine, ArrowLeftRight, ArrowRight, Bell, Calculator, GitBranch, Pencil, Vault, Wallet } from "lucide-react";
import { testnets } from "../../config/chains";
import { priorityTemplates } from "../../features/templates/priority-templates";
import { blockCatalog, type DraftBlock } from "../../lib/workflow/block-catalog";
import type { DraftStep } from "../../lib/workflow/draft-schema";

const presentation = {
  "automatic-savings": {
    category: "Savings", icon: Vault, glow: "var(--action)", accent: "text-action bg-action-tint border-action/20",
    summary: "Set aside a percentage of incoming tokens in an approved savings vault.",
    note: "Requires vault approval and spending permissions.", middle: "calculate", action: "deposit",
  },
  "large-transaction-monitor": {
    category: "Monitoring", icon: Activity, glow: "var(--trigger)", accent: "text-trigger bg-trigger-tint border-trigger/20",
    summary: "Watch for large token transfers and record an alert on-chain.",
    note: "On-chain alerts, not push notifications.", middle: "compare", action: "alert",
  },
  "cross-chain-payment": {
    category: "Payments", icon: ArrowLeftRight, glow: "var(--value)", accent: "text-value bg-value-tint border-value/20",
    summary: "React to a qualifying transfer on one chain and request a payment on another.",
    note: "Requires destination funding. Does not bridge tokens.", middle: "compare", action: "transfer",
  },
} as const;

const categoryStyles = {
  Trigger: "text-trigger bg-trigger-tint",
  Data: "text-value bg-value-tint",
  Logic: "text-condition bg-condition-tint",
  Action: "text-action bg-action-tint",
} as const;

function findStep(steps: readonly DraftStep[], kind: string): DraftStep | undefined {
  for (const step of steps) {
    if (step.kind === kind) return step;
    if (step.kind === "if") {
      const match = findStep(step.then, kind);
      if (match) return match;
    }
  }
}

function Block({ block, conditional = false }: { block: DraftBlock; conditional?: boolean }) {
  const { label, category } = blockCatalog[block.kind];
  const Icon = category === "Trigger" ? ArrowDownToLine : category === "Data" ? Calculator : category === "Logic" ? GitBranch : block.kind === "alert" ? Bell : ArrowRight;
  return (
    <li className="flex items-center gap-2 rounded-lg border border-border bg-card p-2">
      <span className={`flex size-8 shrink-0 items-center justify-center rounded-md ${categoryStyles[category]}`}><Icon aria-hidden="true" className="size-4" /></span>
      <span className="min-w-0">
        <span className={`block text-[10px] font-semibold uppercase tracking-wide ${categoryStyles[category].split(" ")[0]}`}>{category}</span>
        <span className="block text-sm font-medium leading-tight">{label}</span>
        {conditional && <span className="block text-xs text-muted-foreground">If conditions match</span>}
      </span>
    </li>
  );
}

function networkName(chainId: string | null) {
  return Object.values(testnets).find((network) => String(network.id) === chainId)?.name ?? "Network not set";
}

export function FeaturedTemplates() {
  return (
    <>
      <ul className="mt-6 grid gap-4 lg:mt-8 lg:grid-cols-3">
        {priorityTemplates.map((template) => {
          const config = presentation[template.id as keyof typeof presentation];
          if (!config) return null;
          const Icon = config.icon;
          const trigger = template.draft.trigger;
          const middle = findStep(template.draft.steps, config.middle);
          const action = findStep(template.draft.steps, config.action);
          const origin = networkName(trigger?.chainId ?? null);
          const destination = networkName(template.draft.destinationChainId);
          return (
            <li key={template.id} className="min-w-0">
              <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-surface-raised">
                <div className="flex flex-1 flex-col p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-3">
                    <span className={`flex size-11 items-center justify-center rounded-[10px] border ${config.accent}`}><Icon aria-hidden="true" className="size-[22px]" /></span>
                    <span className="text-xs font-medium text-muted-foreground">{config.category}</span>
                  </div>
                  <h3 className="mt-5 text-xl leading-tight font-semibold tracking-tight">{template.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{config.summary}</p>
                </div>
                <div className="px-4 pb-4">
                  <div
                    className="min-h-[280px] rounded-xl border border-border bg-background p-4"
                    style={{
                      backgroundImage: `radial-gradient(ellipse at 50% 35%, color-mix(in srgb, ${config.glow} 5%, transparent), transparent 70%), radial-gradient(color-mix(in srgb, var(--muted-foreground) 18%, transparent) 0.7px, transparent 0.7px)`,
                      backgroundSize: "auto, 14px 14px",
                    }}
                  >
                    <p className="mb-3 text-[10px] font-semibold tracking-widest text-muted-foreground">FLOW AT A GLANCE</p>
                    <ol>
                      {trigger && <Block block={trigger} />}
                      <li className="py-1 ps-4 text-xs text-muted-foreground">⋮ <span>Steps omitted</span></li>
                      {middle && <Block block={middle} />}
                      <li className="py-1 ps-4 text-xs text-muted-foreground">{template.id === "automatic-savings" ? "│" : "⋮ Steps omitted"}</li>
                      {action && <Block block={action} conditional={template.id !== "automatic-savings"} />}
                    </ol>
                  </div>
                </div>
                <footer className="border-t border-border px-5 py-4 text-xs sm:px-6">
                  <div className="flex flex-wrap items-center gap-2 font-medium">
                    <span>{origin}</span>
                    {origin !== destination && <><ArrowRight aria-label="to" className="size-3.5 text-muted-foreground" /><span>{destination}</span></>}
                    <span className="rounded-md border border-border-strong px-2 py-1 text-muted-foreground">Testnet</span>
                  </div>
                  <p className="mt-2 leading-relaxed text-muted-foreground">{config.note}</p>
                </footer>
              </article>
            </li>
          );
        })}
      </ul>
      <div className="mt-6 flex flex-wrap justify-center gap-x-8 gap-y-3 text-sm text-muted-foreground">
        <span className="flex items-center gap-2"><Pencil aria-hidden="true" className="size-4" />Customize your flow before activation</span>
        <span className="flex items-center gap-2"><Wallet aria-hidden="true" className="size-4" />No wallet needed to explore</span>
      </div>
    </>
  );
}
