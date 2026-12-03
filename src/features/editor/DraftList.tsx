"use client";

import Link from "next/link";
import { ChevronRight, FileText, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createDraft, listDrafts } from "@/lib/storage/drafts";

type Listing = { status: "loading" | "failed" } | { status: "ready"; value: Awaited<ReturnType<typeof listDrafts>> };

export function DraftList() {
  const router = useRouter();
  const [listing, setListing] = useState<Listing>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [createState, setCreateState] = useState<"idle" | "creating" | "failed">("idle");
  const creating = useRef(false);

  useEffect(() => {
    let active = true;
    listDrafts().then(
      (value) => { if (active) setListing({ status: "ready", value }); },
      () => { if (active) setListing({ status: "failed" }); },
    );
    return () => { active = false; };
  }, [attempt]);

  async function startBlank() {
    if (creating.current) return;
    creating.current = true;
    setCreateState("creating");
    try {
      const record = await createDraft();
      router.push(`/app/${record.id}`);
    } catch {
      creating.current = false;
      setCreateState("failed");
    }
  }

  return (
    <section aria-labelledby="drafts-title" className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 id="drafts-title" className="text-2xl font-semibold tracking-tight">Drafts</h2>
          <p className="mt-1 text-sm text-foreground/70">Drafts are saved in this browser.</p>
        </div>
        <Button
          type="button"
          onClick={startBlank}
          disabled={createState === "creating"}
        >
          <Plus size={16} aria-hidden="true" />
          {createState === "creating" ? "Creating draft…" : "Start Blank"}
        </Button>
      </header>

      {createState === "failed" && <p role="alert">The draft could not be saved. Try Start Blank again.</p>}
      {listing.status === "loading" && <p role="status">Loading drafts…</p>}
      {listing.status === "failed" && (
        <div role="alert" className="rounded-xl border border-foreground/15 p-4">
          <p>Drafts could not be opened. Check that this browser allows local storage.</p>
          <Button
            variant="outline"
            type="button"
            className="mt-3"
            onClick={() => {
              setListing({ status: "loading" });
              setAttempt((value) => value + 1);
            }}
          >
            Retry
          </Button>
        </div>
      )}
      {listing.status === "ready" && (
        <>
          {listing.value.drafts.length === 0 && <div className="flex items-center gap-4 rounded-xl border border-dashed border-border-strong bg-surface-raised p-5"><span className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-border bg-card"><FileText size={20} aria-hidden="true" /></span><div><p className="font-semibold">No drafts yet.</p><p className="mt-1 text-sm text-muted-foreground">Start from scratch or make a template your own.</p></div></div>}
          {listing.value.drafts.length > 0 && (
            <ul className="grid gap-3 sm:grid-cols-2">
              {listing.value.drafts.map((draft) => (
                <li key={draft.id}>
                  <Link
                    href={`/app/${draft.id}`}
                    className="flex items-center gap-3 rounded-xl border border-border bg-surface-raised p-4 font-medium wrap-break-word hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <FileText size={20} className="shrink-0 text-trigger" aria-hidden="true" />
                    <span className="min-w-0 flex-1">{draft.content.title.trim() || "Untitled Flow"}</span>
                    <ChevronRight size={20} className="shrink-0" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {listing.value.unreadable > 0 && (
            <p role="status" className="text-sm text-foreground/70">
              Unreadable drafts kept in this browser ({listing.value.unreadable}).
            </p>
          )}
        </>
      )}
    </section>
  );
}
