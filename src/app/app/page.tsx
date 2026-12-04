import type { Metadata } from "next";
import { pageMetadata } from "@/config/seo";
import { DraftList } from "@/features/editor/DraftList";
import { TemplateGallery } from "@/features/templates/TemplateGallery";

export const metadata: Metadata = pageMetadata("Build a flow | When", "/app");

export default function AppPage() {
  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <p className="text-[11px] font-medium tracking-[0.12em] text-trigger">YOUR WORKSPACE</p>
        <h1 className="text-[32px] leading-[1.15] font-semibold tracking-[-0.045em] sm:text-[40px]">Let&apos;s make it happen<span className="text-trigger">.</span></h1>
        <p className="text-sm text-muted-foreground sm:text-base">Pick up where you left off or start something new.</p>
      </header>
      <DraftList />
      <TemplateGallery />
    </div>
  );
}
