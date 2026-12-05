import {
  encodeDeployData, erc20Abi, isAddressEqual, keccak256, maxUint256, parseEther, zeroAddress,
  type Address, type PublicClient,
} from "viem";

import { testnets } from "../../config/chains";
import { lasnaChainId, type DestinationChainId } from "../../config/workflow-release";
import type { TestnetChainId } from "../../lib/blockchain/client";
import { verifySavingsVault, verifyWorkflowFactory } from "../../lib/blockchain/release";
import {
  actionExecutorAbi, actionExecutorBytecode, workflowFactoryAbi,
} from "../../lib/blockchain/workflow-v1-artifacts";
import { encodeWorkflowForDeployment, policyHash, policyTuples } from "../../lib/workflow/codec";
import type { Workflow } from "../../lib/workflow/schema";

type Reader = Pick<PublicClient,
  "getChainId" | "getCode" | "getBalance" | "getGasPrice" | "readContract" |
  "estimateGas" | "estimateContractGas" | "simulateContract"
>;

export const deploymentQuoteLifetimeMs = 60_000;

export class InsufficientNativeBalanceError extends Error {
  constructor(
    readonly label: string,
    readonly asset: string,
    readonly balance: bigint,
    readonly funding: bigint,
    readonly estimatedGasFee: bigint | null,
    readonly requiredBalance: bigint,
    readonly shortfall: bigint | null,
  ) {
    super(`Insufficient ${label} balance for the native funding and estimated gas.`);
    this.name = "InsufficientNativeBalanceError";
  }
}

// Starting budgets used in the C1 testnet smoke. They are funding budgets, not fee guarantees.
const lasnaFunding = parseEther("0.06");
const executorFunding = parseEther("0.0001");

export function deploymentIntent(workflow: Workflow, owner: Address) {
  const config = encodeWorkflowForDeployment(workflow, owner);
  const destination = workflow.destinationChainId;
  if (destination !== null && destination !== 84532 && destination !== 1301) {
    throw new Error("The destination network is unavailable.");
  }
  const assets = new Map<Address, { decimals: number; allowance: bigint; prefund: bigint }>();
  for (const policy of workflow.policies) {
    const token = policy.token.toLowerCase() as Address;
    const asset = assets.get(token) ?? { decimals: policy.decimals, allowance: 0n, prefund: 0n };
    if (asset.decimals !== policy.decimals) throw new Error("A destination token has conflicting decimals.");
    asset[policy.funding === "allowance" ? "allowance" : "prefund"] += BigInt(policy.maxTotal);
    if (asset.allowance + asset.prefund > maxUint256) throw new Error("A token’s combined funding exceeds its supported range.");
    assets.set(token, asset);
  }
  return {
    config, configHash: keccak256(config), policyHash: policyHash(workflow), owner, destination,
    lasnaFunding, executorFunding: destination === null ? 0n : executorFunding,
    assets: Array.from(assets, ([token, asset]) => ({ token, ...asset })),
  };
}

async function requireCode(reader: Reader, address: Address, label: string) {
  const code = await reader.getCode({ address });
  if (!code || code === "0x") throw new Error(`${label} has no contract code on the selected network.`);
}

async function checkToken(reader: Reader, address: Address, decimals: number, label: string) {
  await requireCode(reader, address, label);
  const actual = await reader.readContract({ address, abi: erc20Abi, functionName: "decimals" });
  if (actual !== decimals) throw new Error(`${label} decimals on-chain are ${actual}. Update the draft before deployment.`);
}

async function nativeQuote(reader: Reader, owner: Address, value: bigint, estimate: () => Promise<bigint>, label: string, asset: string) {
  const balance = await reader.getBalance({ address: owner });
  if (balance <= value) {
    throw new InsufficientNativeBalanceError(label, asset, balance, value, null, value, null);
  }
  const [gasPrice, gas] = await Promise.all([reader.getGasPrice(), estimate()]);
  const estimatedGasFee = gasPrice * gas;
  const requiredBalance = value + estimatedGasFee;
  if (balance < requiredBalance) {
    throw new InsufficientNativeBalanceError(label, asset, balance, value, estimatedGasFee, requiredBalance, requiredBalance - balance);
  }
  return { estimatedGasFee, balance, gas };
}

export async function reviewDeployment(
  workflow: Workflow,
  owner: Address,
  client: (id: TestnetChainId) => Reader,
) {
  const intent = deploymentIntent(workflow, owner);
  const lasna = client(lasnaChainId);
  const factory = await verifyWorkflowFactory(lasna);
  const trigger = workflow.trigger;
  const origin = trigger.kind === "scheduled" ? lasnaChainId : trigger.chainId;
  if (!Object.hasOwn(testnets, origin)) throw new Error("The origin network is unavailable.");
  if (trigger.kind !== "scheduled") {
    const reader = client(origin as TestnetChainId);
    if (await reader.getChainId() !== origin) throw new Error("The origin RPC returned the wrong chain.");
    if (trigger.kind === "contractEvent") await requireCode(reader, trigger.emitter, "Event emitter");
    else await checkToken(reader, trigger.token, trigger.decimals, "Origin token");
  }

  const create = {
    address: factory, abi: workflowFactoryAbi, functionName: "create",
    args: [intent.config], account: owner, value: intent.lasnaFunding,
  } as const;
  const lasnaQuote = await nativeQuote(lasna, owner, intent.lasnaFunding,
    () => lasna.estimateContractGas(create), "Lasna lREACT", "lREACT");
  const common = { ...intent, factory, origin, lasnaQuote };
  if (intent.destination === null) return { ...common, destinationQuote: null, checkedAt: Date.now() };

  const destination: DestinationChainId = intent.destination;
  const reader = client(destination);
  if (await reader.getChainId() !== destination) throw new Error("The destination RPC returned the wrong chain.");
  await requireCode(reader, testnets[destination].service, "Official callback proxy");
  let vault: Address | undefined;
  for (const policy of workflow.policies) {
    if (policy.kind !== "deposit") continue;
    vault = await verifySavingsVault(reader, destination, policy.token);
    if (!isAddressEqual(policy.target, vault)) throw new Error("The draft vault does not match the verified release vault.");
  }
  for (const { token, decimals, allowance, prefund } of intent.assets) {
    await checkToken(reader, token, decimals, `Destination token ${token}`);
    const balance = await reader.readContract({ address: token, abi: erc20Abi, functionName: "balanceOf", args: [owner] });
    if (balance < allowance + prefund) throw new Error(`Insufficient destination token balance for ${token}.`);
  }

  // Estimate against a simulated child. I1.6 will use the child from the confirmed creation receipt.
  const { result: estimatedChild } = await lasna.simulateContract(create);
  const data = encodeDeployData({
    abi: actionExecutorAbi,
    bytecode: actionExecutorBytecode,
    args: [
      owner, estimatedChild, intent.configHash, workflow.steps.at(-1)?.kind === "pause",
      policyTuples(workflow.policies), vault ?? zeroAddress,
    ],
  });
  const destinationQuote = await nativeQuote(reader, owner, intent.executorFunding,
    () => reader.estimateGas({ account: owner, data, value: intent.executorFunding }), `${testnets[destination].name} ETH`, "ETH");
  return { ...common, vault, destinationQuote, checkedAt: Date.now() };
}
