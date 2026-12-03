"use client";

import { ArrowRight, ArrowRightCircle, Info, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getTemplatePresentation, toneClasses } from "./template-presentation";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { WorkflowBlocks } from "@/components/blocks/WorkflowBlocks";
import { createDraft } from "@/lib/storage/drafts";
import { templateCatalog } from "./template-catalog";

export function TemplateGallery() {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const previewBody = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const creating = useRef(false);
  const [template, setTemplate] = useState<(typeof templateCatalog)[number]>(templateCatalog[0]);
  const [status, setStatus] = useState<"idle" | "creating" | "failed">("idle");

  async function useTemplate() {
    if (creating.current) return;
    creating.current = true;
    setStatus("creating");

    try {
      const record = await createDraft(template.draft);
      router.push(`/app/${record.id}`);
    } catch {
      creating.current = false;
      setStatus("failed");
    }
  }

  return (
    <section aria-labelledby="templates-title" className="space-y-5 border-t border-border pt-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 id="templates-title" className="scroll-mt-24 text-2xl font-semibold tracking-tight">Templates <span className="ml-1 rounded-md bg-card px-2 py-1 font-mono text-xs text-muted-foreground">{templateCatalog.length}</span></h2><p className="mt-1 text-sm text-muted-foreground">Ready-made flows. Endless ways to make them yours.</p></div>
        <p className="text-xs text-muted-foreground"><span className="mr-2 inline-block size-1.5 rounded-full bg-trigger" aria-hidden="true" />Testnet only</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {templateCatalog.map((item) => {
          const detail = getTemplatePresentation(item.id, item.draft);
          const Icon = detail.icon;
          return <article key={item.id} className="flex min-w-0 flex-col rounded-xl border border-border bg-surface-raised">
            <div className="flex flex-1 flex-col p-5">
              <div className="flex items-center justify-between gap-3"><span className={`flex size-10 items-center justify-center rounded-lg ${toneClasses[detail.tone]}`}><Icon size={20} aria-hidden="true" /></span><span className="text-xs text-muted-foreground">{detail.category}</span></div>
              <h3 className="mt-4 text-lg leading-snug font-semibold">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.summary}</p>
              <dl className="mt-4 space-y-2 rounded-lg border border-border bg-background p-3 text-[13px]"><div className="grid grid-cols-[16px_44px_minmax(0,1fr)] items-start gap-2"><Zap size={15} className="text-trigger" aria-hidden="true" /><dt className="text-muted-foreground">When</dt><dd className="font-medium">{detail.when}</dd></div><div className="grid grid-cols-[16px_44px_minmax(0,1fr)] items-start gap-2"><ArrowRightCircle size={15} className="text-action" aria-hidden="true" /><dt className="text-muted-foreground">Does</dt><dd className="font-medium">{detail.does}</dd></div></dl>
              <p className="mt-4 text-xs leading-relaxed text-muted-foreground">{detail.networks.includes("→") ? <><span className="sr-only">Trigger network and action network: </span>{detail.networks}</> : detail.networks}</p>
            </div>
            <div className="border-t border-border px-3 py-1"><Button variant="ghost" type="button" aria-haspopup="dialog" aria-label={`Preview ${item.title}`} className="w-full justify-between text-left hover:text-trigger" onClick={(event) => { opener.current = event.currentTarget; setTemplate(item); setStatus("idle"); dialog.current?.showModal(); if (dialog.current) dialog.current.scrollTop = 0; if (previewBody.current) previewBody.current.scrollTop = 0; }}>Preview template <ArrowRight size={16} aria-hidden="true" /></Button></div>
          </article>;
        })}
      </div>
      <p className="flex gap-2 text-sm leading-relaxed text-muted-foreground"><Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" />All templates are editable. A wallet is only needed when you’re ready to activate a flow or manage it on-chain.</p>

      <dialog
        ref={dialog}
        aria-labelledby="template-title"
        aria-describedby="template-summary"
        className="fixed inset-y-0 start-auto end-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden [@media(max-height:500px)]:overflow-y-auto border-border bg-surface-raised text-foreground backdrop:bg-black/60 sm:max-w-[520px] sm:border-s"
        onCancel={(event) => {
          if (creating.current) event.preventDefault();
        }}
        onClose={() => opener.current?.focus()}
      >
        <div className="flex h-full min-h-0 flex-col [@media(max-height:500px)]:h-auto">
          <header className="flex items-start justify-between gap-4 border-b border-foreground/15 p-4 sm:p-6">
            <div className="min-w-0 space-y-1">
              <p className="text-[11px] font-medium tracking-[0.12em] text-trigger">TEMPLATE PREVIEW</p>
              <h2 id="template-title" className="text-2xl font-semibold tracking-tight">{template.title}</h2>
              <p id="template-summary" className="text-sm text-foreground/70">{template.summary}</p>
            <p className="text-xs text-muted-foreground">{getTemplatePresentation(template.id, template.draft).networks} · Testnet</p>
            </div>
            <button
              type="button"
              className="min-h-11 rounded-md border border-input px-3 text-sm focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-60"
              disabled={status === "creating"}
              onClick={() => dialog.current?.close()}
            >
              Close
            </button>
          </header>
          <div ref={previewBody} key={template.id} className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-4 sm:p-6 [@media(max-height:500px)]:overflow-visible">
            <section aria-labelledby="template-setup">
              <h3 id="template-setup" className="font-semibold">What you’ll need</h3>
              <ul className="mt-3 list-disc space-y-3 rounded-xl border border-border bg-card p-4 ps-9 text-sm leading-relaxed text-foreground/80">
                {template.requirements.map((requirement) => <li key={requirement}>{requirement}</li>)}
              </ul>
              {"setup" in template && template.setup.map(({ label, value }) => (
                <label key={label} className="mt-3 block text-sm">
                  {label}
                  <input
                    className="mt-1 block w-full rounded-md border border-foreground/20 px-2 py-1 font-mono text-xs"
                    readOnly
                    value={value}
                  />
                </label>
              ))}
            </section>
            <section aria-labelledby="preview-workflow"><h3 id="preview-workflow" className="mb-3 font-semibold">Workflow</h3><div className="rounded-xl border border-border bg-background p-3"><WorkflowBlocks mode="preview" draft={template.draft} /></div></section>
          </div>
          <footer className="space-y-3 border-t border-border p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6">
            <p className="text-xs text-muted-foreground">Creates an editable draft in your browser.</p>
            {status === "failed" && <p role="alert" className="text-sm text-destructive">The draft could not be saved. Try again.</p>}
            <Button type="button" className="w-full" disabled={status === "creating"} onClick={useTemplate}>
              {status === "creating" ? "Creating draft…" : "Use Template"}
            </Button>
          </footer>
        </div>
      </dialog>
    </section>
  );
}
