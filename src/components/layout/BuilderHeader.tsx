"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { WalletControl } from "@/lib/wallet/WalletControl";
import { isNavigationActive } from "./navigation";

const navigation = [
  { href: "/", label: "Home" },
  { href: "/app", label: "App" },
  { href: "/flows", label: "My Flows" },
] as const;

export function BuilderHeader() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  function links() {
    return navigation.map(({ href, label }) => {
      const active = isNavigationActive(pathname, href);
      return <Link key={href} href={href} onClick={() => setMenuOpen(false)} aria-current={active ? "page" : undefined} className="rounded-md px-3 py-3 text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground aria-[current=page]:bg-secondary aria-[current=page]:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{label}</Link>;
    });
  }
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background">
      <div className="mx-auto flex h-[63px] w-full max-w-7xl items-center justify-between gap-3 px-4 md:h-[71px] md:px-6">
        <Link href="/" aria-label="When — Home" className="shrink-0 text-[28px] leading-none font-bold tracking-[-0.05em]">when<span className="text-trigger">.</span></Link>
        <div className="flex min-w-0 items-center gap-2 md:gap-6">
          <nav aria-label="Primary" className="hidden items-center gap-3 md:flex">{links()}</nav>
          <span aria-hidden="true" className="hidden h-6 w-px bg-border md:block" />
          <WalletControl />
          <Dialog.Root open={menuOpen} onOpenChange={setMenuOpen}>
            <Dialog.Trigger asChild><button type="button" aria-label="Open navigation" className="flex size-11 items-center justify-center rounded-md focus-visible:outline-2 focus-visible:outline-ring md:hidden"><Menu size={20} aria-hidden="true" /></button></Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="fixed inset-0 z-[60] bg-black/70" />
              <Dialog.Content className="fixed inset-y-0 right-0 z-[61] w-[min(320px,90vw)] overflow-y-auto border-l border-border bg-background p-6 shadow-lg">
                <div className="flex items-center justify-between"><Dialog.Title className="text-lg font-semibold">Navigation</Dialog.Title><Dialog.Close asChild><button type="button" aria-label="Close navigation" className="flex size-11 items-center justify-center rounded-md focus-visible:outline-2 focus-visible:outline-ring"><X size={20} aria-hidden="true" /></button></Dialog.Close></div>
                <Dialog.Description className="sr-only">Choose a page to visit.</Dialog.Description>
                <nav aria-label="Mobile navigation" className="mt-6 flex flex-col gap-1">{links()}</nav>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        </div>
      </div>
    </header>
  );
}
