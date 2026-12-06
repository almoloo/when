import Dexie, { liveQuery, type Table } from "dexie";
import type { ActivationOperation } from "../../features/deployment/activation";
import type { OwnerOperation } from "../../features/flows/owner-actions";
import type { PendingCreation } from "../../features/deployment/pending-child";

export class DeploymentJournalConflict extends Error {}

class DeploymentDatabase extends Dexie {
  readonly creations: Table<PendingCreation, string>;
  readonly ownerOperations: Table<OwnerOperation, string>;

  constructor() {
    super("when-deployments");
    this.version(1).stores({ creations: "key" });
    this.version(2).stores({ ownerOperations: "key" });
    this.creations = this.table("creations");
    this.ownerOperations = this.table("ownerOperations");
  }
}

let database: DeploymentDatabase | undefined;
function deployments() {
  return database ??= new DeploymentDatabase();
}

export function getCreation(key: string) {
  return deployments().creations.get(key);
}

export function observeCreation(key: string) {
  return liveQuery(() => getCreation(key));
}

export async function claimCreation(record: PendingCreation) {
  const db = deployments();
  await db.transaction("rw", db.creations, async () => {
    const current = await db.creations.get(record.key);
    if (current && current.operation.state !== "declined" && current.operation.state !== "reverted" && current.operation.state !== "cancelled") {
      throw new DeploymentJournalConflict("This draft already has a deployment attempt. Reopen the review to recover it.");
    }
    await db.creations.put(record);
  });
}

export async function updateCreation(record: PendingCreation, operation: PendingCreation["operation"]) {
  const db = deployments();
  return db.transaction("rw", db.creations, async () => {
    const current = await db.creations.get(record.key);
    const sameState = current?.operation.state === record.operation.state &&
      (!("hash" in current.operation) || ("hash" in record.operation && current.operation.hash === record.operation.hash));
    // A wallet hash may arrive while the receipt's chain evidence is being checked.
    const walletHashArrived = current?.operation.state === "submitted" && record.operation.state === "submitting" &&
      isReceiptResult(operation.state);
    if (current?.attemptId !== record.attemptId || (!sameState && !walletHashArrived)) {
      throw new DeploymentJournalConflict("This deployment attempt changed in another tab. Reopen the review.");
    }
    const updated = { ...current, operation };
    await db.creations.put(updated);
    return updated;
  });
}

function isReceiptResult(state: ActivationOperation["state"]) {
  return state === "confirmed" || state === "reverted" || state === "cancelled";
}

type ActivationHistory = NonNullable<PendingCreation["activation"]>["operations"];

export function updateActivation(record: PendingCreation, change: (operations: ActivationHistory) => ActivationHistory) {
  return writeActivation(record, change);
}

export function settleActivation(record: PendingCreation, result: ActivationOperation) {
  return writeActivation(record, (history) => [...history.slice(0, -1), result], isReceiptResult(result.state));
}

async function writeActivation(
  record: PendingCreation,
  change: (operations: ActivationHistory) => ActivationHistory,
  verifiedReceipt = false,
) {
  const db = deployments();
  return db.transaction("rw", db.creations, db.ownerOperations, async () => {
    const current = await db.creations.get(record.key);
    const revision = current?.activation?.revision ?? 0;
    const expectedRevision = record.activation?.revision ?? 0;
    const history = current?.activation?.operations ?? [];
    const expected = record.activation?.operations ?? [];
    const walletHashArrived = verifiedReceipt && revision === expectedRevision + 1 && history.length === expected.length &&
      history.at(-1)?.state === "submitted" && expected.at(-1)?.state === "submitting";
    if (!current || current.attemptId !== record.attemptId || current.operation.state !== "confirmed" ||
        (revision !== expectedRevision && !walletHashArrived)) {
      throw new DeploymentJournalConflict("This activation changed in another tab. Reopen the review.");
    }
    const operations = change(history);
    if (operations.length > history.length) {
      const ownerOp = await db.ownerOperations.get(`${current.operation.child.toLowerCase()}:${current.owner.toLowerCase()}`);
      if (ownerOp?.state === "submitting" || ownerOp?.state === "submitted") {
        throw new Error("Resolve the pending owner transaction before continuing activation.");
      }
    }
    const updated = { ...current, activation: { operations, revision: revision + 1 } };
    await db.creations.put(updated);
    return updated;
  });
}

export function getOwnerOperation(key: string) {
  return deployments().ownerOperations.get(key);
}

export async function claimOwnerOperation(operation: OwnerOperation) {
  const db = deployments();
  return db.transaction("rw", db.ownerOperations, db.creations, async () => {
    const current = await db.ownerOperations.get(operation.key);
    if (current?.state === "submitting" || current?.state === "submitted") {
      throw new Error("Resolve the saved owner transaction before signing another.");
    }
    const activation = await db.creations.filter((creation) => (
      creation.operation.state === "confirmed" &&
      creation.operation.child.toLowerCase() === operation.child.toLowerCase() &&
      creation.owner.toLowerCase() === operation.owner.toLowerCase() &&
      !!creation.activation?.operations.some((entry) => entry.state === "submitting" || entry.state === "submitted")
    )).first();
    if (activation) throw new Error("Resolve the pending activation transaction before signing an owner operation.");
    return db.ownerOperations.put(operation);
  });
}

export async function settleOwnerOperation(current: OwnerOperation, next: OwnerOperation) {
  const db = deployments();
  return db.transaction("rw", db.ownerOperations, async () => {
    const record = await db.ownerOperations.get(current.key);
    if (!record || record.attemptId !== current.attemptId || record.state !== current.state || record.hash !== current.hash) {
      throw new Error("The owner transaction changed in another tab. Reload to recover it.");
    }
    await db.ownerOperations.put(next);
    return next;
  });
}
