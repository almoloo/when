import {
  encodeFunctionData, erc20Abi, isAddress, isAddressEqual, parseAbi, parseEventLogs, parseUnits, zeroAddress,
  type Address, type Hex, type PublicClient,
} from "viem";

import { testnets } from "../../config/chains";
import { lasnaChainId } from "../../config/workflow-release";
import type { TestnetChainId } from "../../lib/blockchain/client";
import { actionExecutorAbi, workflowAbi } from "../../lib/blockchain/workflow-v1-artifacts";
import { readFeeState, readPublicFlow, type FlowClients, type FoundFlow } from "./discovery";
import { readExecutorBinding } from "./executor-binding";

export type OwnerActionKind = "pause" | "resume" | "fundLasna" | "withdrawLasna" |
  "fundExecutor" | "enablePendingExecutor" | "disableExecutor" | "withdrawExecutor" | "withdrawToken" | "revokeAllowance";

export const ownerActionNames: Record<OwnerActionKind, string> = {
  pause: "Pause future triggers",
  resume: "Resume subscriptions",
  fundLasna: "Fund Lasna reserves",
  withdrawLasna: "Withdraw Lasna contract balance",
  fundExecutor: "Fund callback reserves",
  enablePendingExecutor: "Re-enable pending executor",
  disableExecutor: "Disable executor permission",
  withdrawExecutor: "Withdraw executor contract balance",
  withdrawToken: "Withdraw executor tokens",
  revokeAllowance: "Revoke token allowance",
};

export type OwnerActionInput = { kind: OwnerActionKind; amount: string; token?: Address };
export type OwnerCall = {
  kind: OwnerActionKind; chainId: TestnetChainId; target: Address; data: Hex; value: string;
  amount?: string; asset?: Address; recipient?: Address;
};

export type { FoundFlow } from "./discovery";

const accounting = parseAbi(["function depositTo(address account) payable"]);
export const ownerQuoteLifetimeMs = 60_000;
const maxTokenUnits = (1n << 256n) - 1n;

export async function prepareReviewedOwnerAction(
  reviewed: { call: OwnerCall; fee: bigint },
  switchNetwork: () => Promise<void>,
  reviewIsCurrent: () => boolean,
  refresh: () => Promise<{ call: OwnerCall; fee: bigint }>,
) {
  await switchNetwork();
  if (!reviewIsCurrent()) throw new Error("The operation or quote changed. Review it again.");
  const fresh = await refresh();
  if (!reviewIsCurrent() || JSON.stringify(fresh.call) !== JSON.stringify(reviewed.call) || fresh.fee > reviewed.fee) {
    throw new Error("The operation or fee changed. Review it again.");
  }
  return fresh;
}

export function exactAmount(text: string, decimals: number) {
  if (text.length > 80 || !/^\d+(?:\.\d+)?$/.test(text) || (text.split(".")[1]?.length ?? 0) > decimals) {
    throw new Error("Enter a positive amount in the asset’s displayed units.");
  }
  const value = parseUnits(text, decimals);
  if (value <= 0n || value > maxTokenUnits) throw new Error("Enter a positive amount within the asset limit.");
  return value;
}

export function ownerActionOptions(flow: Pick<FoundFlow, "view" | "workflow">, hasExecutor = !isAddressEqual(flow.view.executor, zeroAddress)) {
  const { state } = flow.view;
  const options: OwnerActionKind[] = ["fundLasna"];
  if (state === "Active") options.push("pause");
  if (state === "Paused") options.push("resume");
  if (state !== "Active") options.push("withdrawLasna");
  if (hasExecutor) {
    if (state === "Pending") options.push("enablePendingExecutor");
    options.push("fundExecutor", "disableExecutor", "withdrawExecutor");
    if (flow.workflow?.policies.length) options.push("withdrawToken");
    if (flow.workflow?.policies.some((policy) => policy.funding === "allowance")) options.push("revokeAllowance");
  }
  return options;
}

export function hasResumeFeeFunds(fees?: { balance?: bigint; reserves?: bigint; debt?: bigint }) {
  return fees?.debt === 0n && fees.balance !== undefined && fees.reserves !== undefined && fees.balance + fees.reserves > 0n;
}

type Source = { address: Address; index?: bigint; pendingExecutor?: Address };

export async function planOwnerAction(client: FlowClients, source: Source, owner: Address, input: OwnerActionInput): Promise<OwnerCall> {
  const flow = await readPublicFlow(client, source.address, source.index);
  if (flow.state !== "found" || !flow.workflow || !isAddressEqual(owner, flow.owner)) {
    throw new Error("Only the verified owner of a supported workflow can manage it.");
  }
  const { kind, token, amount } = input;
  const { view, funding, address: child } = flow;
  const executor = view.state === "Pending" && isAddressEqual(view.executor, zeroAddress)
    ? source.pendingExecutor ?? zeroAddress : view.executor;
  const hasExecutor = !isAddressEqual(executor, zeroAddress);
  if (!ownerActionOptions(flow, hasExecutor).includes(kind)) {
    throw new Error("This action is unavailable in the workflow’s current state.");
  }
  const lasna = { kind, chainId: lasnaChainId, target: child, value: "0" } as const;
  if (kind === "pause" || kind === "resume") {
    if (kind === "resume") {
      let destinationReady = view.destination === 0n;
      const chainId = flow.workflow.destinationChainId;
      if (hasResumeFeeFunds(funding.lasna) && chainId !== null && hasExecutor) {
        const reader = client(chainId);
        destinationReady = await readExecutorBinding(reader, flow, chainId, executor).then(async (contract) => {
          const [enabled, fees] = await Promise.all([
            reader.readContract({ ...contract, functionName: "enabled" }),
            readFeeState(reader, chainId, executor),
          ]);
          return enabled && hasResumeFeeFunds(fees);
        }).catch(() => false);
      }
      if (!hasResumeFeeFunds(funding.lasna) || !destinationReady) {
        throw new Error("Verify fee funding and clear debt before resuming. A destination executor must also be enabled.");
      }
    }
    return { ...lasna, data: encodeFunctionData({ abi: workflowAbi, functionName: kind }) };
  }
  if (kind === "fundLasna") {
    const target = testnets[lasnaChainId].service;
    return { ...lasna, target, recipient: child, value: exactAmount(amount, 18).toString(),
      data: encodeFunctionData({ abi: accounting, functionName: "depositTo", args: [child] }) };
  }
  if (kind === "withdrawLasna") {
    const value = exactAmount(amount, 18);
    if (!funding.lasna || funding.lasna.balance < value) throw new Error("The amount exceeds the Lasna contract balance.");
    return { ...lasna, amount: value.toString(), recipient: owner,
      data: encodeFunctionData({ abi: workflowAbi, functionName: "withdrawNative", args: [value] }) };
  }

  const chainId = Number(view.destination);
  if (!hasExecutor || (chainId !== 84532 && chainId !== 1301)) throw new Error("No supported bound executor is available.");
  const reader = client(chainId);
  const contract = await readExecutorBinding(reader, flow, chainId, executor);
  const enabled = await reader.readContract({ ...contract, functionName: "enabled" });
  const destination = { kind, chainId, target: executor, value: "0" } as const;
  if (kind === "fundExecutor") {
    return {
      ...destination, target: testnets[chainId].service, recipient: executor, value: exactAmount(amount, 18).toString(),
      data: encodeFunctionData({ abi: accounting, functionName: "depositTo", args: [executor] }),
    };
  }
  if (kind === "enablePendingExecutor") {
    if (enabled) throw new Error("Executor permission is already enabled.");
    return { ...destination, data: encodeFunctionData({ abi: actionExecutorAbi, functionName: "setEnabled", args: [true] }) };
  }
  if (kind === "disableExecutor") {
    if (!enabled) throw new Error("Executor permission is already disabled.");
    return { ...destination, data: encodeFunctionData({ abi: actionExecutorAbi, functionName: "setEnabled", args: [false] }) };
  }
  if (kind === "withdrawExecutor") {
    if (enabled) throw new Error("Disable the executor before withdrawing its native balance.");
    const value = exactAmount(amount, 18);
    if (await reader.getBalance({ address: executor }) < value) throw new Error("The amount exceeds the executor contract balance.");
    return { ...destination, amount: value.toString(), recipient: owner,
      data: encodeFunctionData({ abi: actionExecutorAbi, functionName: "withdrawNative", args: [value] }) };
  }

  const policy = token && isAddress(token) && flow.workflow.policies.find((entry) =>
    isAddressEqual(entry.token, token) && (kind !== "revokeAllowance" || entry.funding === "allowance"));
  if (!token || !policy) throw new Error("Choose a token used by this workflow’s spending policy.");
  const erc20 = { address: token, abi: erc20Abi } as const;
  if (kind === "revokeAllowance") {
    const allowance = await reader.readContract({ ...erc20, functionName: "allowance", args: [owner, executor] });
    if (allowance === 0n) throw new Error("The token allowance is already zero.");
    return { ...destination, target: token, asset: token, recipient: executor, amount: "0",
      data: encodeFunctionData({ abi: erc20Abi, functionName: "approve", args: [executor, 0n] }) };
  }
  if (enabled) throw new Error("Disable the executor before withdrawing its token balance.");
  const decimals = await reader.readContract({ ...erc20, functionName: "decimals" });
  if (decimals !== policy.decimals) throw new Error("The token decimals differ from the saved policy.");
  const value = exactAmount(amount, decimals);
  const balance = await reader.readContract({ ...erc20, functionName: "balanceOf", args: [executor] });
  if (balance < value) throw new Error("The amount exceeds the executor token balance.");
  return { ...destination, amount: value.toString(), asset: token, recipient: owner,
    data: encodeFunctionData({ abi: actionExecutorAbi, functionName: "withdrawToken", args: [token, value] }) };
}

export type OwnerOperation = OwnerCall & {
  version: 1; key: string; attemptId: string; owner: Address; child: Address; nonce: number;
  state: "submitting" | "submitted" | "confirmed" | "reverted" | "declined" | "cancelled";
  hash?: Hex;
};

export async function verifyOwnerReceipt(
  reader: Pick<PublicClient, "getChainId" | "getTransaction" | "getTransactionReceipt" | "readContract">,
  operation: OwnerOperation,
  hash: Hex,
): Promise<OwnerOperation> {
  if (await reader.getChainId() !== operation.chainId) throw new Error("The RPC returned the wrong network.");
  const [tx, receipt] = await Promise.all([reader.getTransaction({ hash }), reader.getTransactionReceipt({ hash })]);
  if (tx.hash !== hash || receipt.transactionHash !== hash || !tx.blockHash || tx.blockHash !== receipt.blockHash ||
      !isAddressEqual(tx.from, receipt.from) || !tx.to || !receipt.to || !isAddressEqual(tx.to, receipt.to)) {
    throw new Error("The receipt differs from the reviewed transaction.");
  }

  // A relayer's sender and nonce belong to the outer transaction. The saved
  // wallet hash and the bound executor's owner-only event identify the permission change.
  const enable = operation.kind === "enablePendingExecutor";
  const relayEnvelope = tx.type === "eip7702" || (tx.type === "eip1559" && operation.kind === "disableExecutor");
  if (relayEnvelope && tx.chainId === operation.chainId &&
      (operation.kind === "disableExecutor" || enable) && operation.state === "submitted" &&
      operation.hash?.toLowerCase() === hash.toLowerCase() && operation.value === "0" &&
      operation.data.toLowerCase() === encodeFunctionData({
        abi: actionExecutorAbi, functionName: "setEnabled", args: [enable],
      }) && receipt.status === "success" && !isAddressEqual(tx.from, operation.owner)) {
    const changes = parseEventLogs({
      abi: actionExecutorAbi,
      eventName: "PermissionChanged",
      logs: receipt.logs.filter((log) => !log.removed && isAddressEqual(log.address, operation.target)),
      strict: true,
    });
    if (changes.length !== 1 || changes[0].args.enabled !== enable) {
      throw new Error("The saved receipt does not show the reviewed permission change.");
    }
    const boundExecutor = { address: operation.target, abi: actionExecutorAbi, blockNumber: receipt.blockNumber } as const;
    const [owner, workflow, enabled] = await Promise.all([
      reader.readContract({ ...boundExecutor, functionName: "owner" }),
      reader.readContract({ ...boundExecutor, functionName: "workflow" }),
      reader.readContract({ ...boundExecutor, functionName: "enabled" }),
    ]);
    if (!isAddressEqual(owner, operation.owner) || !isAddressEqual(workflow, operation.child) || enabled !== enable) {
      throw new Error("The executor binding or permission state could not be verified.");
    }
    return { ...operation, state: "confirmed", hash };
  }

  if (tx.nonce !== operation.nonce || !isAddressEqual(tx.from, operation.owner)) {
    throw new Error("The receipt differs from the reviewed transaction.");
  }
  if (isAddressEqual(tx.to, operation.owner) && tx.value === 0n && tx.input === "0x") {
    return { ...operation, state: "cancelled", hash };
  }
  if (!isAddressEqual(tx.to, operation.target) || tx.input.toLowerCase() !== operation.data.toLowerCase() ||
      tx.value !== BigInt(operation.value)) throw new Error("The transaction input differs from the reviewed operation.");
  if (receipt.status !== "success") return { ...operation, state: "reverted", hash };
  if (operation.kind === "revokeAllowance") {
    if (!operation.asset || !operation.recipient) throw new Error("The saved allowance review is incomplete.");
    const allowance = await reader.readContract({
      address: operation.asset, abi: erc20Abi, functionName: "allowance",
      args: [operation.owner, operation.recipient], blockNumber: receipt.blockNumber,
    });
    if (allowance !== 0n) throw new Error("The transaction was mined, but the token allowance is still nonzero.");
  }
  if ((operation.kind === "disableExecutor" || operation.kind === "enablePendingExecutor") && await reader.readContract({
    address: operation.target, abi: actionExecutorAbi, functionName: "enabled", blockNumber: receipt.blockNumber,
  }) !== (operation.kind === "enablePendingExecutor")) {
    throw new Error("The transaction was mined, but executor permission differs from the review.");
  }
  return { ...operation, state: "confirmed", hash };
}
