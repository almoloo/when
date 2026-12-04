import { ArrowRight, Vault } from "lucide-react";
import { formatUnits, type Address } from "viem";

import { testnets } from "../../config/chains";
import type { DestinationChainId } from "../../config/workflow-release";
import { DetailInfo, DetailRows, FlowDetailPanel } from "./FlowDetailPanel";
import type { PermissionState } from "./permission-reads";

type Verified = Extract<PermissionState, { state: "verified" }>;

function tokenAmount(value: bigint, decimals?: number) {
  return `${decimals === undefined ? value : formatUnits(value, decimals)} ${decimals === undefined ? "base units" : "tokens"}`;
}

function PolicyAddress({ address, chainId, label }: { address: Address; chainId: DestinationChainId; label: string }) {
  const { explorer, name } = testnets[chainId];
  return <a className="rounded-sm font-mono text-xs underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    aria-label={`View ${label} address ${address} on the ${name} explorer`} href={`${explorer}/address/${address}`}>{address}</a>;
}

function PolicyCard({ entry, index, chainId }: { entry: Verified["policies"][number]; index: number; chainId: DestinationChainId }) {
  const { policy, remaining, funds, decimalsVerified } = entry;
  const transfer = policy.kind === "transfer";
  const allowance = policy.funding === "allowance";
  const decimals = decimalsVerified ? policy.decimals : undefined;
  const cap = BigInt(policy.maxTotal);
  const remainingLabel = remaining === undefined ? "Unavailable"
    : `${decimals === undefined ? remaining : formatUnits(remaining, decimals)} / ${tokenAmount(cap, decimals)}`;
  const budgetPercent = decimalsVerified && remaining !== undefined && remaining >= 0n && cap > 0n && remaining <= cap
    ? Number((remaining * 10_000n) / cap) / 100 : undefined;
  const Icon = transfer ? ArrowRight : Vault;
  const monospace = (text: string) => <span className="font-mono text-xs tabular-nums">{text}</span>;

  return <li className="min-w-0 space-y-4 rounded-lg border border-border bg-card p-3 sm:p-4">
    <div className="space-y-1">
      <h3 className="flex items-start gap-2 text-sm font-semibold">
        <Icon size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-action" />
        Policy {index + 1} · {transfer ? "Transfer Token" : "Deposit to Vault"}
      </h3>
      <p className="text-xs text-muted-foreground">{testnets[chainId].name}</p>
    </div>
    <DetailRows rows={[
      { label: "Funding source", value: allowance ? "Owner allowance" : "Prefunded executor" },
      { label: "Token address", value: <PolicyAddress address={policy.token} chainId={chainId} label="token" /> },
      { label: "Token decimals", value: decimalsVerified ? policy.decimals : `${policy.decimals} configured · Unverified` },
      { label: transfer ? "Fixed recipient" : "Fixed vault", value: <PolicyAddress address={policy.target} chainId={chainId} label={transfer ? "recipient" : "vault"} /> },
      { label: "Cap per run", value: monospace(tokenAmount(BigInt(policy.maxPerRun), decimals)) },
      { label: "Lifetime cap", value: monospace(tokenAmount(cap, decimals)) },
      { label: "Remaining budget", value: monospace(remainingLabel) },
    ]} />
    {budgetPercent !== undefined && <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-muted">
      <div className="h-full rounded-full bg-trigger" style={{ width: `${budgetPercent}%` }} />
    </div>}
    <dl className="min-w-0 space-y-1 rounded-lg border border-border bg-background p-3">
      <dt className="text-xs text-muted-foreground">{allowance ? "Owner-to-executor token allowance" : "Prefunded executor token balance"}</dt>
      <dd className="font-mono text-base font-semibold wrap-anywhere tabular-nums sm:text-lg">{funds === undefined ? "Unavailable" : tokenAmount(funds, decimals)}</dd>
    </dl>
    {!decimalsVerified && <p className="text-xs leading-relaxed text-warning">Token decimals could not be verified against the configured policy. Amounts are shown in base units.</p>}
  </li>;
}

export function SpendingPolicies({ verified, knownEmpty, loading }: { verified?: Verified; knownEmpty: boolean; loading: boolean }) {
  return <FlowDetailPanel id="workflow-policies" title="Spending policies" description="Authorized token spending.">
    {knownEmpty ? <p className="text-sm text-muted-foreground">No spending policies.</p>
      : verified && verified.policies.length > 0 ? <>
        <ul role="list" className="space-y-3">
          {verified.policies.map((entry, index) => <PolicyCard key={index} entry={entry} index={index} chainId={verified.chainId} />)}
        </ul>
        <DetailInfo>The remaining policy budget, token allowance, and prefunded balance represent separate amounts.</DetailInfo>
      </> : <p className="text-sm text-muted-foreground">{loading ? "Reading spending policies…" : "Spending policies unavailable."}</p>}
  </FlowDetailPanel>;
}
