"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { WorkflowBlocks } from "@/components/blocks/WorkflowBlocks";
import { DeploymentReview } from "@/features/deployment/DeploymentReview";
import { compileDraft } from "@/lib/workflow/draft";
import { EditorStructure } from "./EditorStructure";
import { diagnosticLabel } from "./diagnostic-label";
import type { DraftRead } from "@/lib/storage/draft-record";
import { createDraft, getDraft, saveDraft } from "@/lib/storage/drafts";
import type { DraftContent, DraftRecord } from "@/lib/workflow/draft-schema";

type OpenState = DraftRead | { status: "loading" | "failed" };
type SaveStatus = "saved" | "saving" | "failed" | "conflict" | "missing" | "unsupported";

const saveCopy = "rounded-lg border border-foreground/20 px-3 py-2 text-sm font-medium disabled:opacity-60";
const saveMessages: Record<SaveStatus, string> = {
  saved: "Saved on this device",
  saving: "Saving…",
  failed: "This change could not be saved.",
  conflict: "This draft was saved elsewhere. Your edits are still open here.",
  missing: "The stored draft is missing. Your edits are still open here.",
  unsupported: "The stored draft is unreadable. Your edits are still open here.",
};

export function DraftEditor({ id }: { id: string }) {
  const [state, setState] = useState<OpenState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    getDraft(id).then(
      (result) => { if (active) setState(result); },
      () => { if (active) setState({ status: "failed" }); },
    );
    return () => { active = false; };
  }, [id, attempt]);

  function reopen() {
    setState({ status: "loading" });
    setAttempt((value) => value + 1);
  }

  if (state.status === "loading") return <div className="rounded-xl border border-border bg-surface-raised p-6"><p role="status" className="text-muted-foreground">Opening draft…</p></div>;
  if (state.status === "ready") return <OpenDraft initial={state.record} reopen={reopen} />;

  const title = {
    failed: "Draft could not be opened",
    missing: "Draft not found",
    unsupported: "This draft format could not be read",
  }[state.status];
  const description = {
    failed: "Check that this browser allows local storage and try again.",
    missing: "Drafts can be reopened in the browser where you created them.",
    unsupported: "The original record is still saved in this browser.",
  }[state.status];

  return (
    <section className="mx-auto max-w-xl space-y-3 rounded-xl border border-border bg-surface-raised p-6">
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      <p role={state.status === "failed" ? "alert" : undefined} className="text-foreground/70">{description}</p>
      <div className="flex flex-wrap items-center gap-4">
        {state.status === "failed" && <button type="button" onClick={reopen} className={saveCopy}>Retry</button>}
        <Link href="/app" className="text-sm font-medium underline">All drafts</Link>
      </div>
    </section>
  );
}

function OpenDraft({ initial, reopen }: { initial: DraftRecord; reopen: () => void }) {
  const router = useRouter();
  const [content, setContent] = useState(initial.content);
  const [preview, setPreview] = useState(false);
  const compiled = useMemo(() => compileDraft(content), [content]);
  const [status, setStatus] = useState<SaveStatus>("saved");
  const [copyState, setCopyState] = useState<"idle" | "copying" | "failed">("idle");
  const latest = useRef(initial.content);
  const saved = useRef({ revision: initial.revision, content: initial.content });
  const saving = useRef(false);
  const blocked = useRef(false);
  const copying = useRef(false);

  async function flush() {
    if (saving.current || blocked.current) return;
    saving.current = true;
    try {
      while (saved.current.content !== latest.current) {
        const content = latest.current;
        setStatus("saving");
        const result = await saveDraft(initial.id, saved.current.revision, content);
        setStatus(result.status);
        if (result.status !== "saved") {
          blocked.current = true;
          return;
        }
        saved.current = { revision: result.record.revision, content };
      }
    } catch {
      blocked.current = true;
      setStatus("failed");
    } finally {
      saving.current = false;
    }
  }

  function edit(next: DraftContent) {
    latest.current = next;
    setContent(next);
    void flush();
  }

  async function makeCopy() {
    if (copying.current) return;
    copying.current = true;
    setCopyState("copying");
    try {
      const record = await createDraft(latest.current);
      router.replace(`/app/${record.id}`);
    } catch {
      copying.current = false;
      setCopyState("failed");
    }
  }

  const needsRecovery = status !== "saving" && status !== "saved";
  return (
    <section aria-labelledby="editor-title" className="space-y-6">
      <header className="space-y-3 border-b border-border bg-surface-raised px-4 py-5 sm:px-6 min-[701px]:sticky min-[701px]:top-16 min-[701px]:z-30 md:top-[72px] [@media(max-height:650px)]:static">
        <p className="text-sm text-muted-foreground"><Link href="/app" className="underline">All drafts</Link> / Edit flow</p>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 id="editor-title" className="sr-only">{preview ? content.title.trim() || "Untitled Flow" : "Edit flow"}</h1>
          {preview ? <p className="text-2xl font-semibold">{content.title.trim() || "Untitled Flow"}</p> : <label className="min-w-0 basis-full sm:flex-1">
            <span className="sr-only">Flow name</span>
            <input value={content.title} disabled={copyState === "copying"} onChange={(event) => edit({ ...content, title: event.target.value })}
              placeholder="Untitled Flow" className="min-h-11 w-full rounded-lg border border-transparent bg-transparent px-1 py-1 text-2xl font-semibold tracking-tight focus-visible:border-input focus-visible:outline-2 focus-visible:outline-ring" />
          </label>}
          <button type="button" className={`${saveCopy} min-h-11 w-full bg-primary text-primary-foreground sm:w-auto`} onClick={() => setPreview((open) => !open)}>
            {preview ? "Back to editing" : "Preview flow"}
          </button>
        </div>
        <p role="status" className="text-sm text-foreground/70">{saveMessages[status]}</p>
      </header>
      {needsRecovery && (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-warning bg-warning-tint p-4">
          <p className="w-full text-sm">{saveMessages[status]}</p>
          {status === "failed" && (
            <button
              type="button"
              className={saveCopy}
              disabled={copyState === "copying"}
              onClick={() => {
                blocked.current = false;
                void flush();
              }}
            >
              Retry save
            </button>
          )}
          {status === "conflict" && (
            <button type="button" className={saveCopy} disabled={copyState === "copying"} onClick={reopen}>
              Discard edits and reload
            </button>
          )}
          <button type="button" className={saveCopy} disabled={copyState === "copying"} onClick={makeCopy}>
            {copyState === "copying" ? "Saving copy…" : "Save as a new draft"}
          </button>
          {copyState === "failed" && <p role="alert">The new draft could not be saved. Try again.</p>}
        </div>
      )}
      {preview ? (
        <div className="space-y-4">
          <div><p className="text-xs font-semibold tracking-wider text-trigger">FLOW PREVIEW · TESTNET ONLY</p><h2 className="mt-2 text-xl font-semibold">Review your configuration before deployment.</h2></div>
          <section aria-label="Configuration review" className={`space-y-2 rounded-xl border p-4 text-sm ${compiled.ok ? "border-border bg-surface-raised" : "border-warning bg-warning-tint"}`}>
            <p className="font-semibold">{compiled.ok ? "Workflow configuration validated" : "Changes needed"}</p>
            <p className="text-foreground/70">Local draft preview. On-chain setup and funding are checked during deployment.</p>
            {content.policies.some(({ kind }) => kind === "deposit") &&
              <p className="text-foreground/70">Vault setup unverified.</p>}
            {!compiled.ok && <ul className="list-disc space-y-1 ps-5">
              {compiled.diagnostics.map(({ blockId, field, message }, index) => {
                const policy = /^policies\.(\d+)/.exec(field ?? "");
                const location = blockId ? `Block ${blockId} · ` : policy ? `Policy ${Number(policy[1]) + 1} · ` : "";
                const label = diagnosticLabel(field, content, blockId);
                return <li key={index}>{location}{label ? `${label} · ` : ""}{message === "Invalid input: expected string, received null" ? "Enter a value" : message}</li>;
              })}
            </ul>}
          </section>
          <section className="space-y-3 rounded-2xl border border-border bg-surface-raised p-4"><h2 className="text-lg font-semibold">Workflow</h2><WorkflowBlocks mode="preview" presentation="editor" draft={content} /></section>
          <DeploymentReview draftId={initial.id} workflow={compiled.ok ? compiled.workflow : null} />
        </div>
      ) : (
        <EditorStructure draft={content} diagnostics={compiled.ok ? [] : compiled.diagnostics}
          onChange={edit} disabled={copyState === "copying"} />
      )}

    </section>
  );
}
