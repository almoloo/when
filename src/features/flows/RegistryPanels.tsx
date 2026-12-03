import { ArrowRight, Plus, RefreshCw, TriangleAlert, Zap } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Button } from "../../components/ui/button";

export const flowGrid = "grid grid-cols-1 gap-4 lg:grid-cols-2";

export function RefreshButton({ fetching, onRefresh, retry = false }: {
  fetching: boolean;
  onRefresh: () => void;
  retry?: boolean;
}) {
  return (
    <Button type="button" variant="outline" className="shrink-0 rounded-lg bg-surface-raised font-medium"
      disabled={fetching} onClick={onRefresh}>
      <RefreshCw aria-hidden="true" size={16} className={fetching ? "motion-safe:animate-spin" : undefined} />
      {fetching ? "Refreshing…" : retry ? "Retry" : "Refresh"}
    </Button>
  );
}

function RegistryPanel({ title, description, graphic, action, helper, error = false }: {
  title: string;
  description: string;
  graphic: ReactNode;
  action: ReactNode;
  helper: string;
  error?: boolean;
}) {
  return (
    <div className="flex min-h-[350px] flex-col items-center justify-center rounded-2xl border border-dashed border-border-strong bg-surface-raised px-[18px] py-10 text-center lg:px-6 lg:py-14">
      <div aria-hidden="true" className="mb-6">{graphic}</div>
      <div role={error ? "alert" : undefined}>
        <h3 className="text-[21px] leading-tight font-semibold tracking-tight lg:text-2xl">{title}</h3>
        <p className="mt-3 max-w-[390px] text-sm leading-relaxed text-muted-foreground">{description}</p>
      </div>
      <div className="mt-7">{action}</div>
      <p className="mt-4 text-xs leading-relaxed text-muted-foreground">{helper}</p>
    </div>
  );
}

export function EmptyRegistry() {
  return (
    <RegistryPanel title="No deployed flows yet."
      description="Your automations will appear here once they’re deployed. Start with a blank flow or customize a template in the builder."
      graphic={<div className="grid justify-items-center">
        <span className="grid h-9 w-14 place-items-center rounded-[10px] border-2 border-ring bg-card text-ring"><Zap size={22} fill="currentColor" /></span>
        <span className="grid size-5 place-items-center rounded-full border border-input bg-card text-ring"><Plus size={12} /></span>
        <span className="grid h-9 w-14 place-items-center rounded-[10px] border-2 border-dashed border-border-strong bg-card text-muted-foreground"><ArrowRight size={20} /></span>
      </div>}
      action={<Button asChild className="rounded-lg"><Link href="/app">Go to drafts <ArrowRight aria-hidden="true" size={16} /></Link></Button>}
      helper="You can start building without a wallet." />
  );
}

export function RegistryError({ fetching, onRetry }: { fetching: boolean; onRetry: () => void }) {
  return (
    <RegistryPanel error title="Couldn’t load your flows."
      description="The workflow registry could not be read. Try again to reload the workflows for this wallet."
      graphic={<span className="grid size-[76px] place-items-center rounded-[20px] border border-destructive/20 bg-destructive-tint text-destructive"><TriangleAlert size={30} /></span>}
      action={<RefreshButton fetching={fetching} onRefresh={onRetry} retry />}
      helper="Your deployed automations are not changed by this read error." />
  );
}

function SkeletonBar({ className }: { className: string }) {
  return <div className={`rounded-md bg-secondary ${className}`} />;
}

export function RegistrySkeletons({ count }: { count: number }) {
  return (
    <div aria-hidden="true" className={flowGrid}>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="rounded-xl border border-border bg-surface-raised">
          <div className="space-y-4 p-4 lg:p-5">
            <div className="flex items-center gap-3">
              <SkeletonBar className="size-10 shrink-0" />
              <div className="min-w-0 flex-1 space-y-2">
                <SkeletonBar className="h-3 w-3/5 max-w-32" />
                <SkeletonBar className="h-2 w-1/2 max-w-24" />
              </div>
              <SkeletonBar className="h-3 w-14 shrink-0" />
            </div>
            <SkeletonBar className="h-3 w-1/2" />
            <div className="grid grid-cols-2 gap-4 border-y border-border py-3.5">
              {[0, 1].map((column) => <div key={column} className="space-y-2">
                <SkeletonBar className="h-2 w-4/5" /><SkeletonBar className="h-4 w-3/5" />
              </div>)}
            </div>
            <SkeletonBar className="h-3 w-24" />
            <div className="divide-y divide-border rounded-lg border border-border bg-background px-3">
              {[0, 1].map((chain) => <div key={chain} className="space-y-3 py-3">
                <SkeletonBar className="h-2.5 w-2/5" />
                <div className="grid grid-cols-2 gap-4">
                  {[0, 1].map((column) => <div key={column} className="space-y-2">
                    <SkeletonBar className="h-2 w-4/5" /><SkeletonBar className="h-3 w-3/5" />
                  </div>)}
                </div>
              </div>)}
            </div>
          </div>
          <div className="border-t border-border px-4 py-4 lg:px-5"><SkeletonBar className="h-3 w-16" /></div>
        </div>
      ))}
    </div>
  );
}
