// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.29;

import {IActionExecutorV1, WorkflowV1} from "../src/workflow/WorkflowV1.sol";

interface IFixtureVm {
    function readFile(string calldata path) external view returns (string memory);
    function parseJsonBytes(string calldata json, string calldata key) external pure returns (bytes memory);
    function parseJsonBytes32(string calldata json, string calldata key) external pure returns (bytes32);
}

contract WorkflowV1Test {
    IFixtureVm private constant VM = IFixtureVm(address(uint160(uint256(keccak256("hevm cheat code")))));
    address private constant TOKEN = 0x1111111111111111111111111111111111111111;
    address private constant WORKFLOW = 0x2222222222222222222222222222222222222222;
    address private constant VAULT = 0x3333333333333333333333333333333333333333;

    function testCanonicalConfigAndCallback() external view {
        string memory fixture = VM.readFile("test/fixtures/workflow-v1.json");
        bytes memory configBytes = VM.parseJsonBytes(fixture, ".config");
        bytes32 configHash = VM.parseJsonBytes32(fixture, ".configHash");
        WorkflowV1.Config memory config = abi.decode(configBytes, (WorkflowV1.Config));
        require(config.version == 1 && config.destinationChainId == 84532);
        require(config.instructions.length == 7 && config.policies.length == 1);
        require(config.instructions[0].id == 9 && config.instructions[0].opcode == WorkflowV1.TOKEN_RECEIVED);
        require(config.instructions[0].args[1] == bytes32(uint256(uint160(TOKEN))));
        require(config.instructions[2].opcode == WorkflowV1.IF && uint256(config.instructions[2].args[6]) == 2);
        require(config.instructions[4].opcode == WorkflowV1.DEPOSIT && uint256(config.instructions[4].args[2]) == 24);
        require(config.instructions[6].opcode == WorkflowV1.PAUSE && config.instructions[6].args.length == 0);
        require(config.policies[0].target == VAULT && config.policies[0].maxTotal == 20_000);
        require(keccak256(configBytes) == configHash && keccak256(abi.encode(config)) == configHash);

        bytes32 id =
            keccak256(abi.encode(uint256(5_318_007), WORKFLOW, uint256(84_532), bytes32(uint256(99)), uint256(4)));
        require(id == VM.parseJsonBytes32(fixture, ".executionId"));
        WorkflowV1.Action[] memory actions = new WorkflowV1.Action[](1);
        actions[0] = WorkflowV1.Action(WorkflowV1.DEPOSIT, 0, 5, 0, bytes32(0), 0, bytes32(0));
        bytes memory payload = abi.encodeCall(IActionExecutorV1.execute, (address(0), id, configHash, true, actions));
        require(keccak256(payload) == keccak256(VM.parseJsonBytes(fixture, ".callback")));
    }
}
