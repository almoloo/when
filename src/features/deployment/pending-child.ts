import {
  encodeFunctionData, isAddressEqual, parseEventLogs, zeroAddress, type Address, type Hash, type Hex, type PublicClient,
} from "viem";

import { lasnaChainId } from "../../config/workflow-release";
import { workflowAbi, workflowFactoryAbi, workflowFactoryRuntimeHash } from "../../lib/blockchain/workflow-v1-artifacts";
import type { ActivationJournal } from "./activation";
import type { reviewDeployment } from "./plan";
import { ReceiptVerificationError } from "./receipt-recovery";

type DeploymentQuote = Awaited<ReturnType<typeof reviewDeployment>>;

export async function prepareReviewedCreation(
  quote: DeploymentQuote,
  switchNetwork: () => Promise<void>,
  reviewIsCurrent: () => boolean,
  refresh: () => Promise<DeploymentQuote>,
) {
  await switchNetwork();
  if (!reviewIsCurrent()) throw new Error("The deployment review changed. Refresh the quote.");
  const refreshed = await refresh();
  if (!reviewIsCurrent() || refreshed.configHash !== quote.configHash || refreshed.factory !== quote.factory ||
      refreshed.owner !== quote.owner || refreshed.lasnaFunding !== quote.lasnaFunding ||
      refreshed.lasnaQuote.estimatedGasFee > quote.lasnaQuote.estimatedGasFee) {
    throw new Error("The factory, configuration, funding or estimated fee changed. Refresh the deployment quote.");
  }
  return refreshed;
}

export type PendingCreation = {
  version: 1;
  key: string;
  draftId: string;
  attemptId: string;
  release: Hash;
  chainId: typeof lasnaChainId;
  owner: Address;
  factory: Address;
  config: Hex;
  configHash: Hash;
  policyHash: Hash;
  destination: 84532 | 1301 | null;
  value: string;
  executorFunding: string;
  assets: { token: Address; decimals: number; allowance: string; prefund: string }[];
  nonce: number;
  activation?: ActivationJournal;
  operation:
    | { state: "submitting" }
    | { state: "declined" }
    | { state: "submitted" | "reverted" | "cancelled"; hash: Hash }
    | { state: "confirmed"; hash: Hash; child: Address; registryIndex?: string };
};

export function creationKey(draftId: string, owner: Address) {
  return `${draftId}:${owner.toLowerCase()}`;
}

export function creationIntent(
  draftId: string, quote: Awaited<ReturnType<typeof reviewDeployment>>, nonce: number, attemptId: string,
): PendingCreation {
  return {
    version: 1, key: creationKey(draftId, quote.owner), draftId, attemptId,
    release: workflowFactoryRuntimeHash, chainId: lasnaChainId,
    owner: quote.owner, factory: quote.factory, config: quote.config, configHash: quote.configHash,
    policyHash: quote.policyHash, destination: quote.destination,
    value: quote.lasnaFunding.toString(), executorFunding: quote.executorFunding.toString(),
    assets: quote.assets.map((asset) => ({
      ...asset, allowance: asset.allowance.toString(), prefund: asset.prefund.toString(),
    })),
    nonce, operation: { state: "submitting" },
  };
}

export function creationCall(record: PendingCreation) {
  return {
    address: record.factory, abi: workflowFactoryAbi, functionName: "create",
    args: [record.config], account: record.owner, nonce: record.nonce, value: BigInt(record.value),
  } as const;
}

type Reader = Pick<PublicClient, "getChainId" | "getTransaction" | "getTransactionReceipt" | "readContract">;

export async function verifyCreation(reader: Reader, record: PendingCreation, hash: Hash): Promise<PendingCreation["operation"]> {
  if (await reader.getChainId() !== record.chainId) throw new Error("Lasna RPC returned the wrong chain.");
  const [tx, receipt] = await Promise.all([
    reader.getTransaction({ hash }), reader.getTransactionReceipt({ hash }),
  ]);
  const input = encodeFunctionData(creationCall(record));
  if (tx.hash !== hash || receipt.transactionHash !== hash || !tx.to || !receipt.to ||
      !isAddressEqual(tx.from, record.owner) || !isAddressEqual(receipt.from, record.owner) ||
      !isAddressEqual(tx.to, receipt.to) || tx.nonce !== record.nonce || tx.blockHash !== receipt.blockHash) {
    throw new ReceiptVerificationError("mismatch", "The transaction does not match this deployment attempt.");
  }
  if (isAddressEqual(tx.to, record.owner) && tx.input === "0x" && tx.value === 0n) {
    return { state: "cancelled", hash };
  }
  if (!isAddressEqual(tx.to, record.factory) || tx.value !== BigInt(record.value) ||
      tx.input.toLowerCase() !== input.toLowerCase()) {
    throw new ReceiptVerificationError("mismatch", "The transaction does not match this deployment attempt.");
  }
  if (receipt.status !== "success") return { state: "reverted", hash };

  const [event, duplicate] = parseEventLogs({
    abi: workflowFactoryAbi, eventName: "WorkflowCreated",
    logs: receipt.logs.filter((log) => isAddressEqual(log.address, record.factory)),
  });
  if (!event || duplicate || !isAddressEqual(event.args.owner, record.owner) ||
      event.args.configHash !== record.configHash || isAddressEqual(event.args.workflow, zeroAddress)) {
    throw new ReceiptVerificationError("evidence", "The receipt does not contain the expected factory creation event.");
  }
  const child = event.args.workflow;
  const at = { address: child, abi: workflowAbi, blockNumber: receipt.blockNumber } as const;
  const registered = { address: record.factory, abi: workflowFactoryAbi, blockNumber: receipt.blockNumber } as const;
  const [owner, configHash, policyHash, status, executor, count] = await Promise.all([
    reader.readContract({ ...at, functionName: "owner" }),
    reader.readContract({ ...at, functionName: "configHash" }),
    reader.readContract({ ...at, functionName: "policyHash" }),
    reader.readContract({ ...at, functionName: "status" }),
    reader.readContract({ ...at, functionName: "executor" }),
    reader.readContract({ ...registered, functionName: "workflowCount", args: [record.owner] }),
  ]);
  if (!isAddressEqual(owner, record.owner) || configHash !== record.configHash ||
      policyHash !== record.policyHash || status !== 0 || !isAddressEqual(executor, zeroAddress)) {
    throw new ReceiptVerificationError("evidence", "Lasna did not confirm the expected pending workflow.");
  }
  // Bounded registry read at the receipt block. Search from the latest entry
  // because this receipt appended a workflow for the owner in that block.
  for (let index = count; index > 0n && index + 12n > count; index -= 1n) {
    const entry = await reader.readContract({
      ...registered, functionName: "workflowAt", args: [record.owner, index - 1n],
    });
    if (isAddressEqual(entry, child)) return { state: "confirmed", hash, child, registryIndex: (index - 1n).toString() };
  }
  throw new ReceiptVerificationError("evidence", "The child could not be verified in the owner’s factory registry.");
}
