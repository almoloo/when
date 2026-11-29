// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.29;

import {WorkflowV1} from "./WorkflowV1.sol";

library WorkflowPolicy {
    uint8 internal constant TRANSFER = 1;
    uint8 internal constant DEPOSIT = 2;
    uint8 internal constant ALLOWANCE = 1;
    uint8 internal constant PREFUNDED = 2;
    uint8 internal constant MAX_TOKEN_DECIMALS = 36;

    function kindForAction(uint8 opcode) internal pure returns (uint8) {
        return opcode == WorkflowV1.TRANSFER ? TRANSFER : DEPOSIT;
    }

    function isSelfTransfer(WorkflowV1.Policy memory policy, address sender) internal pure returns (bool) {
        return policy.kind == TRANSFER && policy.target == sender;
    }

    function validLimits(WorkflowV1.Policy memory policy) internal pure returns (bool) {
        return (policy.kind == TRANSFER || policy.kind == DEPOSIT)
            && (policy.funding == ALLOWANCE || policy.funding == PREFUNDED) && policy.token != address(0)
            && policy.target != address(0) && policy.decimals <= MAX_TOKEN_DECIMALS && policy.maxPerRun != 0
            && policy.maxPerRun <= policy.maxTotal;
    }
}
