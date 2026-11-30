import {
  BaseError, UserRejectedRequestError, isAddressEqual, numberToHex,
  type Address, type Hash, type Hex,
} from "viem";
import type { Config } from "wagmi";
import { getConnection, getWalletClient } from "wagmi/actions";

import { testnets } from "../../config/chains";
import type { TestnetChainId } from "../blockchain/client";

export function walletRequestDeclined(error: unknown) {
  return error instanceof UserRejectedRequestError ||
    (error instanceof BaseError && error.walk((cause) => cause instanceof UserRejectedRequestError) instanceof UserRejectedRequestError);
}

export async function reviewedWallet(config: Config, owner: Address, chainId: TestnetChainId) {
  const connection = getConnection(config);
  if (!connection.address || !isAddressEqual(connection.address, owner) || connection.chainId !== chainId) {
    throw new Error(`Connect the owner wallet and select ${testnets[chainId].name}.`);
  }
  const wallet = await getWalletClient(config, { chainId, connector: connection.connector });
  return {
    async matches() {
      const walletChain = await wallet.getChainId();
      const current = getConnection(config);
      return current.address !== undefined && isAddressEqual(current.address, owner) &&
        isAddressEqual(wallet.account.address, owner) && current.connector?.uid === connection.connector?.uid &&
        current.chainId === chainId && walletChain === chainId;
    },
    async send({ to, data, value, nonce }: { to?: Address; data: Hex; value: string; nonce: number }): Promise<Hash> {
      const hash = await wallet.request({
        method: "eth_sendTransaction",
        params: [{ from: owner, to, data, value: numberToHex(BigInt(value)), nonce: numberToHex(nonce) }],
      });
      if (!/^0x[\da-f]{64}$/i.test(hash)) throw new Error("The wallet did not return a valid transaction hash.");
      return hash;
    },
  };
}

export async function checkBeforeWalletSend(
  matches: () => Promise<boolean>,
  quoteIsCurrent: () => boolean,
  releaseClaim: () => Promise<void>,
  message: string,
) {
  try {
    if (await matches() && quoteIsCurrent()) return;
  } catch {
    // The provider failed during a read. Submission has not started.
  }
  await releaseClaim();
  throw new Error(message);
}
