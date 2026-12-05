import type { Hash } from "viem";

export class ReceiptVerificationError extends Error {
  constructor(readonly kind: "mismatch" | "evidence", message: string) {
    super(message);
  }
}

export function recoveryHash(input: string): Hash | undefined {
  const hash = input.trim().toLowerCase();
  return /^0x[\da-f]{64}$/.test(hash) ? hash as Hash : undefined;
}
