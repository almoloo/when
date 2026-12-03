import type { ReactNode } from "react";
import { testnets } from "@/config/chains";
import { diagnoseDraftTrigger, staticEventTypes } from "@/lib/workflow/draft";
import type { DraftTrigger } from "@/lib/workflow/draft-schema";

import { EditorField as Field, fieldControl as control } from "./OperandField";
const hint = "text-xs text-foreground/70";
const button = "min-h-11 rounded-md border border-foreground/20 px-2 py-1 text-xs enabled:hover:bg-foreground/5 disabled:opacity-50";

export function TriggerFields({ trigger, destinationChainId, onChange, onRemoveEventField, disabled }: {
  trigger: DraftTrigger;
  destinationChainId: string | null;
  onChange: (trigger: DraftTrigger) => void;
  onRemoveEventField: (index: number) => void;
  disabled: boolean;
}) {
  const diagnostics = diagnoseDraftTrigger(trigger, destinationChainId);
  const error = (field: string) => diagnostics.find((diagnostic) => diagnostic.field === field)?.message;

  function input(field: string, label: string, value: string | null, update: (value: string | null) => void, numeric = false, help?: string) {
    return (
      <Field label={label} hint={help} error={value === null && error(field) ? "Enter a value" : error(field)}>
        {(attributes) => (
          <input
            {...attributes}
            className={control}
            autoComplete="off"
            spellCheck={false}
            inputMode={numeric ? "numeric" : undefined}
            value={value ?? ""}
            onChange={(event) => update(event.target.value || null)}
          />
        )}
      </Field>
    );
  }

  function select(field: string, label: string, value: string | null, update: (value: string | null) => void, options: ReactNode) {
    return (
      <Field label={label} error={error(field)}>
        {(attributes) => (
          <select {...attributes} className={control} value={value ?? ""} onChange={(event) => update(event.target.value || null)}>
            <option value="">Choose…</option>
            {options}
          </select>
        )}
      </Field>
    );
  }

  let fields: ReactNode;
  if (trigger.kind === "scheduled") {
    fields = (
      <>
        <div className="grid gap-3">
          {input("start", "Start time (Unix seconds)", trigger.start, (start) => onChange({ ...trigger, start }), true)}
          {input("interval", "Repeat interval (seconds)", trigger.interval, (interval) => onChange({ ...trigger, interval }), true)}
          {select("cron", "Cron cadence", trigger.cron, (cron) => onChange({ ...trigger, cron }), (
            <>
              <option value="10">Every 10 Lasna blocks</option>
              <option value="100">Every 100 Lasna blocks</option>
              <option value="1000">Every 1,000 Lasna blocks</option>
            </>
          ))}
        </div>
        <p className={hint}>Lasna Cron events check the timestamp thresholds. Scheduled callbacks go to Base Sepolia.</p>
      </>
    );
  } else {
    const chain = select("chainId", "Origin network", trigger.chainId, (chainId) => onChange({ ...trigger, chainId }), (
      <>
        <option value="84532">{testnets[84532].name}</option>
        <option value="1301">{testnets[1301].name} (route unverified)</option>
      </>
    ));
    if (trigger.kind === "contractEvent") {
      const indexedCount = trigger.fields.filter((field) => field.indexed).length;
      const hasFilters = trigger.filters.some((filter) => filter !== null);
      fields = (
        <>
          <div className="grid gap-3">
            {chain}
            {input("emitter", "Emitting contract address", trigger.emitter, (emitter) => onChange({ ...trigger, emitter }))}
          </div>
          {input("topic", "Event signature or topic", trigger.topic, (topic) => onChange({ ...trigger, topic }))}
          <p className={hint}>Use a signature such as Transfer(address,address,uint256) or a 32-byte hex topic. List the fields in declaration order.</p>
          <fieldset className="min-w-0 space-y-2">
            <legend className="font-medium">Event fields</legend>
            {trigger.fields.map((field, index) => {
              const update = (next: typeof field) => {
                onChange({ ...trigger, fields: trigger.fields.map((previous, position) => position === index ? next : previous) });
              };
              return (
                <div key={index} className="flex flex-wrap items-end gap-2">
                  <div className="min-w-0 flex-1 basis-32">
                    <fieldset disabled={hasFilters && field.indexed} className="min-w-0">
                      {select(`fields.${index}.kind`, `Field ${index + 1} type`, field.kind, (kind) => update({ ...field, kind }),
                        Object.entries(staticEventTypes).map(([kind, label]) => <option key={kind} value={kind}>{label}</option>))}
                    </fieldset>
                  </div>
                  <label className="flex items-center gap-1 py-1.5">
                    <input type="checkbox" checked={field.indexed} disabled={hasFilters || (!field.indexed && indexedCount >= 3)}
                      onChange={(event) => update({ ...field, indexed: event.target.checked })} />
                    Indexed
                  </label>
                  <button type="button" className={button} aria-label={`Remove field ${index + 1}`}
                    disabled={hasFilters && field.indexed}
                    onClick={() => onRemoveEventField(index)}>
                    Remove
                  </button>
                </div>
              );
            })}
            {error("fields") && <p className="text-xs text-destructive">{error("fields")}</p>}
            <button type="button" className={button} disabled={trigger.fields.length >= 8}
              onClick={() => onChange({ ...trigger, fields: [...trigger.fields, { kind: null, indexed: false }] })}>
              Add event field
            </button>
          </fieldset>
          {(indexedCount > 0 || hasFilters) && (
            <fieldset className="min-w-0 space-y-2">
              <legend className="font-medium">Indexed topic filters</legend>
              <p className={hint}>Leave a filter empty to match any value. Enter a full 32-byte hex word to match exactly.</p>
              {hasFilters && <p className={hint}>Clear filters before changing which event fields are indexed.</p>}
              {trigger.filters.map((filter, index) => (index < indexedCount || filter !== null) && (
                <div key={index}>
                  {input(`filters.${index}`, `Topic ${index + 1} filter`, filter, (value) => {
                    const filters = [...trigger.filters] as typeof trigger.filters;
                    filters[index] = value;
                    onChange({ ...trigger, filters });
                  })}
                </div>
              ))}
              {error("filters") && <p className="text-xs text-destructive">{error("filters")}</p>}
            </fieldset>
          )}
        </>
      );
    } else {
      const accountLabel = { tokenSent: "Sender address", tokenReceived: "Recipient address", tokenApproval: "Token owner address" }[trigger.kind];
      fields = (
        <div className="grid gap-3">
          {chain}
          {input("token", "ERC-20 token address", trigger.token, (token) => onChange({ ...trigger, token }), false, "The token your flow should watch.")}
          {input("account", accountLabel, trigger.account, (account) => onChange({ ...trigger, account }), false,
            trigger.kind === "tokenReceived" ? "Only matching incoming transfers trigger the flow." : undefined)}
          {input("decimals", "Token decimals", trigger.decimals, (decimals) => onChange({ ...trigger, decimals }), true, "Use the token’s actual decimal precision.")}
          {trigger.kind === "tokenApproval" && (
            <div className="space-y-1">
              {input("spender", "Spender address (optional)", trigger.spender, (spender) => onChange({ ...trigger, spender }))}
              <p className={hint}>Leave empty to match any spender.</p>
            </div>
          )}
        </div>
      );
    }
  }

  return (
    <fieldset disabled={disabled} className="min-w-0 space-y-3 text-sm">
      <legend className="sr-only">Trigger settings</legend>
      {fields}
      {error("route") && <p role="status" className="text-sm text-destructive">{error("route")}</p>}
    </fieldset>
  );
}
