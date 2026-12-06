import { useState } from "react";
import type { Hash } from "viem";

import { DeploymentJournalConflict } from "../../lib/storage/deployments";
import { walletRequestDeclined } from "../../lib/wallet/reviewed-transaction";

type WalletResult = { state: "submitted"; hash: Hash } | { state: "declined" };

export function useDeploymentWalletRequest() {
  const [request, setRequest] = useState<{ key: string; waiting: boolean; unsavedHash?: Hash }>();

  function send(key: string, response: Promise<Hash>, settle: (result: WalletResult) => Promise<void>) {
    setRequest({ key, waiting: true });
    // The journal remains locked while receipt recovery can run independently of the wallet.
    void track();

    async function track() {
      const result = await response.then<WalletResult, WalletResult | undefined>(
        (hash) => ({ state: "submitted", hash }),
        (error: unknown) => walletRequestDeclined(error) ? { state: "declined" } : undefined,
      );
      let unsavedHash: Hash | undefined;
      try {
        if (result) await settle(result);
      } catch (error) {
        // A verified receipt or a newer operation may have already advanced the journal.
        if (!(error instanceof DeploymentJournalConflict) && result?.state === "submitted") unsavedHash = result.hash;
      } finally {
        setRequest((current) => current?.key === key ? { key, waiting: false, unsavedHash } : current);
      }
    }
  }

  return { request, send };
}
