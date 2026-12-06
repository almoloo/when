import { zeroAddress, zeroHash } from "viem";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ActivationOperation } from "../../features/deployment/activation";
import type { PendingCreation } from "../../features/deployment/pending-child";

const database = vi.hoisted(() => ({ creations: { get: vi.fn(), put: vi.fn() }, ownerOperations: { get: vi.fn() } }));

vi.mock("dexie", () => ({
  default: class {
    version() { return { stores: () => undefined }; }
    table(name: keyof typeof database) { return database[name]; }
    transaction(...args: unknown[]) { return (args.at(-1) as () => unknown)(); }
  },
}));

import { claimCreation, DeploymentJournalConflict, getCreation, settleActivation, updateActivation, updateCreation } from "./deployments";

const pending: PendingCreation = {
  version: 1, draftId: "draft", key: "draft:owner", attemptId: "first", chainId: 5318007,
  owner: zeroAddress, factory: zeroAddress, destination: null, nonce: 7, config: "0x", configHash: zeroHash,
  policyHash: zeroHash, release: zeroHash, value: "0", executorFunding: "0", assets: [],
  operation: { state: "submitting" },
};
const replacement = `0x${"a".repeat(64)}` as const;
const walletHash = { state: "submitted", hash: zeroHash } as const;
const declined = { state: "declined" } as const;
const created = { state: "confirmed", hash: replacement, child: zeroAddress } as const;
const step: ActivationOperation = { kind: "lasnaFunding", chainId: 5318007, data: "0x", value: "1", nonce: 8, state: "submitting" };

beforeEach(() => {
  let saved: PendingCreation | undefined;
  database.creations.get.mockImplementation(async () => saved);
  database.creations.put.mockImplementation(async (record: PendingCreation) => { saved = record; });
  database.ownerOperations.get.mockResolvedValue(undefined);
});

describe("creation receipt recovery", () => {
  it("locks duplicate creation and rejects a hash or decline arriving after verified recovery", async () => {
    await claimCreation(pending);
    await expect(claimCreation({ ...pending, attemptId: "second" })).rejects.toThrow(DeploymentJournalConflict);
    const verified = await updateCreation(pending, created);
    await expect(updateCreation(pending, walletHash)).rejects.toThrow(DeploymentJournalConflict);
    await expect(updateCreation(pending, declined)).rejects.toThrow(DeploymentJournalConflict);
    await expect(getCreation(pending.key)).resolves.toEqual(verified);
  });

  it("accepts a verified replacement when the wallet hash arrived during receipt verification", async () => {
    await claimCreation(pending);
    await expect(updateCreation(pending, walletHash)).resolves.toMatchObject({ operation: walletHash });
    await expect(updateCreation(pending, created)).resolves.toMatchObject({ operation: created });
  });

  it("releases a declined attempt and protects the next attempt from stale results", async () => {
    await claimCreation(pending);
    await expect(updateCreation(pending, declined)).resolves.toMatchObject({ operation: declined });
    const next = { ...pending, attemptId: "second" };
    await claimCreation(next);
    await expect(updateCreation(pending, created)).rejects.toThrow(DeploymentJournalConflict);
    await expect(getCreation(pending.key)).resolves.toEqual(next);
  });
});

describe("activation receipt recovery", () => {
  async function claimStep() {
    const creation = { ...pending, operation: created };
    await claimCreation(creation);
    return updateActivation(creation, () => [step]);
  }

  it("keeps a late wallet response from changing the next operation", async () => {
    const claimed = await claimStep();
    const verified = await settleActivation(claimed, { ...step, state: "confirmed", hash: replacement });
    const next = await updateActivation(verified, (history) => [...history, { ...step, nonce: 9 }]);
    await expect(settleActivation(claimed, { ...step, ...walletHash })).rejects.toThrow(DeploymentJournalConflict);
    await expect(settleActivation(claimed, { ...step, ...declined })).rejects.toThrow(DeploymentJournalConflict);
    await expect(getCreation(pending.key)).resolves.toEqual(next);
  });

  it("accepts the verified receipt after a wallet hash updated the same operation", async () => {
    const claimed = await claimStep();
    await expect(settleActivation(claimed, { ...step, ...walletHash })).resolves.toMatchObject({
      activation: { operations: [{ ...step, ...walletHash }] },
    });
    const verified: ActivationOperation = { ...step, state: "confirmed", hash: replacement };
    await expect(settleActivation(claimed, verified)).resolves.toMatchObject({
      activation: { operations: [verified] },
    });
  });
});
