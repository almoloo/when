import { QueryClient } from "@tanstack/react-query";
import { expect, it } from "vitest";

import { clearOtherOwnerQueries, ownerQueryKey } from "./owner-queries";

it("clears other wallets' queries on account change and resets owner queries on disconnect", () => {
  const client = new QueryClient();
  const first = "0x000000000000000000000000000000000000000a";
  const second = "0x000000000000000000000000000000000000000B";

  client.setQueryData([...ownerQueryKey(first), "flows"], "first");
  client.setQueryData([...ownerQueryKey(second), "flows"], "second");
  client.setQueryData(["public-chain"], "public");
  clearOtherOwnerQueries(client, second);
  expect(client.getQueryData([...ownerQueryKey(first), "flows"])).toBeUndefined();
  expect(client.getQueryData([...ownerQueryKey(second), "flows"])).toBe("second");
  clearOtherOwnerQueries(client);
  expect(client.getQueryData([...ownerQueryKey(second), "flows"])).toBeUndefined();
  expect(client.getQueryData(["public-chain"])).toBe("public");
});
