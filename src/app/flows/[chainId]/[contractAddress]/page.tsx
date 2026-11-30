import { Suspense } from "react";

import { PublicFlow } from "@/features/flows/PublicFlow";

type Props = PageProps<"/flows/[chainId]/[contractAddress]">;

async function Detail({ params, searchParams }: Props) {
  const [{ chainId, contractAddress }, query] = await Promise.all([params, searchParams]);
  return <PublicFlow chainId={chainId} contractAddress={contractAddress}
    index={Array.isArray(query.index) ? "" : query.index} />;
}

export default function PublicFlowPage(props: Props) {
  return (
    <Suspense fallback={<p role="status">Opening workflow…</p>}>
      <Detail {...props} />
    </Suspense>
  );
}
