import { ArrowRight, Info } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { MyFlows } from "@/features/flows/MyFlows";

export default function MyFlowsPage() {
  return (
    <section aria-labelledby="flows-title" className="-mt-2 space-y-6 lg:space-y-8">
      <header className="flex flex-col items-start gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="mb-3 flex items-center gap-2 text-[11px] font-semibold tracking-[.13em] text-ring uppercase">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-ring" />
            Your automations
          </p>
          <h1 id="flows-title" className="text-[34px] leading-tight font-semibold tracking-[-.05em] lg:text-[40px]">
            My Flows<span aria-hidden="true" className="text-ring">.</span>
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Monitor and manage your deployed automations.</p>
        </div>
        <Button asChild className="rounded-lg">
          <Link href="/app">Open builder <ArrowRight aria-hidden="true" size={16} /></Link>
        </Button>
      </header>
      <MyFlows />
      <p className="flex items-start gap-2.5 text-xs leading-relaxed text-muted-foreground">
        <Info aria-hidden="true" size={14} className="mt-0.5 shrink-0" />
        <span>Testnet only. Callback requests do not confirm destination execution. Browser-local drafts are available in the builder.</span>
      </p>
    </section>
  );
}
