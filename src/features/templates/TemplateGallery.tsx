"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { WorkflowBlocks } from "@/components/blocks/WorkflowBlocks";
import { createDraft } from "@/lib/storage/drafts";
import { automaticSavings } from "./automatic-savings";
import { crossChainPayment } from "./cross-chain-payment";
import { largeTransactionMonitor } from "./large-transaction-monitor";

const templates = [automaticSavings, largeTransactionMonitor, crossChainPayment];

export function TemplateGallery() {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const previewBody = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const creating = useRef(false);
  const [template, setTemplate] = useState<(typeof templates)[number]>(templates[0]);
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
    <section aria-labelledby="templates-title" className="space-y-3">
      <h2 id="templates-title" className="text-xl font-semibold tracking-tight">Templates</h2>
      <div className="grid gap-3 md:grid-cols-3">
        {templates.map((item) => (
          <article key={item.id} className="space-y-3 rounded-xl border border-foreground/15 p-4">
            <h3 className="font-semibold">{item.title}</h3>
            <p className="text-sm text-foreground/70">{item.summary}</p>
            <button
              type="button"
              aria-haspopup="dialog"
              aria-label={`Preview ${item.title}`}
              className="rounded-lg border border-foreground/20 px-3 py-2 text-sm font-semibold hover:bg-foreground/5"
              onClick={(event) => {
                opener.current = event.currentTarget;
                setTemplate(item);
                setStatus("idle");
                dialog.current?.showModal();
                if (previewBody.current) previewBody.current.scrollTop = 0;
              }}
            >
              Preview template
            </button>
          </article>
        ))}
      </div>

      <dialog
        ref={dialog}
        aria-labelledby="template-title"
        aria-describedby="template-summary"
        className="fixed inset-y-0 start-auto end-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden border-foreground/15 bg-background text-foreground backdrop:bg-black/50 sm:max-w-xl sm:border-s"
        onCancel={(event) => {
          if (creating.current) event.preventDefault();
        }}
        onClose={() => opener.current?.focus()}
      >
        <div className="flex h-full min-h-0 flex-col">
          <header className="flex items-start justify-between gap-4 border-b border-foreground/15 p-4 sm:p-6">
            <div className="min-w-0 space-y-1">
              <h2 id="template-title" className="text-xl font-semibold tracking-tight">{template.title}</h2>
              <p id="template-summary" className="text-sm text-foreground/70">{template.summary}</p>
            </div>
            <button
              type="button"
              className="rounded-md border border-foreground/20 px-2 py-1.5 text-sm disabled:opacity-60"
              disabled={status === "creating"}
              onClick={() => dialog.current?.close()}
            >
              Close
            </button>
          </header>
          <div ref={previewBody} key={template.id} className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-4 sm:p-6">
            <section aria-labelledby="template-setup">
              <h3 id="template-setup" className="font-semibold">What you’ll need</h3>
              <ul className="mt-2 list-disc space-y-1 ps-5 text-sm text-foreground/75">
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
            <WorkflowBlocks mode="preview" draft={template.draft} />
          </div>
          <footer className="flex flex-wrap items-center justify-end gap-3 border-t border-foreground/15 p-4 sm:px-6">
            {status === "failed" && <p role="alert" className="me-auto text-sm">The draft could not be saved. Try again.</p>}
            <button
              type="button"
              className="rounded-xl bg-foreground px-4 py-2.5 text-sm font-semibold text-background disabled:opacity-60"
              disabled={status === "creating"}
              onClick={useTemplate}
            >
              {status === "creating" ? "Creating draft…" : "Use Template"}
            </button>
          </footer>
        </div>
      </dialog>
    </section>
  );
}
