import { ArrowRight, LoaderCircle, Wallet } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Button } from "../../components/ui/button";

export function FlowWalletPanel({ state, children }: {
  state: "loading" | "switching" | "disconnected" | "unavailable";
  children?: ReactNode;
}) {
  const waiting = state === "loading" || state === "switching";
  const title = {
    loading: "Loading wallet…",
    switching: "Switching accounts…",
    disconnected: "Connect your wallet to see your flows.",
    unavailable: "Wallet connection unavailable.",
  }[state];

  return (
    <div className="flex min-h-[350px] flex-col items-center justify-center rounded-2xl border border-dashed border-border-strong bg-surface-raised px-[18px] py-10 text-center lg:px-6 lg:py-14">
      <span className="mb-6 grid size-[76px] place-items-center rounded-[20px] border border-ring/15 bg-accent text-ring">
        <Wallet aria-hidden="true" size={30} />
      </span>
      <div role={waiting ? "status" : undefined}>
        <h2 className="text-[21px] leading-tight font-semibold tracking-tight lg:text-2xl">{title}</h2>
        <p className="mt-3 max-w-[390px] text-sm leading-relaxed text-muted-foreground">
          {waiting ? "Your workflows will appear once your connected account is available."
            : state === "disconnected" ? "Connect the wallet you used to deploy your automations. Viewing your workflows doesn’t require a signature."
            : "Wallet connection is not available in this environment. You can still build and edit local drafts."}
        </p>
      </div>
      {waiting
        ? <LoaderCircle aria-hidden="true" size={18} className="mt-7 text-ring motion-safe:animate-spin" />
        : state === "disconnected" ? (
          <div className="mt-7 space-y-4">
            {children}
            <p className="text-xs text-muted-foreground">
              Looking for drafts? <Link href="/app" className="rounded-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">Open the builder</Link>.
            </p>
          </div>
        ) : (
          <Button asChild className="mt-7 rounded-lg">
            <Link href="/app">Open builder <ArrowRight aria-hidden="true" size={16} /></Link>
          </Button>
        )}
    </div>
  );
}
