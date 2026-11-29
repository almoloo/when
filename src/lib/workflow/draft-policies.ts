import { choiceIndex } from "./block-catalog";
import type { DraftContent, DraftStep } from "./draft-schema";

export function removeDraftPolicy(draft: DraftContent, index: number): DraftContent {
  if (!Number.isInteger(index) || !draft.policies[index]) return draft;

  function remap(steps: DraftStep[]): DraftStep[] {
    return steps.map((step) => {
      if (step.kind === "if") return { ...step, then: remap(step.then), otherwise: remap(step.otherwise) };
      if (step.kind !== "transfer" && step.kind !== "deposit") return step;

      const selected = choiceIndex(step.policy);
      if (!draft.policies[selected] || selected < index) return step;
      return { ...step, policy: selected === index ? null : String(selected - 1) };
    });
  }

  return {
    ...draft,
    policies: draft.policies.filter((_, position) => position !== index),
    steps: remap(draft.steps),
  };
}

export function changeDraftDestination(draft: DraftContent, destinationChainId: string | null): DraftContent {
  if (draft.destinationChainId === destinationChainId) return draft;
  return {
    ...draft,
    destinationChainId,
    policies: draft.policies.map((policy) => ({ ...policy, token: null, target: null })),
  };
}
