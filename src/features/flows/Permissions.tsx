"use client";

import { useEffect, useState } from "react";
import { formatUnits } from "viem";

import { testnets } from "../../config/chains";
import { createWorkflowPublicClient } from "../../lib/blockchain/client";
import type { FoundFlow } from "./discovery";
import { Funding } from "./Funding";
import { readPermissions, type PermissionState } from "./permission-reads";

function amount(value: bigint | undefined, decimals?: number) {
  if (value === undefined) return "Unavailable";
  return decimals === undefined ? `${value} base units` : formatUnits(value, decimals);
}

export function Permissions({ flow, completed }: { flow: FoundFlow; completed: boolean }) {
  const [permissions, setPermissions] = useState<PermissionState>();

  useEffect(() => {
    let active = true;
    void readPermissions(createWorkflowPublicClient, flow).then((result) => {
      if (active) setPermissions(result);
    }).catch(() => {
      if (active) setPermissions({ state: "unavailable" });
    });
    return () => { active = false; };
  }, [flow]);

  const verified = permissions?.state === "verified" ? permissions : undefined;
  const network = verified && testnets[verified.chainId];

  return <section aria-labelledby="permissions-title" className="space-y-4 rounded-xl border border-foreground/15 p-4">
    <h2 id="permissions-title" className="text-xl font-semibold tracking-tight">Permissions</h2>
    <dl className="grid gap-3 text-sm sm:grid-cols-2">
      <div><dt className="font-medium">Lasna workflow</dt><dd>{flow.view.state} · Subscription status unverified</dd></div>
      <div>
        <dt className="font-medium">Destination execution</dt>
        <dd>
          {!permissions ? "Reading…"
            : permissions.state === "local" ? "Local workflow · No destination executor"
            : permissions.state === "unbound" ? `${testnets[permissions.chainId].name} · No bound executor`
            : network && verified ? `${network.name} · ${verified.enabled === undefined ? "Permission unavailable" : verified.enabled ? "Enabled" : "Disabled"}`
            : "Executor binding unavailable"}
        </dd>
        {network && verified && <dd className="break-all"><a className="underline" href={`${network.explorer}/address/${verified.executor}`}>{verified.executor}</a></dd>}
      </div>
      {verified && <div>
        <dt className="font-medium">Destination one-shot</dt>
        <dd>{verified.oneShot === false ? "Off" : verified.oneShot === undefined ? "Unavailable"
          : completed ? "Consumed · Completion observed" : "On · Consumption unverified"}</dd>
      </div>}
    </dl>
    {permissions?.state !== "local" && <p className="text-sm text-foreground/75">
      Pausing stops future requests. Queued callbacks may still arrive. Disabling the executor blocks destination execution while disabled.
      Revoking token allowance blocks spending from the owner’s wallet through that allowance.
    </p>}
    <div className="space-y-2">
      <h3 className="font-semibold">Spending policies</h3>
      {flow.workflow?.policies.length === 0 && <p className="text-sm">No spending policies.</p>}
      {permissions && !verified && flow.workflow?.policies.length !== 0 && <p className="text-sm">Policy readbacks unavailable.</p>}
      {network && verified?.policies.map(({ policy, remaining, funds, decimalsVerified }, index) => (
        <div key={index} className="space-y-2 rounded-lg border border-foreground/15 p-3 text-sm">
          <h4 className="font-semibold">{policy.kind === "transfer" ? "Token transfer" : "Vault deposit"} · {network.name}</h4>
          <dl className="grid gap-x-4 gap-y-2 sm:grid-cols-2">
            <div><dt>Token</dt><dd className="break-all"><a className="underline" href={`${network.explorer}/address/${policy.token}`}>{policy.token}</a></dd></div>
            <div><dt>{policy.kind === "transfer" ? "Fixed recipient" : "Fixed vault"}</dt><dd className="break-all">{policy.target}</dd></div>
            <div><dt>Per-run cap</dt><dd className="break-all">{amount(BigInt(policy.maxPerRun), policy.decimals)}</dd></div>
            <div><dt>Lifetime cap</dt><dd className="break-all">{amount(BigInt(policy.maxTotal), policy.decimals)}</dd></div>
            <div><dt>Remaining policy budget</dt><dd className="break-all">{amount(remaining, policy.decimals)}</dd></div>
            <div>
              <dt>{policy.funding === "allowance" ? "Owner-to-executor token allowance" : "Prefunded executor token balance"}</dt>
              <dd className="break-all">{amount(funds, decimalsVerified ? policy.decimals : undefined)}</dd>
            </div>
          </dl>
          {!decimalsVerified && <p className="text-foreground/75">Token decimals could not be verified against the configured policy.</p>}
        </div>
      ))}
    </div>
    <div className="space-y-2">
      <h3 className="font-semibold">Network fees</h3>
      <Funding funding={{ ...flow.funding, destination: permissions?.state === "local" || permissions?.state === "unbound" || !permissions ? null : verified?.fees }} />
      {!permissions && <p className="text-sm" role="status">Reading destination permissions and funding…</p>}
    </div>
  </section>;
}
