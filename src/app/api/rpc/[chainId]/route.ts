import { createRpcProxy } from "../../../../lib/server/rpc";

const proxy = createRpcProxy(() => ({
  5318007: process.env.REACTIVE_RPC_URL,
  84532: process.env.BASE_SEPOLIA_RPC_URL,
  1301: process.env.UNICHAIN_SEPOLIA_RPC_URL,
}));

export async function POST(request: Request, { params }: RouteContext<"/api/rpc/[chainId]">) {
  const { chainId } = await params;
  return proxy(request, chainId);
}
