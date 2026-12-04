import type { Metadata } from "next";
import { pageMetadata } from "@/config/seo";
export const metadata: Metadata = { ...pageMetadata("My Flows | When"), alternates: { canonical: null }, robots: { index: false, follow: true } };

export default function FlowsLayout({ children }: LayoutProps<"/flows">) {
  return (
    <>
      <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:py-12 md:px-6">
        {children}
      </main>
    </>
  );
}
