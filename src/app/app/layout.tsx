import Link from "next/link";

export default function BuilderLayout({ children }: LayoutProps<"/app">) {
  return (
    <>
      <header className="border-b border-foreground/10">
        <nav aria-label="Builder navigation" className="mx-auto flex max-w-4xl items-center gap-6 px-5 py-4">
          <Link href="/" aria-label="When home" className="text-xl font-bold tracking-tight">
            when.
          </Link>
          <Link href="/app" className="text-sm font-medium hover:underline">
            Drafts
          </Link>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-4xl px-5 py-8 sm:py-12">
        {children}
      </main>
    </>
  );
}
