"use client";

import { ChevronRight, CirclePause, CirclePlay, Coins, ExternalLink, LockKeyhole, Shield, TriangleAlert, Wallet, X } from "lucide-react";
import { useRef, type ReactNode, type RefObject } from "react";
import { formatEther, type Address } from "viem";

import { Button } from "../../components/ui/button";
import { testnets } from "../../config/chains";
import { DetailInfo, DetailRows, FlowDetailPanel } from "./FlowDetailPanel";
import { hasResumeFeeFunds, ownerActionNames, ownerQuoteLifetimeMs, type OwnerActionKind, type OwnerCall, type OwnerOperation } from "./owner-actions";
import type { OwnerControlFlow } from "./OwnerControls";
import type { PermissionState } from "./permission-reads";

export function OwnerManagement({ children, publicViewer = false }: { children: ReactNode; publicViewer?: boolean }) {
  return <FlowDetailPanel id="owner-management" title="Owner management" description={publicViewer ? "Public viewer" : "Manage this deployed automation."}>
    {children}
  </FlowDetailPanel>;
}

export function OwnerAvailability({ children }: { children: ReactNode }) {
  return <div className="flex items-start gap-2 text-sm leading-relaxed text-muted-foreground">
    <LockKeyhole size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
    <p>{children}</p>
  </div>;
}

const actionGroups = [
  { title: "Workflow controls", icon: CirclePlay, kinds: ["pause", "resume"] },
  { title: "Network funding", icon: Wallet, kinds: ["fundLasna", "fundExecutor", "withdrawLasna", "withdrawExecutor"] },
  { title: "Destination permissions", icon: Shield, kinds: ["enablePendingExecutor", "disableExecutor"] },
  { title: "Token spending", icon: Coins, kinds: ["withdrawToken", "revokeAllowance"] },
] as const satisfies readonly { title: string; icon: typeof Wallet; kinds: readonly OwnerActionKind[] }[];

const consequences: Partial<Record<OwnerActionKind, string>> = {
  pause: "Pausing stops future requests. Queued callbacks may still arrive.",
  disableExecutor: "Disabling the executor blocks destination execution while disabled.",
  revokeAllowance: "Revoking the allowance stops spending through that allowance.",
  withdrawLasna: "This withdraws from the Lasna contract balance. Service reserves stay with the network.",
  withdrawExecutor: "This withdraws from the executor contract balance. Service reserves stay with the network.",
};

const destinationActions = new Set<OwnerActionKind>([
  "fundExecutor", "withdrawExecutor", "enablePendingExecutor", "disableExecutor", "withdrawToken", "revokeAllowance",
]);

function unavailableReason(kind: OwnerActionKind, flow: OwnerControlFlow, permissions?: PermissionState) {
  const verified = permissions?.state === "verified" ? permissions : undefined;
  if (kind === "resume" && (!hasResumeFeeFunds(flow.funding.lasna) ||
    (flow.view.destination !== 0n && (verified?.enabled !== true || !hasResumeFeeFunds(verified.fees))))) {
    return flow.view.destination === 0n ? "Resume requires verified fee funding and cleared debt."
      : "Resume requires verified fee funding, cleared debt and enabled destination execution.";
  }
  if (kind === "withdrawLasna" && flow.funding.lasna?.balance === 0n) return "There is no Lasna contract balance to withdraw.";
  if (!destinationActions.has(kind)) return;
  if (verified?.enabled === undefined) return "Destination executor permission must be verified.";
  if (kind === "disableExecutor" && !verified.enabled) return "Destination executor is disabled.";
  if (kind === "enablePendingExecutor" && verified.enabled) return "Destination executor is already enabled.";
  if ((kind === "withdrawExecutor" || kind === "withdrawToken") && verified.enabled) return "Disable the executor before withdrawing.";
  if (kind === "withdrawExecutor" && verified.fees?.balance === 0n) return "There is no executor contract balance to withdraw.";
}

export function OwnerActionGroups({ options, flow, permissions, disabled, onSelect }: {
  options: readonly OwnerActionKind[]; flow: OwnerControlFlow; permissions?: PermissionState; disabled: boolean;
  onSelect: (kind: OwnerActionKind, button: HTMLButtonElement) => void;
}) {
  return <div className="divide-y divide-border">
    {actionGroups.map(({ title, icon: GroupIcon, kinds }) => {
      const shown = kinds.filter((kind) => options.includes(kind));
      const pending = title === "Workflow controls" && flow.view.state === "Pending";
      if (!shown.length && !pending) return null;
      return <section key={title} className="space-y-2.5 py-4 first:pt-0 last:pb-0" aria-label={title}>
        <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">{title}</h3>
        {pending && <p className="text-sm text-muted-foreground">Activation remains pending.</p>}
        {shown.map((kind) => {
          const Icon = kind === "pause" ? CirclePause : GroupIcon;
          const reason = unavailableReason(kind, flow, permissions);
          return <div key={kind} className="space-y-2">
            <Button type="button" variant="outline" aria-disabled={disabled || !!reason}
              aria-describedby={reason ? `owner-action-reason-${kind}` : undefined}
              className="w-full justify-start gap-2 px-3 text-start font-medium whitespace-normal aria-disabled:opacity-50 aria-disabled:hover:bg-transparent"
              onClick={(event) => { if (!disabled && !reason) onSelect(kind, event.currentTarget); }}>
              <Icon size={16} aria-hidden="true" className="shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1 wrap-anywhere">{ownerActionNames[kind]}</span>
              <ChevronRight size={14} aria-hidden="true" className="shrink-0 text-muted-foreground" />
            </Button>
            {reason ? <p id={`owner-action-reason-${kind}`} className="text-xs leading-relaxed text-warning">{reason}</p>
              : consequences[kind] && <DetailInfo>{consequences[kind]}</DetailInfo>}
          </div>;
        })}
      </section>;
    })}
  </div>;
}

export type OwnerQuote = { call: OwnerCall; fee: bigint; checkedAt: number };

export function OwnerTransactionFacts({ call, quote, workflow }: { call: OwnerCall; quote?: OwnerQuote; workflow: Address }) {
  const { name, symbol } = testnets[call.chainId];
  const technical = (value: string) => <span className="font-mono text-xs tabular-nums">{value}</span>;
  return <div className="rounded-lg border border-border bg-card p-3">
    <DetailRows rows={[
      { label: "Network", value: name },
      { label: "Workflow", value: technical(workflow) },
      ...(call.target === workflow ? [] : [{ label: "Transaction target", value: technical(call.target) }]),
      ...(call.recipient ? [{ label: call.kind === "revokeAllowance" ? "Allowance spender" : "Recipient", value: technical(call.recipient) }] : []),
      ...(call.asset ? [{ label: "Asset", value: technical(call.asset) }] : []),
      ...(call.amount !== undefined ? [{ label: "Exact amount", value: technical(call.asset
        ? `${call.amount} base units` : `${formatEther(BigInt(call.amount))} ${symbol}`) }] : []),
      ...(BigInt(call.value) > 0n ? [{ label: "Native value", value: technical(`${formatEther(BigInt(call.value))} ${symbol}`) }] : []),
      ...(quote ? [
        { label: "Estimated fee", value: technical(`${formatEther(quote.fee)} ${symbol}`) },
        { label: "Quote expires", value: new Date(quote.checkedAt + ownerQuoteLifetimeMs).toLocaleTimeString("en-US", { timeZone: "UTC", timeZoneName: "short" }) },
      ] : []),
    ]} />
  </div>;
}

export function OwnerOperationSummary({ operation, flow, readOnly }: { operation: OwnerOperation; flow: OwnerControlFlow; readOnly?: boolean }) {
  const waiting = operation.state === "submitting" || operation.state === "submitted";
  const expected = operation.kind === "pause" ? "Paused" : operation.kind === "resume" ? "Active" : undefined;
  const lifecycleVerified = expected !== undefined && flow.view.state === expected && !readOnly;
  const status = operation.state === "submitting" ? "Transaction outcome unverified"
    : operation.state === "submitted" ? "Transaction submitted"
    : operation.state === "confirmed" ? lifecycleVerified
      ? operation.kind === "pause" ? "Pause confirmed" : "Resume confirmed" : "Transaction confirmed"
    : operation.state === "cancelled" ? "Transaction cancelled"
    : operation.state === "declined" ? "Wallet request declined" : "Transaction reverted";
  const tone = waiting ? "text-warning" : operation.state === "confirmed" ? "text-success"
    : operation.state === "reverted" ? "text-destructive" : "text-muted-foreground";
  return <div className="space-y-2 rounded-lg border border-border bg-card p-3 text-sm">
    <p role="status" className={`font-semibold ${tone}`}>{status}</p>
    {operation.hash && <a className="inline-flex max-w-full items-center gap-1.5 rounded-sm font-mono text-xs underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      aria-label={`View transaction ${operation.hash} on ${testnets[operation.chainId].name}`} href={`${testnets[operation.chainId].explorer}/tx/${operation.hash}`}>
      <span className="min-w-0 wrap-anywhere">{operation.hash}</span><ExternalLink size={14} className="shrink-0" aria-hidden="true" />
    </a>}
    {waiting && <p className="text-muted-foreground">Transaction outcome is unverified. Check the original or replacement transaction.</p>}
    {operation.state === "confirmed" && <p className="text-muted-foreground">{lifecycleVerified
      ? "Transaction receipt and workflow state verified."
      : expected ? "Transaction receipt verified. Check the workflow lifecycle for its current state." : "Transaction receipt verified."}</p>}
  </div>;
}

export function OwnerConsequence({ kind }: { kind: OwnerActionKind }) {
  const note = consequences[kind];
  if (!note) return null;
  return <p className="flex items-start gap-2 rounded-lg border border-warning/25 bg-warning/5 p-3 text-xs leading-relaxed text-warning">
    <TriangleAlert size={16} aria-hidden="true" className="shrink-0" /> {note}
  </p>;
}

export function OwnerReviewDialog({ dialog, kind, busy, onClose, children }: {
  dialog: RefObject<HTMLDialogElement | null>; kind: OwnerActionKind; busy: boolean; onClose: () => void; children: ReactNode;
}) {
  const title = useRef<HTMLHeadingElement>(null);
  return <dialog ref={dialog} aria-labelledby="owner-review-title"
    className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[480px] overflow-y-auto overscroll-contain rounded-2xl border border-border-strong bg-surface-raised p-4 text-foreground shadow-xl backdrop:bg-black/60 backdrop:backdrop-blur-[2px] sm:p-6"
    onCancel={(event) => { if (busy) event.preventDefault(); }}
    onClose={(event) => { if (!event.currentTarget.open) onClose(); }}
    onKeyDown={(event) => {
      if (event.key !== "Tab") return;
      const controls = event.currentTarget.querySelectorAll<HTMLElement>("button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled)");
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (!first) {
        event.preventDefault();
        title.current?.focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }}>
    <div className="space-y-4">
      <header className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">Transaction review</p>
          <Button type="button" variant="ghost" aria-label="Close transaction review" data-review-close className="size-11 p-0 text-muted-foreground"
            disabled={busy} onClick={() => dialog.current?.close()}><X size={18} aria-hidden="true" /></Button>
        </div>
        <h3 id="owner-review-title" ref={title} tabIndex={-1} className="text-2xl font-semibold tracking-tight focus:outline-none">{ownerActionNames[kind]}</h3>
      </header>
      {children}
    </div>
  </dialog>;
}
