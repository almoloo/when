"use client";

import Link from "next/link";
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
          <h1 id="drafts-title" className="text-3xl font-semibold tracking-tight">Drafts</h1>
          <p className="mt-1 text-sm text-foreground/70">Drafts are saved in this browser.</p>
        </div>
        <button
          type="button"
          onClick={startBlank}
          disabled={createState === "creating"}
          className="rounded-xl bg-foreground px-4 py-2.5 text-sm font-semibold text-background disabled:opacity-60"
        >
          {createState === "creating" ? "Creating draft…" : "Start Blank"}
        </button>
      </header>

      {createState === "failed" && <p role="alert">The draft could not be saved. Try Start Blank again.</p>}
      {listing.status === "loading" && <p role="status">Loading drafts…</p>}
      {listing.status === "failed" && (
        <div role="alert" className="rounded-xl border border-foreground/15 p-4">
          <p>Drafts could not be opened. Check that this browser allows local storage.</p>
          <button
            type="button"
            className="mt-2 font-medium underline"
            onClick={() => {
              setListing({ status: "loading" });
              setAttempt((value) => value + 1);
            }}
          >
            Retry
          </button>
        </div>
      )}
      {listing.status === "ready" && (
        <>
          {listing.value.drafts.length === 0 && <p className="text-foreground/70">No drafts yet.</p>}
          {listing.value.drafts.length > 0 && (
            <ul className="grid gap-3 sm:grid-cols-2">
              {listing.value.drafts.map((draft) => (
                <li key={draft.id}>
                  <Link
                    href={`/app/${draft.id}`}
                    className="block rounded-xl border border-foreground/15 p-4 font-medium wrap-break-word hover:bg-foreground/5"
                  >
                    {draft.content.title.trim() || "Untitled Flow"}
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
