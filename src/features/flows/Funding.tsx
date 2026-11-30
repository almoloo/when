import { formatEther } from "viem";

import { testnets } from "../../config/chains";
import type { readPublicFlow } from "./discovery";

type Details = Extract<Awaited<ReturnType<typeof readPublicFlow>>, { state: "found" }>;
type FeeState = NonNullable<Details["funding"]["lasna"]>;
type FundingState = Details["funding"] & { destination?: FeeState | null; enabled?: boolean };

function ChainFunds({ amount }: { amount: FeeState }) {
  const { name, symbol } = testnets[amount.chainId];
  return (
    <li>
      {name} · {formatEther(amount.balance)} {symbol} contract balance · {formatEther(amount.reserves)} {symbol} service reserves
      {amount.debt > 0n && <span className="font-semibold"> · {formatEther(amount.debt)} {symbol} debt</span>}
      {amount.balance === 0n && amount.reserves === 0n && <span className="font-semibold"> · Out of fee funds</span>}
    </li>
  );
}

export function Funding({ funding }: { funding: FundingState }) {
  return (
    <ul className="space-y-1 text-sm text-foreground/75">
      {funding.lasna ? <ChainFunds amount={funding.lasna} /> : <li>Lasna funding unavailable.</li>}
      {funding.destination
        ? <ChainFunds amount={funding.destination} />
        : funding.destination === undefined && <li>Destination funding unavailable.</li>}
      {funding.enabled === false && <li className="font-semibold">Destination execution permission is disabled.</li>}
    </ul>
  );
}
