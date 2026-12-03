import { Check, Copy, Wallet } from "lucide-react";
import { useState } from "react";
import type { Address } from "viem";

import { Button } from "../../components/ui/button";

export function OwnerSummary({ owner, total }: { owner: Address; total?: bigint }) {
  const [copyState, setCopyState] = useState<"idle" | "copying" | "copied" | "failed">("idle");

  async function copyAddress() {
    setCopyState("copying");
    try {
      await navigator.clipboard.writeText(owner);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 rounded-xl border border-border bg-surface-raised p-3 lg:gap-x-5 lg:px-5 lg:py-4">
      <div className="flex min-w-0 items-center gap-2 min-[370px]:gap-3">
        <span className="hidden size-9 shrink-0 place-items-center rounded-[10px] border border-border bg-card text-muted-foreground min-[370px]:grid lg:size-10">
          <Wallet aria-hidden="true" size={20} />
        </span>
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">Connected owner</p>
          <div className="flex min-w-0 items-center">
            <details className="min-w-0">
              <summary aria-label="Inspect full owner address" className="flex min-h-11 cursor-pointer list-none items-center rounded-sm font-mono text-sm break-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
                {owner.slice(0, 6)}…{owner.slice(-4)}
              </summary>
              <p className="mb-2 rounded-md border border-border bg-background p-2 font-mono text-xs break-all">{owner}</p>
            </details>
            <Button type="button" variant="ghost" aria-label="Copy full owner address" className="size-11 shrink-0 p-0 text-muted-foreground"
              disabled={copyState === "copying"} onClick={() => void copyAddress()}>
              {copyState === "copied" ? <Check aria-hidden="true" size={15} /> : <Copy aria-hidden="true" size={15} />}
            </Button>
          </div>
          <div role="status" className="text-xs text-muted-foreground">
            {copyState === "copied" ? "Address copied." : copyState === "failed" ? "Couldn’t copy. Open the address to select it." : ""}
          </div>
        </div>
      </div>
      <dl className="flex max-w-28 flex-col-reverse gap-1 border-s border-border ps-3 lg:max-w-48 lg:ps-5">
        <dt className="text-xs text-muted-foreground">Registered flows</dt>
        <dd className="font-mono text-xl font-semibold break-all tabular-nums lg:text-2xl">
          {total === undefined ? <><span aria-hidden="true">—</span><span className="sr-only">Unavailable</span></> : total.toString()}
        </dd>
      </dl>
    </div>
  );
}
