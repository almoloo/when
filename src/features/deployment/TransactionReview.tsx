import { ArrowRight, LoaderCircle, Wallet } from "lucide-react";
import { useEffect, useRef } from "react";
import { formatUnits } from "viem";

import { Button } from "../../components/ui/button";

export type TransactionFact = {
  label: string;
  value: string;
  monospace?: boolean;
  baseUnits?: string;
};

export function nativeTransactionFact(label: string, value: bigint, symbol: string): TransactionFact {
  return { label, value: `${formatUnits(value, 18)} ${symbol}`, monospace: true, baseUnits: value.toString() };
}

export function TransactionReview({ operation, facts, phase, hint, description, onConfirm }: {
  operation: string;
  facts: TransactionFact[];
  phase: "review" | "checking" | "awaiting-wallet";
  hint: string;
  description: string;
  onConfirm: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, []);

  const awaitingWallet = phase === "awaiting-wallet";
  const busy = phase !== "review";
  const title = awaitingWallet ? "Confirm the transaction in your wallet" : operation;
  const action = awaitingWallet ? "Awaiting wallet…" : busy ? "Checking wallet and quote…" : operation;

  const reviewFacts: TransactionFact[] = [{ label: "Operation", value: operation }, ...facts];

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-trigger/20 bg-trigger-tint text-trigger">
          <Wallet size={19} aria-hidden="true" />
        </span>
        <div>
          <p className="text-xs font-semibold tracking-wider text-trigger">{awaitingWallet ? "Wallet confirmation" : "Transaction review"}</p>
          <h3 ref={heading} tabIndex={-1} className="text-lg font-semibold tracking-tight">{title}</h3>
        </div>
      </div>
      <p role="status" className="sr-only">{busy ? awaitingWallet ? title : action : ""}</p>
      <p className="text-muted-foreground">{description}</p>
      <dl className="divide-y divide-border rounded-xl border border-border bg-card px-3">
        {reviewFacts.map((fact) => (
          <div className="grid gap-1 py-2.5 min-[380px]:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] min-[380px]:gap-x-3" key={fact.label}>
            <dt className="text-muted-foreground">{fact.label}</dt>
            <dd className={`min-w-0 [overflow-wrap:anywhere] min-[380px]:text-right ${fact.monospace ? "font-mono text-xs leading-5" : ""}`}>
              {fact.value}
              {fact.baseUnits !== undefined && <span className="block text-[11px] text-muted-foreground">{fact.baseUnits} base units</span>}
            </dd>
          </div>
        ))}
      </dl>
      <div className="space-y-1 rounded-lg border border-trigger/20 bg-trigger-tint/40 p-3">
        <p className="font-semibold">What happens next?</p>
        <p className="text-muted-foreground">{hint}</p>
      </div>
      <Button type="button" className="w-full" disabled={busy} aria-busy={busy} onClick={onConfirm}>
        {busy && <LoaderCircle size={16} className="shrink-0 motion-safe:animate-spin" aria-hidden="true" />}
        {action}
        {!busy && <ArrowRight size={16} aria-hidden="true" />}
      </Button>
    </div>
  );
}
