// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.29;

import {IOmniSystem} from "../src/omni/IOmniSystem.sol";
import {Workflow} from "../src/workflow/Workflow.sol";
import {WorkflowConfig} from "../src/workflow/WorkflowConfig.sol";
import {WorkflowFactory} from "../src/workflow/WorkflowFactory.sol";
import {IActionExecutorV1, WorkflowV1} from "../src/workflow/WorkflowV1.sol";
import {LocalSystem} from "./OmniSpike.t.sol";
import {WorkflowRuntimeTestBase} from "./WorkflowRuntime.t.sol";

contract WorkflowEventTest is WorkflowRuntimeTestBase {
    uint256 private constant APPROVAL = uint256(keccak256("Approval(address,address,uint256)"));
    uint256 private constant CUSTOM =
        uint256(keccak256("Custom(uint256,address,bool,bool,bytes32,address,bytes32,uint256)"));
    address private constant EMITTER = address(0x1234);
    uint256 private constant ACCOUNT = uint256(uint160(RECIPIENT));
    uint256 private constant SPENDER = 0x3456;

    LocalSystem private system;
    WorkflowFactory private factory;

    function setUp() external {
        VM.chainId(LASNA);
        VM.etch(SYSTEM, address(new LocalSystem()).code);
        system = LocalSystem(SYSTEM);
        factory = new WorkflowFactory();
    }

    function testTokenSentFiltersSenderAndResolvesAllPorts() external {
        WorkflowV1.Config memory config = _tokenConfig(WorkflowV1.TOKEN_SENT, 0);
        Workflow child = _activate(config);
        _expectFilter(child, TRANSFER, ACCOUNT, IGNORE, IGNORE);

        IOmniSystem.LogRecord memory log = _log(TRANSFER, 3, SPENDER, ACCOUNT, 0, abi.encode(uint256(42)));
        _ignore(child, log);
        log.topic1 = ACCOUNT;
        log.topic2 = 0;
        _checkRequest(child, config, log, [uint256(2), 2, 7], [ACCOUNT, 0, 42]);
    }

    function testTokenApprovalFiltersOwnerAndOptionalSpenderAndResolvesAllPorts() external {
        WorkflowV1.Config memory config = _tokenConfig(WorkflowV1.TOKEN_APPROVAL, SPENDER);
        Workflow child = _activate(config);
        _expectFilter(child, APPROVAL, ACCOUNT, SPENDER, IGNORE);
        IOmniSystem.LogRecord memory log = _log(TRANSFER, 3, ACCOUNT, SPENDER, 0, abi.encode(uint256(99)));
        _ignore(child, log);
        log.topic0 = APPROVAL;
        log.topic1 = SPENDER;
        _ignore(child, log);
        log.topic1 = ACCOUNT;
        log.topic2 = 0;
        _ignore(child, log);
        log.topic2 = SPENDER;
        _checkRequest(child, config, log, [uint256(2), 2, 7], [ACCOUNT, SPENDER, 99]);

        config = _tokenConfig(WorkflowV1.TOKEN_APPROVAL, 0);
        child = _activate(config);
        _expectFilter(child, APPROVAL, ACCOUNT, IGNORE, IGNORE);
        log.topic2 = uint256(1) << 160;
        _ignore(child, log);
        log.topic2 = 0;
        log.data = abi.encode(uint256(0));
        _checkRequest(child, config, log, [uint256(2), 2, 7], [ACCOUNT, 0, 0]);
    }

    function testContractEventResolvesEightPortsInDeclarationOrder() external {
        WorkflowV1.Config memory config = _customConfig();
        IOmniSystem.LogRecord memory log = _customLog();
        config.instructions = _alerts(config.instructions[0], 0, 4);
        _checkCustomPorts(config, log, [uint256(1), 2, 3, 3], [uint256(7), ACCOUNT, 0, 1]);
        config.instructions = _alerts(config.instructions[0], 4, 4);
        _checkCustomPorts(config, log, [uint256(4), 2, 4, 1], [IGNORE, SPENDER, uint256(bytes32("text")), 9]);
    }

    function testContractEventRejectsWrongSourceTopicsAndMalformedWords() external {
        Workflow child = _activate(_customConfig());
        IOmniSystem.LogRecord memory log = _customLog();
        log.chainId = 1_301;
        _ignore(child, log);
        log.chainId = BASE;
        log.contractAddress = address(1);
        _ignore(child, log);
        log.contractAddress = EMITTER;
        log.topic0 = 1;
        _ignore(child, log);
        log.topic0 = CUSTOM;
        log.topic3 = 12; // The native filter treats IGNORE as a wildcard. The exact local filter must still match.
        _ignore(child, log);
        log.topic3 = IGNORE;
        log.topic2 = 1;
        _ignore(child, log);
        log.topic2 = 0;
        log.topic1 = uint256(1) << 160;
        _ignore(child, log);
        log.topic1 = ACCOUNT;
        log.opCode = 3; // The zero is a real indexed topic, not an omitted position.
        _ignore(child, log);
        log.opCode = 4;
        log.data = hex"01";
        _ignore(child, log);
        log.data = abi.encode(uint256(7), uint256(2), SPENDER, bytes32("text"), uint256(9));
        _ignore(child, log);
        log.data = abi.encode(uint256(7), uint256(1), uint256(1) << 160, bytes32("text"), uint256(9));
        _ignore(child, log);
        log.data = abi.encode(uint256(7), uint256(1), SPENDER, bytes32("text"), uint256(9), uint256(0));
        _ignore(child, log);
    }

    function testContractEventWithoutFieldsStillChecksSignatureAndUnusedTopics() external {
        WorkflowV1.Config memory config = _customConfig();
        bytes32[] memory args = new bytes32[](7);
        args[0] = bytes32(BASE);
        args[1] = bytes32(uint256(uint160(EMITTER)));
        args[2] = bytes32(IGNORE);
        config.instructions[0].args = args;
        _rejectConfig(config); // The original alert references a port that no longer exists.
        config.instructions[1].args = new bytes32[](2);
        Workflow child = _activate(config);
        _expectFilter(child, IGNORE, IGNORE, IGNORE, IGNORE);

        IOmniSystem.LogRecord memory log = _log(CUSTOM, 1, 0, 0, 0, "");
        _ignore(child, log);
        log.topic0 = IGNORE;
        log.topic1 = 1;
        _ignore(child, log);
        log.topic1 = 0;
        VM.prank(SYSTEM);
        child.react(log);
        require(child.requestedCount() == 1);
    }

    function testContractEventRejectsInvalidDescriptorsMasksAndPorts() external {
        WorkflowV1.Config memory config = _customConfig();
        bytes32[] memory args = config.instructions[0].args;
        args[7] = bytes32(uint256(33));
        _rejectConfig(config);
        args[7] = bytes32(uint256(17)); // A fourth indexed field.
        _rejectConfig(config);
        args[7] = bytes32(uint256(1));
        args[3] = bytes32(uint256(8));
        _rejectConfig(config);
        args[3] = bytes32(uint256(2)); // Topic 3 is absent but its filter word is nonzero.
        _rejectConfig(config);
        args[3] = bytes32(uint256(6));
        config.instructions[1].args[4] = bytes32(uint256(8));
        _rejectConfig(config);
        config.instructions[1].args[4] = 0;
        args[0] = bytes32(uint256(1_301));
        _rejectConfig(config);
    }

    function _tokenConfig(uint8 opcode, uint256 spender) private view returns (WorkflowV1.Config memory config) {
        config = abi.decode(_config(EMITTER), (WorkflowV1.Config));
        WorkflowV1.Instruction memory trigger = config.instructions[0];
        trigger.opcode = opcode;
        trigger.args[3] = bytes32(ACCOUNT);
        if (opcode == WorkflowV1.TOKEN_APPROVAL) {
            bytes32[] memory args = new bytes32[](5);
            for (uint256 i = 0; i < 4; ++i) {
                args[i] = trigger.args[i];
            }
            args[4] = bytes32(spender);
            trigger.args = args;
        }
        config.instructions = _alerts(trigger, 0, 3);
    }

    function _customConfig() private view returns (WorkflowV1.Config memory config) {
        config = abi.decode(_config(EMITTER), (WorkflowV1.Config));
        bytes32[] memory args = new bytes32[](15);
        args[0] = bytes32(BASE);
        args[1] = bytes32(uint256(uint160(EMITTER)));
        args[2] = bytes32(CUSTOM);
        args[3] = bytes32(uint256(6)); // Topic 1 absent, topic 2 equal to zero, topic 3 equal to IGNORE.
        args[6] = bytes32(IGNORE);
        uint256[8] memory descriptors = [uint256(1), 18, 19, 3, 20, 2, 4, 1];
        for (uint256 i = 0; i < descriptors.length; ++i) {
            args[i + 7] = bytes32(descriptors[i]);
        }
        config.instructions = _alerts(WorkflowV1.Instruction(1, WorkflowV1.CONTRACT_EVENT, args), 0, 1);
    }

    function _alerts(WorkflowV1.Instruction memory trigger, uint256 firstPort, uint256 count)
        private
        pure
        returns (WorkflowV1.Instruction[] memory instructions)
    {
        instructions = new WorkflowV1.Instruction[](count + 1);
        instructions[0] = trigger;
        for (uint16 i = 0; i < count; ++i) {
            bytes32[] memory args = new bytes32[](8);
            args[0] = bytes32(uint256(i));
            args[2] = bytes32(uint256(1));
            args[3] = bytes32(uint256(trigger.id));
            args[4] = bytes32(firstPort + i);
            instructions[i + 1] = WorkflowV1.Instruction(i + 2, WorkflowV1.ALERT, args);
        }
    }

    function _customLog() private pure returns (IOmniSystem.LogRecord memory) {
        return _log(CUSTOM, 4, ACCOUNT, 0, IGNORE, abi.encode(uint256(7), true, SPENDER, bytes32("text"), uint256(9)));
    }

    function _log(
        uint256 signature,
        uint256 topicCount,
        uint256 first,
        uint256 second,
        uint256 third,
        bytes memory data
    ) private pure returns (IOmniSystem.LogRecord memory log) {
        log.chainId = BASE;
        log.contractAddress = EMITTER;
        log.topic0 = signature;
        log.topic1 = first;
        log.topic2 = second;
        log.topic3 = third;
        log.opCode = topicCount;
        log.txHash = uint256(keccak256("event trigger test"));
        log.data = data;
    }

    function _activate(WorkflowV1.Config memory config) private returns (Workflow child) {
        child = Workflow(payable(factory.create(abi.encode(config))));
        child.activate(address(0xCAFE));
    }

    function _ignore(Workflow child, IOmniSystem.LogRecord memory log) private {
        VM.prank(SYSTEM);
        child.react(log);
        require(child.requestedCount() == 0);
    }

    function _rejectConfig(WorkflowV1.Config memory config) private {
        VM.expectRevert(WorkflowConfig.InvalidConfig.selector);
        factory.create(abi.encode(config));
    }

    function _expectFilter(Workflow child, uint256 signature, uint256 first, uint256 second, uint256 third)
        private
        view
    {
        require(
            system.subscription(address(child)) == keccak256(abi.encode(BASE, EMITTER, signature, first, second, third))
        );
    }

    function _checkCustomPorts(
        WorkflowV1.Config memory config,
        IOmniSystem.LogRecord memory log,
        uint256[4] memory kinds,
        uint256[4] memory words
    ) private {
        Workflow child = _activate(config);
        _expectFilter(child, CUSTOM, IGNORE, 0, IGNORE);
        child.pause();
        require(system.subscription(address(child)) == 0);
        child.resume();
        _expectFilter(child, CUSTOM, IGNORE, 0, IGNORE);
        WorkflowV1.Action[] memory expected = new WorkflowV1.Action[](4);
        for (uint256 i = 0; i < expected.length; ++i) {
            expected[i] = _action(i, kinds[i], words[i]);
        }
        _checkPayload(child, log, expected);
    }

    function _checkRequest(
        Workflow child,
        WorkflowV1.Config memory config,
        IOmniSystem.LogRecord memory log,
        uint256[3] memory kinds,
        uint256[3] memory words
    ) private {
        WorkflowV1.Action[] memory expected = new WorkflowV1.Action[](config.instructions.length - 1);
        for (uint256 i = 0; i < expected.length; ++i) {
            expected[i] = _action(i, kinds[i], words[i]);
        }
        _checkPayload(child, log, expected);
    }

    function _action(uint256 index, uint256 kind, uint256 word) private pure returns (WorkflowV1.Action memory) {
        return WorkflowV1.Action(WorkflowV1.ALERT, 0, 0, uint32(index), 0, uint8(kind), bytes32(word));
    }

    function _checkPayload(Workflow child, IOmniSystem.LogRecord memory log, WorkflowV1.Action[] memory expected)
        private
    {
        VM.prank(SYSTEM);
        child.react(log);
        require(child.requestedCount() == 1 && system.requester() == address(child));
        require(
            keccak256(system.lastRequest().payload)
                == keccak256(
                    abi.encodeCall(
                        IActionExecutorV1.execute,
                        (address(0), _executionId(child, log), child.configHash(), false, expected)
                    )
                )
        );
    }
}
