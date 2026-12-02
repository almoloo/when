import { ArrowDownToLine, ArrowRight, ArrowUpFromLine, Circle, Clock, Search, Wallet, Zap } from "lucide-react";
import { blockCatalog } from "@/lib/workflow/block-catalog";
import { automaticSavings } from "@/features/templates/automatic-savings";

const triggerOptions = [
  { block: blockCatalog.tokenReceived, description: "When tokens arrive", icon: ArrowDownToLine, selected: true },
  { block: blockCatalog.tokenSent, description: "When tokens are sent", icon: ArrowUpFromLine, selected: false },
  { block: blockCatalog.scheduled, description: "On a configured schedule", icon: Clock, selected: false },
];

export function TriggerPickerPreview() {
  return (
    <div className="w-full max-w-[300px] rounded-xl border border-border-strong bg-card p-3 shadow-[0_12px_36px_rgb(0_0_0_/_0.25)]">
      <p className="text-[13px] font-semibold">Choose a trigger</p>
      <p className="mt-1 text-xs text-muted-foreground">What should start your flow?</p>
      <div className="mt-3 flex items-center gap-2 rounded-lg border border-border-strong bg-background px-2.5 py-2 text-xs text-muted-foreground">
        <Search aria-hidden="true" className="size-4" /> Search triggers...
      </div>
      <div className="mt-2 space-y-1">
        {triggerOptions.map(({ block, description, icon: Icon, selected }) => (
          <div key={block.label} className={`flex items-center gap-2 rounded-lg border p-2 ${selected ? "border-trigger/40 bg-trigger-tint" : "border-transparent"}`}>
            <span aria-hidden="true" className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${selected ? "bg-trigger-tint text-trigger" : "bg-secondary text-muted-foreground"}`}><Icon className="size-4" /></span>
            <span className="min-w-0 flex-1"><span className="block text-xs font-medium">{block.label}{selected && <span className="sr-only">, selected</span>}</span><span className="block text-[11px] leading-4 text-muted-foreground">{description}</span></span>
            {selected && <span aria-hidden="true" className="size-3 rounded-full border-[3px] border-trigger" />}
          </div>
        ))}
      </div>
    </div>
  );
}

export function ActivationReviewPreview() {
  return (
    <div className="w-full max-w-[300px] rounded-xl border border-border-strong bg-card p-4 shadow-[0_12px_36px_rgb(0_0_0_/_0.25)]">
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-trigger-tint text-trigger"><Wallet className="size-4" /></span>
        <div><p className="text-[13px] font-semibold">Review your flow</p><p className="mt-0.5 text-xs text-muted-foreground">{automaticSavings.title}</p></div>
      </div>
      <div className="mt-3 space-y-2 border-t border-border pt-3 text-xs">
        <div className="flex justify-between gap-3"><span className="text-muted-foreground">Network</span><span>Base Sepolia</span></div>
        <div className="flex items-center justify-between gap-3"><span className="text-muted-foreground">Environment</span><span className="rounded-md bg-trigger-tint px-2 py-1 text-trigger">Testnet</span></div>
      </div>
      <div className="mt-3 space-y-2 border-t border-border pt-3 text-xs text-foreground/80">
        <p className="flex items-center gap-2"><Circle aria-hidden="true" className="size-3 text-muted-foreground" />Review token permissions</p>
        <p className="flex items-center gap-2"><Circle aria-hidden="true" className="size-3 text-muted-foreground" />Review required funding</p>
      </div>
      <div className="mt-4 flex items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2.5 text-xs font-semibold text-primary-foreground"><Zap aria-hidden="true" className="size-4" />Review &amp; activate <ArrowRight aria-hidden="true" className="size-4" /></div>
      <p className="mt-2 text-center text-[11px] text-muted-foreground">Illustrative activation preview</p>
    </div>
  );
}

export function AutomaticSavingsPreview() {
  const blocks = [automaticSavings.draft.trigger, ...automaticSavings.draft.steps];
  const styles = {
    Trigger: "bg-trigger-tint text-trigger",
    Data: "bg-value-tint text-value",
    Action: "bg-action-tint text-action",
    Logic: "bg-condition-tint text-condition",
  };

  return (
    <div className="w-full max-w-[300px]">
      <div className="mb-2 flex items-center justify-between gap-2 text-xs"><span className="font-semibold">{automaticSavings.title}</span><span className="text-muted-foreground">Example</span></div>
      <div>
        {blocks.map((block, index) => {
          const { label, category } = blockCatalog[block.kind];
          return (
            <div key={block.id}>
              {index > 0 && <div aria-hidden="true" className="mx-auto h-3 w-px bg-border-strong" />}
              <div className="flex items-center gap-2 rounded-lg border border-border-strong bg-card p-2">
                <span aria-hidden="true" className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${styles[category]}`}><span className="size-2 rounded-full bg-current" /></span>
                <span className="min-w-0 flex-1"><span className={`block text-[10px] font-semibold uppercase tracking-wide ${styles[category].split(" ")[1]}`}>{category}</span><span className="block text-xs font-medium">{label}</span></span>
                {block.kind === "getEventData" && <span className="font-mono text-[11px] text-muted-foreground">amount</span>}
                {block.kind === "calculate" && <span className="font-mono text-[11px] text-muted-foreground">10%</span>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
