import { BuilderHeader } from "@/components/layout/BuilderHeader";

export default function BuilderLayout({ children }: LayoutProps<"/app">) {
  return (
    <>
      <BuilderHeader />
      <main className="mx-auto w-full max-w-4xl px-5 py-8 sm:py-12">
        {children}
      </main>
    </>
  );
}
