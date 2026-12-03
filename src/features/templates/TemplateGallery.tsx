"use client";

import { ArrowRight, ArrowRightCircle, Info, List, LoaderCircle, Workflow, X, Zap } from "lucide-react";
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
      dialog.current?.close();
      creating.current = false;
      setStatus("idle");
      router.push(`/app/${record.id}`);
    } catch {
      creating.current = false;
      setStatus("failed");
    }
  }

  const presentation = getTemplatePresentation(template.id, template.draft);
  const TemplateIcon = presentation.icon;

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
        className="fixed inset-y-0 start-auto end-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden [@media(max-height:560px)]:overflow-y-auto border-border bg-surface-raised text-foreground backdrop:bg-black/60 backdrop:backdrop-blur-[2px] sm:max-w-[560px] sm:border-s"
        onKeyDown={(event) => {
          if (event.key !== "Tab") return;
          const controls = Array.from(event.currentTarget.querySelectorAll<HTMLElement>("button:not(:disabled), textarea:not(:disabled)"));
          if (controls.length === 0) return;
          const first = controls[0];
          const last = controls[controls.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        }}
        onCancel={(event) => {
          if (creating.current) event.preventDefault();
        }}
        onClose={() => opener.current?.focus()}
      >
        <div className="flex h-full min-h-0 flex-col [@media(max-height:560px)]:h-auto">
          <header className="space-y-3 border-b border-border p-4 sm:p-6">
            <div className="flex items-center justify-between gap-4">
              <p className="text-[11px] font-medium tracking-[0.12em] text-muted-foreground">TEMPLATE PREVIEW</p>
              <button type="button" className="flex min-h-11 items-center gap-2 rounded-md border border-input px-3 text-sm focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-60" disabled={status === "creating"} onClick={() => dialog.current?.close()}>
                <X size={16} aria-hidden="true" /> Close
              </button>
            </div>
            <div className="flex min-w-0 items-center gap-3">
              <span className={`flex size-10 shrink-0 items-center justify-center rounded-lg sm:size-12 sm:rounded-xl ${toneClasses[presentation.tone]}`}><TemplateIcon size={24} aria-hidden="true" /></span>
              <h2 id="template-title" className="min-w-0 text-[22px] leading-tight font-semibold tracking-tight sm:text-[26px]">{template.title}</h2>
            </div>
            <p id="template-summary" className="text-sm leading-relaxed text-muted-foreground">{template.summary}</p>
            <p className="text-xs leading-relaxed text-muted-foreground">{presentation.networks.includes(" → ") ? <><span className="sr-only">Trigger network: {presentation.networks.split(" → ")[0]}. Action network: {presentation.networks.split(" → ")[1]}. </span><span aria-hidden="true">{presentation.networks}</span></> : presentation.networks} · Testnet</p>
          </header>
          <div ref={previewBody} key={template.id} className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-4 sm:p-6 [@media(max-height:560px)]:overflow-visible">
            <section aria-labelledby="template-setup">
              <h3 id="template-setup" className="flex items-center gap-2 font-semibold"><List size={18} className="text-muted-foreground" aria-hidden="true" />What you’ll need</h3>
              <ol role="list" className="mt-3 rounded-xl border border-border bg-card px-3 sm:px-4">
                {template.requirements.map((requirement, index) => <li key={requirement} role="listitem" className="flex gap-3 border-b border-border py-3 text-sm leading-relaxed last:border-b-0"><span aria-hidden="true" className="font-mono text-xs leading-6 text-muted-foreground">{String(index + 1).padStart(2, "0")}</span><span>{requirement}</span></li>)}
              </ol>
              {template.id === "cross-chain-payment" && <p className="mt-3 flex gap-2 rounded-lg bg-accent p-3 text-sm leading-relaxed text-foreground"><Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" />The callback requests a destination action. It does not bridge tokens.</p>}
              {"setup" in template && template.setup.length > 0 && <div className="mt-4 rounded-xl border border-border bg-card p-4"><h4 className="text-sm font-semibold">Setup addresses</h4>{template.setup.map(({ label, value }) => <label key={label} className="mt-3 block min-w-0 text-sm font-medium">{label}<textarea readOnly rows={2} value={value} className="mt-1 block w-full resize-none rounded-lg border border-input bg-background p-2 font-mono text-xs leading-relaxed break-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" /></label>)}</div>}
            </section>
            <section aria-labelledby="preview-workflow" className="border-t border-border pt-5 sm:pt-6"><h3 id="preview-workflow" className="flex items-center gap-2 font-semibold"><Workflow size={18} className="text-muted-foreground" aria-hidden="true" />Workflow</h3><p className="mt-1 text-xs text-muted-foreground">Required parameters are configured in the editor.</p><div className="mt-3 min-w-0 rounded-xl border border-border bg-background p-2 sm:p-4"><WorkflowBlocks mode="preview" presentation="editor" draft={template.draft} /></div></section>
          </div>
          <footer className="shrink-0 space-y-3 border-t border-border p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6">
            {status === "failed" && <p role="alert" className="rounded-lg border border-destructive/25 bg-destructive/10 p-3 text-sm text-destructive">The draft could not be saved. Try again.</p>}
            <Button type="button" className="relative min-h-12 w-full" disabled={status === "creating"} onClick={useTemplate}>
              {status === "creating" ? <><LoaderCircle size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />Creating draft…</> : <>Use Template <ArrowRight size={16} className="absolute right-4" aria-hidden="true" /></>}
            </Button>
            <p className="text-center text-xs text-muted-foreground">Creates an editable draft in your browser.</p>
          </footer>
        </div>
      </dialog>
    </section>
  );
}
