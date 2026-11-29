// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.29;

import {WorkflowV1} from "../src/workflow/WorkflowV1.sol";

// Pure config builder for unsigned C1 preflight. It never broadcasts or accepts a signer.
contract SmokeConfig {
    uint64 private constant BASE_SEPOLIA = 84_532;
    uint64 private constant UNICHAIN_SEPOLIA = 1_301;

    function schedule(uint64 start) external pure returns (bytes memory) {
        WorkflowV1.Instruction[] memory steps = new WorkflowV1.Instruction[](3);
        bytes32[] memory trigger = new bytes32[](3);
        trigger[0] = bytes32(uint256(start));
        trigger[1] = bytes32(uint256(60));
        trigger[2] = bytes32(uint256(10));
        steps[0] = WorkflowV1.Instruction(1, WorkflowV1.SCHEDULED, trigger);

        bytes32[] memory alert = new bytes32[](8);
        alert[0] = bytes32(uint256(7));
        alert[1] = "Scheduled smoke";
        alert[2] = bytes32(uint256(1)); // reference trigger id 1, timestamp port 0
        alert[3] = bytes32(uint256(1));
        steps[1] = WorkflowV1.Instruction(2, WorkflowV1.ALERT, alert);
        steps[2] = WorkflowV1.Instruction(3, WorkflowV1.PAUSE, new bytes32[](0));

        return abi.encode(WorkflowV1.Config(WorkflowV1.VERSION, BASE_SEPOLIA, steps, new WorkflowV1.Policy[](0)));
    }

    function transfer(address owner, address originToken, address destinationToken)
        external
        pure
        returns (bytes memory)
    {
        WorkflowV1.Instruction[] memory steps = new WorkflowV1.Instruction[](3);
        bytes32[] memory trigger = new bytes32[](4);
        trigger[0] = bytes32(uint256(BASE_SEPOLIA));
        trigger[1] = _word(originToken);
        trigger[2] = bytes32(uint256(6));
        trigger[3] = _word(owner);
        steps[0] = WorkflowV1.Instruction(1, WorkflowV1.TOKEN_RECEIVED, trigger);

        bytes32[] memory amount = new bytes32[](7);
        amount[2] = bytes32(uint256(7)); // literal token amount
        amount[3] = bytes32(uint256(1));
        amount[4] = bytes32(uint256(UNICHAIN_SEPOLIA));
        amount[5] = _word(destinationToken);
        amount[6] = bytes32(uint256(6));
        steps[1] = WorkflowV1.Instruction(2, WorkflowV1.TRANSFER, amount);
        steps[2] = WorkflowV1.Instruction(3, WorkflowV1.PAUSE, new bytes32[](0));

        WorkflowV1.Policy[] memory policies = new WorkflowV1.Policy[](1);
        policies[0] = WorkflowV1.Policy(1, 2, destinationToken, 6, owner, 1, 1);
        return abi.encode(WorkflowV1.Config(WorkflowV1.VERSION, UNICHAIN_SEPOLIA, steps, policies));
    }

    function _word(address account) private pure returns (bytes32) {
        return bytes32(uint256(uint160(account)));
    }
}
