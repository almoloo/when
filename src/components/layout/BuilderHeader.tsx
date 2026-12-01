import Link from "next/link";

import { WalletControl } from "@/lib/wallet/WalletControl";

export function BuilderHeader() {
  return (
    <header className="border-b border-border bg-background">
      <nav aria-label="Builder navigation" className="mx-auto flex max-w-4xl flex-wrap items-center gap-x-5 gap-y-2 px-5 py-4">
        <Link href="/" aria-label="When home" className="text-xl font-bold tracking-tight">
          when.
        </Link>
        <Link href="/app" className="text-sm font-medium hover:underline">Drafts</Link>
        <Link href="/flows" className="text-sm font-medium hover:underline">My Flows</Link>
        <div className="ml-auto min-w-0"><WalletControl /></div>
      </nav>
    </header>
  );
}
