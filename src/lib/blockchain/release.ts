import { isAddress, isAddressEqual, keccak256, zeroAddress, type Address, type Hash, type PublicClient } from "viem";

import { lasnaChainId, workflowRelease, type DestinationChainId } from "../../config/workflow-release";
import { savingsVaultRuntimeHash, workflowFactoryRuntimeHash } from "./workflow-v1-artifacts";

type ReleaseReader = Pick<PublicClient, "getChainId" | "getCode">;

async function verifyReleaseContract(
  client: ReleaseReader,
  chainId: number,
  address: Address | undefined,
  runtimeHash: Hash,
  name: string,
  blockNumber?: bigint,
) {
  if (!address || !isAddress(address) || isAddressEqual(address, zeroAddress)) {
    throw new Error(`No valid ${name} release is configured for chain ${chainId}.`);
  }
  if (await client.getChainId() !== chainId) {
    throw new Error(`The RPC returned the wrong chain for the ${name} release.`);
  }
  const code = await client.getCode({ address, blockNumber });
  if (!code || code === "0x" || keccak256(code) !== runtimeHash) {
    throw new Error(`The ${name} bytecode does not match the pinned release.`);
  }
  return address;
}

export function verifyWorkflowFactory(client: ReleaseReader, release = workflowRelease) {
  return verifyReleaseContract(client, lasnaChainId, release.factory, workflowFactoryRuntimeHash, "Workflow Factory");
}

export async function verifySavingsVault(
  client: ReleaseReader,
  chainId: DestinationChainId,
  token: Address,
  release = workflowRelease,
  blockNumber?: bigint,
) {
  const vault = release.vaults[chainId];
  const address = await verifyReleaseContract(client, chainId, vault?.address, savingsVaultRuntimeHash, "Savings Vault", blockNumber);
  if (!vault?.eligibleTokens.some((eligibleToken) => isAddressEqual(eligibleToken, token))) {
    throw new Error("This token is ineligible for the Savings Vault on the selected chain.");
  }
  return address;
}
