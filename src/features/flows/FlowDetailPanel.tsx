import { Info } from "lucide-react";
import type { ReactNode } from "react";

export function FlowDetailPanel({ id, title, description, children }: {
  id: string; title: string; description: string; children: ReactNode;
}) {
  return <section id={id} aria-labelledby={`${id}-title`} className="min-w-0 scroll-mt-24 rounded-xl border border-border bg-surface-raised">
    <header className="border-b border-border p-4 sm:p-5">
      <h2 id={`${id}-title`} className="text-lg font-semibold tracking-tight sm:text-xl">{title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
    </header>
    <div className="space-y-4 p-4 sm:p-5">{children}</div>
  </section>;
}

export function DetailInfo({ children }: { children: ReactNode }) {
  return <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
    <Info size={15} aria-hidden="true" className="mt-0.5 shrink-0 text-trigger" /> {children}
  </p>;
}

export function DetailRows({ rows }: { rows: { label: string; value: ReactNode }[] }) {
  return <dl className="divide-y divide-border text-sm">
    {rows.map(({ label, value }) => <div key={label} className="grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] items-baseline gap-2 py-2.5 first:pt-0 last:pb-0">
      <dt className="min-w-0 wrap-anywhere text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-end wrap-anywhere">{value}</dd>
    </div>)}
  </dl>;
}
