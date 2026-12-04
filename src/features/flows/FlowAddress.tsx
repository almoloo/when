"use client";

import { Check, Copy, ExternalLink } from "lucide-react";
import { useState } from "react";
import type { Address } from "viem";

import { Button, buttonVariants } from "../../components/ui/button";
import { testnets } from "../../config/chains";
import { cn } from "../../lib/utils";
import type { TestnetChainId } from "../../lib/blockchain/client";

export function FlowAddress({ address, label, chainId }: { address: Address; label: string; chainId?: TestnetChainId }) {
  const network = chainId === undefined ? undefined : testnets[chainId];
  const [feedback, setFeedback] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(address);
      setFeedback("Address copied.");
    } catch {
      setFeedback("Couldn’t copy. Open the address to select it.");
    }
  }

  return <div className="min-w-0">
    <div className="flex flex-wrap items-center gap-x-1">
      <details className="min-w-0">
        <summary aria-label={`Inspect full ${label} address`} className="flex min-h-7 cursor-pointer list-none items-center rounded-sm font-mono focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
          {address.slice(0, 6)}…{address.slice(-4)}
        </summary>
        <p className="mb-1 font-mono text-xs font-normal break-all">{address}</p>
      </details>
      <Button type="button" variant="ghost" className="size-7 min-h-0 p-0 text-muted-foreground" aria-label={`Copy ${label} address`} onClick={() => void copy()}>
        {feedback === "Address copied." ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
      </Button>
      {network && <a className={cn(buttonVariants({ variant: "ghost" }), "size-7 min-h-0 p-0 text-muted-foreground")}
        href={`${network.explorer}/address/${address}`} aria-label={`View ${label} address on the ${network.name} explorer`}>
        <ExternalLink size={16} className="shrink-0" aria-hidden="true" />
      </a>}
    </div>
    <p role="status" className="text-xs font-normal text-muted-foreground">{feedback}</p>
  </div>;
}
