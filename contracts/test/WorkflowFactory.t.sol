// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.29;

import {Workflow} from "../src/workflow/Workflow.sol";
import {WorkflowConfig} from "../src/workflow/WorkflowConfig.sol";
import {WorkflowFactory} from "../src/workflow/WorkflowFactory.sol";
import {IWorkflowV1, WorkflowV1} from "../src/workflow/WorkflowV1.sol";
import {IFixtureVm} from "./WorkflowV1.t.sol";

interface IFactoryVm is IFixtureVm {
    struct Log {
        bytes32[] topics;
        bytes data;
        address emitter;
    }

    function chainId(uint256) external;
    function deal(address, uint256) external;
    function prank(address) external;
    function recordLogs() external;
    function getRecordedLogs() external returns (Log[] memory);
    function expectRevert() external;
    function expectRevert(bytes4) external;
    function expectRevert(bytes calldata) external;
}

contract WorkflowFactoryTest {
    IFactoryVm private constant VM = IFactoryVm(address(uint160(uint256(keccak256("hevm cheat code")))));
    address private constant ALICE = address(0xa11ce);
    address private constant BOB = address(0xb0b);
    WorkflowFactory private factory;
    bytes private configBytes;
    bytes32 private configHash;
    bytes32 private policyHash;

    function setUp() external {
        VM.chainId(5_318_007);
        factory = new WorkflowFactory();
        string memory fixture = VM.readFile("test/fixtures/pending-workflow-v1.json");
        configBytes = VM.parseJsonBytes(fixture, ".config");
        configHash = VM.parseJsonBytes32(fixture, ".configHash");
        policyHash = VM.parseJsonBytes32(fixture, ".policyHash");
    }

    function testRegistersFundedPendingWorkflowWithExactConfigAndNoSubscription() external {
        VM.deal(ALICE, 1 ether);
        VM.recordLogs();
        VM.prank(ALICE);
        address childAddress = factory.create{value: 0.1 ether}(configBytes);
        IFactoryVm.Log[] memory logs = VM.getRecordedLogs();
        require(logs.length == 1 && logs[0].emitter == address(factory));
        require(logs[0].topics.length == 4 && logs[0].data.length == 0);
        require(logs[0].topics[0] == keccak256("WorkflowCreated(address,address,bytes32)"));
        require(logs[0].topics[1] == bytes32(uint256(uint160(ALICE))));
        require(logs[0].topics[2] == bytes32(uint256(uint160(childAddress))) && logs[0].topics[3] == configHash);

        IWorkflowV1 child = IWorkflowV1(childAddress);
        require(child.owner() == ALICE && child.destinationChainId() == 84_532);
        require(keccak256(child.config()) == keccak256(configBytes));
        require(child.configHash() == configHash && child.policyHash() == policyHash);
        require(child.status() == WorkflowV1.Status.Pending && child.executor() == address(0));
        require(child.requestedCount() == 0 && child.lastRequestedAt() == 0);
        require(childAddress.balance == 0.1 ether && address(factory).balance == 0);
        require(factory.workflowCount(ALICE) == 1 && factory.workflowAt(ALICE, 0) == childAddress);
        require(factory.workflowCount(BOB) == 0);

        VM.expectRevert(Workflow.InvalidExecutor.selector);
        VM.prank(ALICE);
        child.activate(address(0));
        VM.expectRevert(Workflow.InvalidStatus.selector);
        VM.prank(ALICE);
        child.pause();
        VM.expectRevert(Workflow.InvalidStatus.selector);
        VM.prank(ALICE);
        child.resume();
    }

    function testRegistersEachOwnersWorkflowsSeparately() external {
        WorkflowV1.Config memory config = _config();
        config.destinationChainId = 1_301;
        VM.prank(BOB);
        address bobChild = factory.create(abi.encode(config));
        VM.prank(ALICE);
        address first = factory.create(configBytes);
        VM.prank(ALICE);
        address second = factory.create(configBytes);
        require(first != second && IWorkflowV1(bobChild).owner() == BOB);
        require(IWorkflowV1(bobChild).destinationChainId() == 1_301);
        require(factory.workflowCount(BOB) == 1 && factory.workflowAt(BOB, 0) == bobChild);
        require(factory.workflowCount(ALICE) == 2 && factory.workflowAt(ALICE, 0) == first);
        require(factory.workflowAt(ALICE, 1) == second);
    }

    function testRejectsMalformedNoncanonicalAndOversizedConfig() external {
        VM.expectRevert();
        factory.create(hex"1234");
        VM.expectRevert(WorkflowConfig.InvalidConfig.selector);
        factory.create(bytes.concat(configBytes, hex"00"));
        VM.expectRevert(WorkflowConfig.InvalidConfig.selector);
        factory.create(new bytes(WorkflowV1.MAX_CONFIG_BYTES + 1));
        require(factory.workflowCount(address(this)) == 0);
    }

    function testRejectsUnsupportedOpsBeforeRegistration() external {
        WorkflowV1.Config memory config = _config();
        config.instructions[0].opcode = WorkflowV1.COOLDOWN;
        VM.expectRevert(abi.encodeWithSelector(WorkflowConfig.UnsupportedOpcode.selector, WorkflowV1.COOLDOWN));
        factory.create(abi.encode(config));

        config = _config();
        config.instructions[1].opcode = 255;
        VM.expectRevert(abi.encodeWithSelector(WorkflowConfig.UnsupportedOpcode.selector, uint8(255)));
        factory.create(abi.encode(config));
        require(factory.workflowCount(address(this)) == 0);
    }

    function testRejectsInvalidVersionRouteIdsAndPolicies() external {
        WorkflowV1.Config memory config = _config();
        config.version = 2;
        _expectInvalid(config);
        config = _config();
        config.instructions[0].args[0] = bytes32(uint256(1_301));
        _expectInvalid(config);
        config = _config();
        config.destinationChainId = 1;
        _expectInvalid(config);
        config = _config();
        config.instructions[1].id = config.instructions[0].id;
        _expectInvalid(config);
        config = _config();
        config.policies = new WorkflowV1.Policy[](1);
        _expectInvalid(config);
    }

    function testRejectsInvalidTriggerAndAlertArguments() external {
        WorkflowV1.Config memory config = _config();
        config.instructions[0].args[1] = bytes32(uint256(1) << 160);
        _expectInvalid(config);
        config = _config();
        config.instructions[1].args[4] = bytes32(uint256(3));
        _expectInvalid(config);
        config = _config();
        config.instructions[1].args[5] = bytes32(uint256(84_532));
        _expectInvalid(config);
        config = _config();
        config.instructions[1].args[2] = 0;
        config.instructions[1].args[3] = bytes32(uint256(3));
        _expectInvalid(config);
    }

    function testRejectsMoreThanFourAlerts() external {
        WorkflowV1.Config memory config = _config();
        WorkflowV1.Instruction[] memory instructions = new WorkflowV1.Instruction[](6);
        instructions[0] = config.instructions[0];
        for (uint16 i = 1; i < instructions.length; ++i) {
            instructions[i] = WorkflowV1.Instruction(i, WorkflowV1.ALERT, config.instructions[1].args);
        }
        config.instructions = instructions;
        _expectInvalid(config);
    }

    function testFuzz_RejectsOutOfRangeAlertCode(uint32 lowBits) external {
        WorkflowV1.Config memory config = _config();
        config.instructions[1].args[0] = bytes32(uint256(1 << 32) | lowBits);
        _expectInvalid(config);
    }

    function testRejectsFactoryDeploymentOutsideLasna() external {
        VM.chainId(1);
        VM.expectRevert(WorkflowFactory.WrongChain.selector);
        new WorkflowFactory();
    }

    function _config() private view returns (WorkflowV1.Config memory) {
        return abi.decode(configBytes, (WorkflowV1.Config));
    }

    function _expectInvalid(WorkflowV1.Config memory config) private {
        VM.expectRevert(WorkflowConfig.InvalidConfig.selector);
        factory.create(abi.encode(config));
        require(factory.workflowCount(address(this)) == 0);
    }
}
