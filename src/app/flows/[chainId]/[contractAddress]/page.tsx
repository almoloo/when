import type { Metadata } from "next";
import { pageMetadata } from "@/config/seo";
import { Suspense } from "react";

import { PublicFlow, WorkflowDetailsLoading } from "@/features/flows/PublicFlow";

type Props = PageProps<"/flows/[chainId]/[contractAddress]">;

async function Detail({ params, searchParams }: Props) {
  const [{ chainId, contractAddress }, query] = await Promise.all([params, searchParams]);
  return <PublicFlow chainId={chainId} contractAddress={contractAddress}
    index={Array.isArray(query.index) ? "" : query.index} />;
}

export const metadata: Metadata = { ...pageMetadata("Workflow details | When"), alternates: { canonical: null }, robots: { index: false, follow: true } };

export default function PublicFlowPage(props: Props) {
  return (
    <Suspense fallback={<WorkflowDetailsLoading />}>
      <Detail {...props} />
    </Suspense>
  );
}
