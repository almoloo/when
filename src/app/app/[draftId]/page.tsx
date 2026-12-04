import type { Metadata } from "next";
import { pageMetadata } from "@/config/seo";
import { Suspense } from "react";
import { DraftEditor } from "@/features/editor/DraftEditor";

export const metadata: Metadata = { ...pageMetadata("Edit flow | When"), alternates: { canonical: null }, robots: { index: false, follow: true } };

export default function DraftPage({ params }: PageProps<"/app/[draftId]">) {
  return (
    <Suspense fallback={<p role="status">Opening draft…</p>}>
      <DraftRoute params={params} />
    </Suspense>
  );
}

async function DraftRoute({ params }: Pick<PageProps<"/app/[draftId]">, "params">) {
  const { draftId } = await params;
  return <DraftEditor key={draftId} id={draftId} />;
}
