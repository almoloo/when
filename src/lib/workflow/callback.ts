import { encodeAbiParameters, encodeFunctionData, keccak256, parseAbi, parseAbiParameters, zeroAddress, type Address, type Hex } from "viem";
import { LASNA_CHAIN_ID, MAX_ACTIONS, Opcode } from "./schema";

export const executorAbi = parseAbi([
  "function execute(address authenticatedWorkflow, bytes32 executionId, bytes32 workflowConfigHash, bool oneShot, (uint8 opcode,uint8 policy,uint256 amount,uint32 alertCode,bytes32 message,uint8 detailKind,bytes32 detail)[] actions)",
]);

export type ResolvedAction = {
  opcode: typeof Opcode.transfer | typeof Opcode.deposit | typeof Opcode.alert;
  policy: number;
  amount: bigint;
  alertCode: number;
  message: Hex;
  detailKind: number;
  detail: Hex;
};

const executionIdAbi = parseAbiParameters("uint256 reactiveChainId, address workflow, uint256 originChainId, bytes32 originTxHash, uint256 originLogIndex");

export function executionId(workflow: Address, originChainId: bigint, originTxHash: Hex, originLogIndex: bigint) {
  return keccak256(encodeAbiParameters(executionIdAbi, [
    BigInt(LASNA_CHAIN_ID), workflow, originChainId, originTxHash, originLogIndex,
  ]));
}

export function encodeCallback(id: Hex, configHash: Hex, oneShot: boolean, actions: readonly ResolvedAction[]) {
  if (actions.length === 0 || actions.length > MAX_ACTIONS) throw new RangeError("Invalid callback action count");
  // Omni fills the authenticated workflow address after the request is emitted.
  return encodeFunctionData({ abi: executorAbi, functionName: "execute", args: [zeroAddress, id, configHash, oneShot, actions] });
}
