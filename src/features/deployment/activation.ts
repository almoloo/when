import {
  encodeDeployData, encodeFunctionData, erc20Abi, isAddressEqual, keccak256, parseAbi, parseEventLogs,
  stringToHex, numberToHex, zeroAddress, type Address, type Hash, type Hex, type PublicClient,
} from "viem";

import { testnets } from "../../config/chains";
import { lasnaChainId } from "../../config/workflow-release";
import type { TestnetChainId } from "../../lib/blockchain/client";
import { verifySavingsVault, verifyWorkflowFactory } from "../../lib/blockchain/release";
import { actionExecutorAbi, actionExecutorBytecode, workflowAbi } from "../../lib/blockchain/workflow-v1-artifacts";
import { decodeWorkflow, policyTuples } from "../../lib/workflow/codec";
import { deploymentIntent } from "./plan";
import { verifyCreation, type PendingCreation } from "./pending-child";
import { ReceiptVerificationError } from "./receipt-recovery";

export type ActivationStep = {
  kind: "lasnaFunding" | "deployExecutor" | "executorFunding" | "prefund" | "allowance" | "activate";
  chainId: TestnetChainId;
  to?: Address;
  data: Hex;
  value: string;
  token?: Address;
  target?: Address;
  amount?: string;
};

export const stepLabel = {
  lasnaFunding: "Fund Lasna reactions",
  deployExecutor: "Deploy dedicated executor",
  executorFunding: "Fund destination callback fees",
  prefund: "Prefund destination tokens",
  allowance: "Set the exact executor allowance",
  activate: "Activate workflow",
} satisfies Record<ActivationStep["kind"], string>;

export type ActivationOperation = ActivationStep & {
  nonce: number;
  state: "submitting" | "submitted" | "confirmed" | "reverted" | "declined" | "cancelled";
  hash?: Hash;
  executor?: Address;
  subscriptionReceipt?: boolean;
};

export type ActivationJournal = { revision: number; operations: ActivationOperation[] };

export async function prepareReviewedActivation(
  reviewed: { step: ActivationStep; fee: bigint },
  switchNetwork: () => Promise<void>,
  reviewIsCurrent: () => boolean,
  refresh: () => Promise<{ step: ActivationStep; fee: bigint }>,
) {
  await switchNetwork();
  if (!reviewIsCurrent()) throw new Error("The operation or quote changed. Check the next transaction again.");
  const refreshed = await refresh();
  const left = reviewed.step;
  const right = refreshed.step;
  if (!reviewIsCurrent() || left.kind !== right.kind || left.chainId !== right.chainId ||
      left.to !== right.to || left.data !== right.data || left.value !== right.value ||
      left.target !== right.target || left.token !== right.token || left.amount !== right.amount ||
      refreshed.fee > reviewed.fee) {
    throw new Error("The operation or estimated fee changed. Review a new quote.");
  }
  return refreshed;
}

const accountingAbi = parseAbi([
  "function reserves(address account) view returns (uint256)",
  "function debt(address account) view returns (uint256)",
  "function depositTo(address account) payable",
]);
const subscribeTopic = keccak256(stringToHex("Subscribe(address,uint256,address,uint256,uint256,uint256,uint256)"));

type Reader = Pick<PublicClient,
  "getChainId" | "getCode" | "getBalance" | "readContract" | "getTransaction" | "getTransactionReceipt"
>;
type ReadChain = (id: TestnetChainId) => Reader;

function childAddress(creation: PendingCreation) {
  if (creation.operation.state !== "confirmed") throw new Error("Verify the pending child first.");
  return creation.operation.child;
}

function snapshot(creation: PendingCreation) {
  const workflow = decodeWorkflow(creation.config);
  const intent = deploymentIntent(workflow, creation.owner);
  if (intent.configHash !== creation.configHash || intent.policyHash !== creation.policyHash ||
      intent.destination !== creation.destination || intent.lasnaFunding.toString() !== creation.value ||
      intent.executorFunding.toString() !== creation.executorFunding) {
    throw new Error("The stored deployment snapshot does not match the reviewed workflow.");
  }
  return { workflow, intent, oneShot: workflow.steps.at(-1)?.kind === "pause" };
}

async function funding(reader: Reader, chainId: TestnetChainId, target: Address, required: bigint) {
  const service = testnets[chainId].service;
  const read = { address: service, abi: accountingAbi, args: [target] } as const;
  const [balance, reserves, debt] = await Promise.all([
    reader.getBalance({ address: target }),
    reader.readContract({ ...read, functionName: "reserves" }),
    reader.readContract({ ...read, functionName: "debt" }),
  ]);
  const available = balance + reserves;
  return debt + (available < required ? required - available : 0n);
}

function topUp(kind: "lasnaFunding" | "executorFunding", chainId: TestnetChainId, target: Address, value: bigint): ActivationStep {
  return {
    kind, chainId, target, to: testnets[chainId].service, value: value.toString(),
    data: encodeFunctionData({ abi: accountingAbi, functionName: "depositTo", args: [target] }),
  };
}

async function destinationVault(reader: Reader, chainId: 84532 | 1301, workflow: ReturnType<typeof snapshot>["workflow"], blockNumber?: bigint) {
  let vault = zeroAddress as Address;
  for (const policy of workflow.policies) {
    if (policy.kind !== "deposit") continue;
    vault = await verifySavingsVault(reader, chainId, policy.token, undefined, blockNumber);
    if (!isAddressEqual(policy.target, vault)) throw new Error("The saved vault policy does not match the release vault.");
  }
  return vault;
}

async function verifyExecutor(
  reader: Reader, chainId: 84532 | 1301, address: Address, creation: PendingCreation, vault: Address, oneShot: boolean, blockNumber?: bigint,
) {
  const child = childAddress(creation);
  const code = await reader.getCode({ address, blockNumber });
  if (!code || code === "0x") throw new Error("The executor contract could not be found.");
  const contract = { address, abi: actionExecutorAbi, blockNumber } as const;
  const [owner, workflow, proxy, configHash, policyHash] = await Promise.all([
    reader.readContract({ ...contract, functionName: "owner" }),
    reader.readContract({ ...contract, functionName: "workflow" }),
    reader.readContract({ ...contract, functionName: "proxy" }),
    reader.readContract({ ...contract, functionName: "configHash" }),
    reader.readContract({ ...contract, functionName: "policyHash" }),
  ]);
  const [actualVault, actualOneShot, enabled] = await Promise.all([
    reader.readContract({ ...contract, functionName: "vault" }),
    reader.readContract({ ...contract, functionName: "oneShotRequired" }),
    blockNumber === undefined ? reader.readContract({ ...contract, functionName: "enabled" }) : true,
  ]);
  if (!isAddressEqual(owner, creation.owner) || !isAddressEqual(workflow, child) ||
      !isAddressEqual(proxy, testnets[chainId].service) || configHash !== creation.configHash ||
      policyHash !== creation.policyHash || !isAddressEqual(actualVault, vault) ||
      actualOneShot !== oneShot || !enabled) {
    throw new ReceiptVerificationError("evidence", "The executor bindings differ from the saved workflow or its permission is disabled.");
  }
}

export async function nextActivationStep(creation: PendingCreation, client: ReadChain): Promise<ActivationStep> {
  const child = childAddress(creation);
  const { workflow, intent, oneShot } = snapshot(creation);
  const lasna = client(lasnaChainId);
  const factory = await verifyWorkflowFactory(lasna);
  if (!isAddressEqual(factory, creation.factory) || creation.operation.state !== "confirmed") {
    throw new Error("The pending child belongs to a different factory release.");
  }
  const created = await verifyCreation(lasna, creation, creation.operation.hash);
  if (created.state !== "confirmed" || !isAddressEqual(created.child, child)) {
    throw new Error("The pending child receipt no longer matches the saved workflow.");
  }
  const current = { address: child, abi: workflowAbi } as const;
  const [status, previousExecutor] = await Promise.all([
    lasna.readContract({ ...current, functionName: "status" }),
    lasna.readContract({ ...current, functionName: "executor" }),
  ]);
  if (status !== 0 || !isAddressEqual(previousExecutor, zeroAddress)) {
    throw new Error("The workflow is no longer pending. Check Lasna before proceeding.");
  }
  const lasnaDue = await funding(lasna, lasnaChainId, child, intent.lasnaFunding);
  if (lasnaDue > 0n) return topUp("lasnaFunding", lasnaChainId, child, lasnaDue);

  let executor = zeroAddress as Address;
  if (intent.destination !== null) {
    const chainId = intent.destination;
    const reader = client(chainId);
    if (await reader.getChainId() !== chainId) throw new Error("The destination RPC returned the wrong chain.");
    const proxy = await reader.getCode({ address: testnets[chainId].service });
    if (!proxy || proxy === "0x") throw new Error("The official destination callback proxy could not be found.");
    const vault = await destinationVault(reader, chainId, workflow);
    const deployment = creation.activation?.operations.find((op) => op.kind === "deployExecutor" && op.state === "confirmed");
    if (!deployment?.executor) {
      return {
        kind: "deployExecutor", chainId, value: intent.executorFunding.toString(),
        data: encodeDeployData({
          abi: actionExecutorAbi, bytecode: actionExecutorBytecode,
          args: [creation.owner, child, intent.configHash, oneShot, policyTuples(workflow.policies), vault],
        }),
      };
    }
    executor = deployment.executor;
    await verifyExecutor(reader, chainId, executor, creation, vault, oneShot);
    const executorDue = await funding(reader, chainId, executor, intent.executorFunding);
    if (executorDue > 0n) return topUp("executorFunding", chainId, executor, executorDue);

    for (const asset of intent.assets) {
      const contract = { address: asset.token, abi: erc20Abi } as const;
      const [decimals, prefunded, permitted, walletBalance] = await Promise.all([
        reader.readContract({ ...contract, functionName: "decimals" }),
        reader.readContract({ ...contract, functionName: "balanceOf", args: [executor] }),
        reader.readContract({ ...contract, functionName: "allowance", args: [creation.owner, executor] }),
        reader.readContract({ ...contract, functionName: "balanceOf", args: [creation.owner] }),
      ]);
      if (decimals !== asset.decimals) throw new Error("A destination token’s decimals changed.");
      const needed = asset.prefund > prefunded ? asset.prefund - prefunded : 0n;
      if (walletBalance < needed + asset.allowance) throw new Error("The owner has insufficient destination tokens.");
      if (needed > 0n) {
        return {
          kind: "prefund", chainId, to: asset.token, token: asset.token, target: executor,
          value: "0", amount: needed.toString(),
          data: encodeFunctionData({ abi: erc20Abi, functionName: "transfer", args: [executor, needed] }),
        };
      }
      if (permitted !== asset.allowance) {
        return {
          kind: "allowance", chainId, to: asset.token, token: asset.token, target: executor,
          value: "0", amount: asset.allowance.toString(),
          data: encodeFunctionData({ abi: erc20Abi, functionName: "approve", args: [executor, asset.allowance] }),
        };
      }
    }
  }

  return {
    kind: "activate", chainId: lasnaChainId, to: child, target: executor, value: "0",
    data: encodeFunctionData({ abi: workflowAbi, functionName: "activate", args: [executor] }),
  };
}

export async function verifyActivationOperation(creation: PendingCreation, operation: ActivationOperation, hash: Hash, reader: Reader) {
  if (await reader.getChainId() !== operation.chainId) throw new Error("The RPC returned the wrong chain.");
  const [tx, receipt] = await Promise.all([reader.getTransaction({ hash }), reader.getTransactionReceipt({ hash })]);
  if (tx.hash !== hash || receipt.transactionHash !== hash || tx.blockHash !== receipt.blockHash ||
      !isAddressEqual(tx.from, creation.owner) || !isAddressEqual(receipt.from, creation.owner) ||
      tx.nonce !== operation.nonce) throw new ReceiptVerificationError("mismatch", "This receipt does not belong to the reviewed transaction.");
  if (tx.to && receipt.to && isAddressEqual(tx.to, creation.owner) && isAddressEqual(receipt.to, creation.owner) &&
      tx.input === "0x" && tx.value === 0n) return { ...operation, state: "cancelled" as const, hash };
  if ((operation.to
    ? !tx.to || !receipt.to || !isAddressEqual(tx.to, operation.to) || !isAddressEqual(receipt.to, operation.to)
    : tx.to !== null || receipt.to !== null) ||
      tx.input.toLowerCase() !== operation.data.toLowerCase() || tx.value !== BigInt(operation.value)) {
    throw new ReceiptVerificationError("mismatch", "The transaction target, calldata or value differs from the reviewed operation.");
  }
  if (receipt.status !== "success") return { ...operation, state: "reverted" as const, hash };
  const result: ActivationOperation = { ...operation, state: "confirmed", hash };
  if (operation.kind === "deployExecutor") {
    if (!receipt.contractAddress || operation.chainId === lasnaChainId) throw new ReceiptVerificationError("evidence", "The executor receipt lacks a contract address.");
    const { workflow, oneShot } = snapshot(creation);
    const vault = await destinationVault(reader, operation.chainId, workflow, receipt.blockNumber);
    await verifyExecutor(reader, operation.chainId, receipt.contractAddress, creation, vault, oneShot, receipt.blockNumber);
    result.executor = receipt.contractAddress;
  }
  if (operation.kind === "prefund" || operation.kind === "allowance") {
    const { token, target, amount } = operation;
    if (!token || !target || amount === undefined) throw new ReceiptVerificationError("evidence", "The saved token review is incomplete.");
    const at = { address: token, abi: erc20Abi, blockNumber: receipt.blockNumber } as const;
    if (operation.kind === "allowance") {
      if (await reader.readContract({ ...at, functionName: "allowance", args: [creation.owner, target] }) !== BigInt(amount)) {
        throw new ReceiptVerificationError("evidence", "The allowance readback did not match. Recovery is blocked until this transaction is reviewed.");
      }
    } else {
      const expected = snapshot(creation).intent.assets.find((asset) => isAddressEqual(asset.token, token))?.prefund;
      if (expected === undefined || await reader.readContract({ ...at, functionName: "balanceOf", args: [target] }) < expected) {
        throw new ReceiptVerificationError("evidence", "The token prefund was not credited in full. Check token compatibility before proceeding.");
      }
    }
  }
  if (operation.kind === "activate") {
    const child = childAddress(creation);
    const lifecycle = parseEventLogs({
      abi: workflowAbi, eventName: "LifecycleChanged", logs: receipt.logs.filter((log) => isAddressEqual(log.address, child)),
    }).find((entry) => entry.args.status === 1 && isAddressEqual(entry.args.executor, operation.target ?? zeroAddress));
    const at = { address: child, abi: workflowAbi, blockNumber: receipt.blockNumber } as const;
    const [status, executor] = await Promise.all([
      reader.readContract({ ...at, functionName: "status" }),
      reader.readContract({ ...at, functionName: "executor" }),
    ]);
    if (!lifecycle || status !== 1 || !isAddressEqual(executor, operation.target ?? zeroAddress)) {
      throw new ReceiptVerificationError("evidence", "The receipt did not verify activation and the expected executor binding.");
    }
    result.subscriptionReceipt = receipt.logs.some((log) => (
      isAddressEqual(log.address, testnets[lasnaChainId].service) &&
      log.topics[0] === subscribeTopic && log.topics[1]?.toLowerCase() === numberToHex(BigInt(child), { size: 32 })
    ));
  }
  return result;
}
