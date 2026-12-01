// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.29;

import {ActionExecutor} from "../src/workflow/ActionExecutor.sol";
import {IOmniSystem} from "../src/omni/IOmniSystem.sol";
import {Workflow} from "../src/workflow/Workflow.sol";
import {WorkflowConfig} from "../src/workflow/WorkflowConfig.sol";
import {WorkflowFactory} from "../src/workflow/WorkflowFactory.sol";
import {IActionExecutorV1, WorkflowV1} from "../src/workflow/WorkflowV1.sol";
import {LocalCallbackProxy} from "./ActionExecutor.t.sol";
import {IOmniForkSystem, LocalSystem, Vm} from "./OmniSpike.t.sol";
import {WorkflowRuntimeTestBase} from "./WorkflowRuntime.t.sol";

contract WorkflowDataTest is WorkflowRuntimeTestBase {
    address private constant TOKEN = address(0x1111);
    uint16 private constant TRIGGER_ID = 9;
    uint256 private constant UINT = 1;
    uint256 private constant ADDRESS = 2;
    uint256 private constant BOOL = 3;
    uint256 private constant BASIS_POINTS = 6;
    uint256 private constant AMOUNT = 7;
    uint256 private constant MAX = type(uint256).max;

    WorkflowFactory private factory;
    LocalSystem private system;

    function setUp() external {
        VM.chainId(LASNA);
        VM.etch(SYSTEM, address(new LocalSystem()).code);
        system = LocalSystem(SYSTEM);
        factory = new WorkflowFactory();
    }

    function testApprovalWatchdogAlertsOnlyAboveThreshold() external {
        uint256 threshold = 500_000_001;
        WorkflowV1.Config memory config = _program(5);
        config.instructions[0] =
            _step(1, WorkflowV1.TOKEN_APPROVAL, abi.encode(BASE, TOKEN, uint256(6), RECIPIENT, address(0)));
        config.instructions[1] = _step(2, WorkflowV1.GET_EVENT_DATA, abi.encode(uint256(2)));
        config.instructions[2] = _operator(3, WorkflowV1.COMPARE, 2, _ref(2, 0), _amount(BASE, TOKEN, 6, threshold));
        config.instructions[3] = _branch(4, _ref(3, 0), 1, 0);
        config.instructions[4] =
            _step(5, WorkflowV1.ALERT, abi.encode(uint256(1), bytes32("Large token approval"), _ref(2, 0)));
        Workflow child = Workflow(payable(factory.create(abi.encode(config))));
        VM.chainId(BASE);
        VM.etch(PROXY, address(new LocalCallbackProxy()).code);
        ActionExecutor executor =
            new ActionExecutor(address(this), address(child), child.configHash(), false, config.policies, address(0));
        VM.chainId(LASNA);
        child.activate(address(executor));

        IOmniSystem.LogRecord memory log = _log(threshold - 1);
        log.topic0 = uint256(keccak256("Approval(address,address,uint256)"));
        log.topic1 = uint256(uint160(RECIPIENT));
        log.topic2 = 0x3456;
        _react(child, log);
        log.logIndex++;
        log.data = abi.encode(threshold);
        _react(child, log);
        require(child.requestedCount() == 0);

        log.logIndex++;
        log.data = abi.encode(threshold + 1);
        _react(child, log);
        require(child.requestedCount() == 1);
        IOmniSystem.CallbackConfig memory request = system.lastRequest();
        require(request.chainId == BASE && request.recipient == address(executor));
        VM.chainId(BASE);
        VM.recordLogs();
        LocalCallbackProxy(payable(PROXY)).deliver(executor, request.payload, address(child));
        Vm.Log[] memory logs = VM.getRecordedLogs();
        bytes32 id = _executionId(child, log);
        require(logs.length == 2 && logs[0].emitter == address(executor));
        require(logs[0].topics[0] == keccak256("Alert(bytes32,uint32,bytes32,uint8,bytes32)"));
        require(logs[0].topics[1] == id && logs[0].topics[2] == bytes32(uint256(1)));
        (bytes32 message, uint8 kind, bytes32 amount) = abi.decode(logs[0].data, (bytes32, uint8, bytes32));
        require(message == bytes32("Large token approval") && kind == AMOUNT && uint256(amount) == threshold + 1);
        require(executor.processed(id));
    }

    function testEventDataVariableAndArithmeticPreserveTokenUnitsAndPorts() external {
        WorkflowV1.Config memory config = _program(9);
        config.instructions[1] = _step(83, WorkflowV1.GET_EVENT_DATA, abi.encode(uint256(2)));
        config.instructions[2] = _step(7, WorkflowV1.SET_VARIABLE, abi.encode(bytes32("received"), _ref(83, 0)));
        config.instructions[3] = _operator(6, WorkflowV1.CALCULATE, 0, _ref(7, 0), _amount(BASE, TOKEN, 6, 2));
        config.instructions[4] = _operator(5, WorkflowV1.CALCULATE, 1, _ref(6, 0), _amount(BASE, TOKEN, 6, 1));
        config.instructions[5] = _operator(4, WorkflowV1.CALCULATE, 2, _ref(5, 0), _literal(UINT, 3));
        config.instructions[6] = _alert(3, _ref(4, 0));
        config.instructions[7] = _operator(2, WorkflowV1.CALCULATE, 3, _ref(4, 0), _literal(UINT, 4));
        config.instructions[8] = _alert(1, _ref(2, 0));
        Workflow child = _activate(config);
        IOmniSystem.LogRecord memory log = _log(10);
        _react(child, log);
        WorkflowV1.Action[] memory expected = new WorkflowV1.Action[](2);
        expected[0] = _detail(7, 33);
        expected[1] = _detail(7, 8);
        _check(child, log, expected);
    }

    function testEveryComparisonOperatorWithValidOperands() external {
        // With left = 2 and right = 3, NE, LT and LE are true. Give equality a
        // matching address as well to cover unordered types.
        bool[6] memory expected = [true, true, false, false, true, true];
        for (uint256 op = 0; op < expected.length; ++op) {
            WorkflowV1.Config memory config = _program(3);
            config.instructions[1] = op == 0
                ? _operator(1, WorkflowV1.COMPARE, op, _ref(TRIGGER_ID, 0), _literal(ADDRESS, 0))
                : _operator(1, WorkflowV1.COMPARE, op, _literal(UINT, 2), _literal(UINT, 3));
            config.instructions[2] = _alert(2, _ref(1, 0));
            Workflow child = _activate(config);
            IOmniSystem.LogRecord memory log = _log(1);
            _react(child, log);
            WorkflowV1.Action[] memory actions = new WorkflowV1.Action[](1);
            actions[0] = _detail(3, expected[op] ? 1 : 0);
            _check(child, log, actions);
        }
    }

    function testBasisPointScalingFloorsFullWidthAmount() external {
        WorkflowV1.Config memory config = _program(6);
        config.instructions[1] =
            _operator(1, WorkflowV1.CALCULATE, 0, _literal(BASIS_POINTS, 2_500), _literal(BASIS_POINTS, 2_500));
        config.instructions[2] = _operator(2, WorkflowV1.CALCULATE, 4, _ref(TRIGGER_ID, 2), _ref(1, 0));
        config.instructions[3] = _alert(3, _ref(2, 0));
        config.instructions[4] =
            _operator(4, WorkflowV1.CALCULATE, 4, _literal(UINT, MAX), _literal(BASIS_POINTS, 10_000));
        config.instructions[5] = _alert(5, _ref(4, 0));
        Workflow child = _activate(config);
        IOmniSystem.LogRecord memory log = _log(MAX);
        _react(child, log);
        WorkflowV1.Action[] memory expected = new WorkflowV1.Action[](2);
        expected[0] = _detail(7, MAX / 2);
        expected[1] = _detail(1, MAX);
        _check(child, log, expected);
    }

    function testArithmeticFaultsDiscardQueuedAlertsAndLeaveWorkflowActive() external {
        _fault(0, _literal(UINT, MAX), _literal(UINT, 1));
        _fault(1, _literal(UINT, 0), _literal(UINT, 1));
        _fault(2, _literal(UINT, MAX), _literal(UINT, 2));
        _fault(0, _literal(BASIS_POINTS, 10_000), _literal(BASIS_POINTS, 1));
        _fault(1, _literal(BASIS_POINTS, 0), _literal(BASIS_POINTS, 1));

        WorkflowV1.Config memory config = _program(5);
        config.instructions[1] = _alert(1, _ref(TRIGGER_ID, 2));
        config.instructions[2] = _operator(2, WorkflowV1.CALCULATE, 1, _literal(UINT, 1), _literal(UINT, 1));
        config.instructions[3] = _operator(3, WorkflowV1.CALCULATE, 3, _ref(TRIGGER_ID, 2), _ref(2, 0));
        config.instructions[4] = _step(4, WorkflowV1.PAUSE, "");
        Workflow child = _activate(config);
        _react(child, _log(10));
        require(child.requestedCount() == 0 && child.lastRequestedAt() == 0 && system.requester() == address(0));
        require(child.status() == WorkflowV1.Status.Active && system.subscription(address(child)) != 0);
    }

    function testArithmeticFaultDoesNotAdvanceSchedule() external {
        uint256 start = 1_795_910_000;
        WorkflowV1.Config memory config = _program(4);
        config.instructions[0] = _step(TRIGGER_ID, WorkflowV1.SCHEDULED, abi.encode(start, uint256(60), uint256(10)));
        config.instructions[1] = _operator(1, WorkflowV1.CALCULATE, 1, _ref(TRIGGER_ID, 1), _literal(UINT, 9_000));
        config.instructions[2] = _operator(2, WorkflowV1.CALCULATE, 3, _literal(UINT, 95), _ref(1, 0));
        config.instructions[3] = _alert(3, _ref(2, 0));
        Workflow child = _activate(config);
        IOmniSystem.LogRecord memory log = _tick(9_000);

        VM.warp(start);
        _react(child, log);
        require(child.requestedCount() == 0 && child.lastRequestedAt() == 0 && system.requester() == address(0));

        VM.warp(start + 1);
        log.topic1 += 10;
        log.blockNumber = log.topic1;
        log.txHash++;
        _react(child, log);
        require(child.requestedCount() == 1 && child.lastRequestedAt() == start + 1);
    }

    function testRejectsReferencesOutsideScopeOrToMissingPorts() external {
        WorkflowV1.Config memory config = _program(4);
        config.instructions[1] = _step(1, WorkflowV1.GET_EVENT_DATA, abi.encode(uint256(3)));
        config.instructions[2] = _step(2, WorkflowV1.SET_VARIABLE, abi.encode(bytes32("value"), _ref(1, 0)));
        config.instructions[3] = _alert(3, _ref(2, 0));
        _reject(config);
        config.instructions[1] = _step(1, WorkflowV1.GET_EVENT_DATA, abi.encode(uint256(2)));
        config.instructions[2] = _step(2, WorkflowV1.SET_VARIABLE, abi.encode(bytes32("value"), _ref(3, 0)));
        _reject(config);
        config.instructions[2] = _step(2, WorkflowV1.SET_VARIABLE, abi.encode(bytes32("value"), _ref(2, 0)));
        _reject(config);
        config.instructions[2] = _step(2, WorkflowV1.SET_VARIABLE, abi.encode(bytes32("value"), _ref(1, 1)));
        _reject(config);
        config.instructions[1] = _alert(1, _ref(TRIGGER_ID, 0));
        config.instructions[2] = _step(2, WorkflowV1.SET_VARIABLE, abi.encode(bytes32("value"), _ref(1, 0)));
        _reject(config);
        config.instructions[2] = _step(2, WorkflowV1.SET_VARIABLE, abi.encode(bytes32(0), _ref(TRIGGER_ID, 0)));
        _reject(config);
        uint256[6] memory badRef = _ref(TRIGGER_ID, 0);
        badRef[3] = BASE;
        config.instructions[2] = _step(2, WorkflowV1.SET_VARIABLE, abi.encode(bytes32("value"), badRef));
        _reject(config);
    }

    function testRejectsMismatchedKindsAndAssetChainTokenAndDecimals() external {
        WorkflowV1.Config memory config = _program(3);
        config.instructions[2] = _alert(2, _ref(1, 0));
        _rejectOperator(config, WorkflowV1.CALCULATE, 0, _ref(TRIGGER_ID, 2), _literal(UINT, 1));
        _rejectOperator(config, WorkflowV1.CALCULATE, 1, _ref(TRIGGER_ID, 2), _amount(BASE, TOKEN, 18, 1));
        _rejectOperator(config, WorkflowV1.COMPARE, 0, _ref(TRIGGER_ID, 2), _amount(1_301, TOKEN, 6, 1));
        _rejectOperator(config, WorkflowV1.COMPARE, 1, _ref(TRIGGER_ID, 2), _amount(BASE, address(1), 6, 1));
        _rejectOperator(config, WorkflowV1.COMPARE, 2, _ref(TRIGGER_ID, 0), _ref(TRIGGER_ID, 1));
        _rejectOperator(config, WorkflowV1.COMPARE, 6, _literal(UINT, 2), _literal(UINT, 1));
        _rejectOperator(config, WorkflowV1.CALCULATE, 2, _literal(BASIS_POINTS, 2), _literal(UINT, 1));
        _rejectOperator(config, WorkflowV1.CALCULATE, 3, _ref(TRIGGER_ID, 2), _literal(UINT, 0));
        _rejectOperator(config, WorkflowV1.CALCULATE, 4, _ref(TRIGGER_ID, 2), _literal(UINT, 1));
        _rejectOperator(config, WorkflowV1.CALCULATE, 5, _literal(UINT, 2), _literal(UINT, 1));
    }

    function testNestedIfAndOtherwiseExecuteOnlySelectedPathInOrder() external {
        WorkflowV1.Config memory config = _program(15);
        config.instructions[1] = _operator(1, WorkflowV1.COMPARE, 2, _ref(TRIGGER_ID, 2), _amount(BASE, TOKEN, 6, 5));
        config.instructions[2] = _branch(2, _ref(1, 0), 9, 2);
        config.instructions[3] = _step(3, WorkflowV1.GET_EVENT_DATA, abi.encode(uint256(2)));
        config.instructions[4] = _branch(4, _literal(BOOL, 1), 5, 2);
        config.instructions[5] = _branch(5, _literal(BOOL, 0), 2, 2);
        config.instructions[6] = _alert(6, _ref(3, 0));
        config.instructions[7] = _alert(7, _literal(UINT, 99));
        config.instructions[8] = _alert(8, _literal(UINT, 8));
        config.instructions[9] = _alert(16, _ref(3, 0));
        config.instructions[10] = _alert(10, _literal(UINT, 99));
        config.instructions[11] = _alert(11, _literal(UINT, 99));
        config.instructions[12] = _alert(12, _literal(UINT, 12));
        config.instructions[13] = _alert(13, _ref(1, 0));
        config.instructions[14] = _alert(14, _ref(TRIGGER_ID, 2));

        Workflow child = _activate(config);
        IOmniSystem.LogRecord memory log = _log(42);
        _react(child, log);
        WorkflowV1.Action[] memory expected = new WorkflowV1.Action[](3);
        expected[0] = _detail(1, 8);
        expected[1] = _detail(7, 42);
        expected[2] = _detail(7, 42);
        _check(child, log, expected);

        child = _activate(config);
        log = _log(5);
        _react(child, log);
        expected[0] = _detail(1, 12);
        expected[1] = _detail(3, 0);
        expected[2] = _detail(7, 5);
        _check(child, log, expected);
    }

    function testRejectsCrossBranchAndEscapingReferencesAndInvalidRanges() external {
        WorkflowV1.Config memory config = _program(5);
        config.instructions[1] = _branch(1, _literal(BOOL, 1), 1, 1);
        config.instructions[2] = _step(2, WorkflowV1.GET_EVENT_DATA, abi.encode(uint256(2)));
        config.instructions[3] = _alert(3, _ref(2, 0));
        config.instructions[4] = _alert(4, _ref(TRIGGER_ID, 2));
        _reject(config);
        config.instructions[3] = _step(3, WorkflowV1.GET_EVENT_DATA, abi.encode(uint256(2)));
        config.instructions[4] = _alert(4, _ref(3, 0));
        _reject(config);
        config.instructions[4] = _alert(4, _ref(TRIGGER_ID, 2));
        config.instructions[3] = _step(2, WorkflowV1.GET_EVENT_DATA, abi.encode(uint256(2)));
        _reject(config);
        config.instructions[3] = _step(3, WorkflowV1.PAUSE, "");
        _reject(config);
        config.instructions[3] = _branch(3, _literal(BOOL, 1), 1, 0);
        _reject(config);

        config.instructions[3] = _alert(3, _ref(TRIGGER_ID, 2));
        config.instructions[1] = _branch(1, _literal(BOOL, 1), 1, MAX);
        _reject(config);
        config.instructions[1] = _branch(1, _literal(BOOL, 1), 0, 1);
        _reject(config);
        config.instructions[1] = _branch(1, _literal(UINT, 1), 1, 1);
        _reject(config);

        config = _program(6);
        for (uint16 i = 1; i <= 4; ++i) {
            config.instructions[i] = _branch(i, _literal(BOOL, 1), 5 - i, 0);
        }
        config.instructions[5] = _alert(5, _ref(TRIGGER_ID, 2));
        _reject(config);
    }

    function testFourActionsAllowedPerPathAndFifthRejected() external {
        WorkflowV1.Config memory config = _program(10);
        config.instructions[1] = _branch(1, _literal(BOOL, 1), 4, 4);
        for (uint16 i = 2; i < 10; ++i) {
            config.instructions[i] = _alert(i + 16, _literal(UINT, i));
        }
        Workflow child = _activate(config);
        IOmniSystem.LogRecord memory log = _log(1);
        _react(child, log);
        WorkflowV1.Action[] memory expected = new WorkflowV1.Action[](4);
        for (uint256 i; i < 4; ++i) {
            expected[i] = _detail(1, i + 2);
        }
        _check(child, log, expected);
        config.instructions[1] = _branch(1, _literal(BOOL, 1), 5, 3);
        _reject(config);
    }

    function testCooldownsAreIndependentAndBlockedRunDiscardsPreviouslyQueuedAlerts() external {
        WorkflowV1.Config memory config = _program(7);
        config.instructions[1] = _cooldown(1, 5);
        config.instructions[2] = _alert(2, _ref(TRIGGER_ID, 2));
        config.instructions[3] = _operator(3, WorkflowV1.COMPARE, 0, _ref(TRIGGER_ID, 2), _amount(BASE, TOKEN, 6, 1));
        config.instructions[4] = _branch(4, _ref(3, 0), 1, 1);
        config.instructions[5] = _cooldown(5, 10);
        config.instructions[6] = _cooldown(6, 20);
        Workflow child = _activate(config);

        VM.warp(100);
        IOmniSystem.LogRecord memory log = _log(1);
        _react(child, log);
        WorkflowV1.Action[] memory expected = new WorkflowV1.Action[](1);
        expected[0] = _detail(7, 1);
        _check(child, log, expected);
        bytes32 originalPayload = keccak256(system.lastRequest().payload);

        VM.warp(106);
        ++log.txHash;
        _react(child, log);
        require(child.requestedCount() == 1 && child.lastRequestedAt() == 100);
        require(keccak256(system.lastRequest().payload) == originalPayload);

        VM.warp(110);
        _react(child, log);
        require(child.requestedCount() == 2 && child.lastRequestedAt() == 110);

        log.data = abi.encode(uint256(2));
        ++log.txHash;
        VM.warp(114);
        _react(child, log);
        require(child.requestedCount() == 2);
        VM.warp(115);
        _react(child, log);
        require(child.requestedCount() == 3 && child.lastRequestedAt() == 115);
    }

    function testCooldownCommitsOnlyWhenCallbackRequestSucceeds() external {
        WorkflowV1.Config memory config = _program(5);
        config.instructions[1] = _cooldown(1, 60);
        config.instructions[2] = _operator(2, WorkflowV1.COMPARE, 0, _ref(TRIGGER_ID, 2), _amount(BASE, TOKEN, 6, 1));
        // The zero-length Otherwise path is valid and keeps the workflow active.
        config.instructions[3] = _branch(3, _ref(2, 0), 1, 0);
        config.instructions[4] = _alert(4, _ref(TRIGGER_ID, 2));
        Workflow child = _activate(config);
        VM.warp(100);
        IOmniSystem.LogRecord memory log = _log(2);
        _react(child, log);
        require(child.requestedCount() == 0 && child.status() == WorkflowV1.Status.Active);

        log.data = abi.encode(uint256(1));
        ++log.txHash;
        bytes4 failed = bytes4(keccak256("RequestFailed()"));
        VM.mockCallRevert(SYSTEM, abi.encodePacked(IOmniSystem.requestCallbackV_1_0.selector), abi.encodePacked(failed));
        VM.expectRevert(failed);
        _react(child, log);
        require(child.requestedCount() == 0 && child.lastRequestedAt() == 0);
        VM.clearMockedCalls();
        _react(child, log);
        require(child.requestedCount() == 1 && child.lastRequestedAt() == 100);
    }

    function testTerminalPauseEndsLocallyOnPathWithoutActions() external {
        WorkflowV1.Config memory config = _program(5);
        config.instructions[1] = _branch(1, _literal(BOOL, 0), 1, 0);
        config.instructions[2] = _alert(2, _ref(TRIGGER_ID, 2));
        config.instructions[3] = _cooldown(3, 1);
        config.instructions[4] = _step(4, WorkflowV1.PAUSE, "");
        Workflow child = _activate(config);
        _react(child, _log(1));
        require(child.status() == WorkflowV1.Status.Ended && system.subscription(address(child)) == 0);
        require(child.requestedCount() == 0 && child.lastRequestedAt() == 0 && system.requester() == address(0));

        config.instructions[3] = _cooldown(3, 0);
        _reject(config);
        config.instructions[3] = _cooldown(3, uint256(type(uint32).max) + 1);
        _reject(config);
    }

    function testEmptyScheduledPathAdvancesCadenceWithoutStartingCooldown() external {
        uint256 start = 1_795_910_000;
        WorkflowV1.Config memory config = _program(5);
        config.instructions[0] = _step(TRIGGER_ID, WorkflowV1.SCHEDULED, abi.encode(start, uint256(60), uint256(10)));
        config.instructions[1] = _cooldown(1, 120);
        config.instructions[2] = _operator(2, WorkflowV1.COMPARE, 2, _ref(TRIGGER_ID, 1), _literal(UINT, 9_000));
        config.instructions[3] = _branch(3, _ref(2, 0), 1, 0);
        config.instructions[4] = _alert(4, _ref(TRIGGER_ID, 1));
        Workflow child = _activate(config);

        VM.warp(start);
        _react(child, _tick(9_000));
        require(child.requestedCount() == 0 && child.status() == WorkflowV1.Status.Active);

        VM.warp(start + 59);
        _react(child, _tick(9_010));
        require(child.requestedCount() == 0);
        VM.warp(start + 60);
        _react(child, _tick(9_020));
        require(child.requestedCount() == 1 && child.lastRequestedAt() == start + 60);

        VM.warp(start + 120);
        _react(child, _tick(9_030));
        require(child.requestedCount() == 1);
        VM.warp(start + 180);
        _react(child, _tick(9_040));
        require(child.requestedCount() == 2);
    }

    function _tick(uint256 height) private pure returns (IOmniSystem.LogRecord memory log) {
        log.chainId = LASNA;
        log.contractAddress = 0x0000000000000000000000000000000000fffFfF;
        log.topic0 = uint256(keccak256("Cron10(uint256)"));
        log.topic1 = height;
        log.blockNumber = log.topic1;
        log.opCode = 2;
        log.txHash = height;
    }

    function _branch(uint16 id, uint256[6] memory predicate, uint256 thenSize, uint256 elseSize)
        private
        pure
        returns (WorkflowV1.Instruction memory)
    {
        return _step(id, WorkflowV1.IF, abi.encode(predicate, thenSize, elseSize));
    }

    function _cooldown(uint16 id, uint256 seconds_) private pure returns (WorkflowV1.Instruction memory) {
        return _step(id, WorkflowV1.COOLDOWN, abi.encode(seconds_));
    }

    function _fault(uint256 op, uint256[6] memory left, uint256[6] memory right) private {
        WorkflowV1.Config memory config = _program(3);
        config.instructions[1] = _alert(1, _ref(TRIGGER_ID, 2));
        config.instructions[2] = _operator(2, WorkflowV1.CALCULATE, op, left, right);
        Workflow child = _activate(config);
        _react(child, _log(1));
        require(child.requestedCount() == 0 && child.lastRequestedAt() == 0 && system.requester() == address(0));
        require(child.status() == WorkflowV1.Status.Active);
    }

    function _program(uint256 size) private view returns (WorkflowV1.Config memory config) {
        config = abi.decode(_config(TOKEN), (WorkflowV1.Config));
        WorkflowV1.Instruction memory trigger = config.instructions[0];
        config.instructions = new WorkflowV1.Instruction[](size);
        config.instructions[0] = trigger;
    }

    function _step(uint16 id, uint8 opcode, bytes memory words) private pure returns (WorkflowV1.Instruction memory) {
        return WorkflowV1.Instruction(
            id, opcode, abi.decode(bytes.concat(abi.encode(32, words.length / 32), words), (bytes32[]))
        );
    }

    function _operator(uint16 id, uint8 opcode, uint256 op, uint256[6] memory left, uint256[6] memory right)
        private
        pure
        returns (WorkflowV1.Instruction memory)
    {
        return _step(id, opcode, abi.encode(op, left, right));
    }

    function _alert(uint16 id, uint256[6] memory operand) private pure returns (WorkflowV1.Instruction memory) {
        return _step(id, WorkflowV1.ALERT, abi.encode(uint256(7), bytes32("detail"), operand));
    }

    function _literal(uint256 kind, uint256 value) private pure returns (uint256[6] memory) {
        return [uint256(0), kind, value, 0, 0, 0];
    }

    function _amount(uint256 chain, address token, uint256 decimals, uint256 amount)
        private
        pure
        returns (uint256[6] memory)
    {
        return [uint256(0), AMOUNT, amount, chain, uint256(uint160(token)), decimals];
    }

    function _ref(uint256 id, uint256 port) private pure returns (uint256[6] memory) {
        return [uint256(1), id, port, 0, 0, 0];
    }

    function _activate(WorkflowV1.Config memory config) private returns (Workflow child) {
        child = Workflow(payable(factory.create(abi.encode(config))));
        child.activate(address(0xCAFE));
    }

    function _react(Workflow child, IOmniSystem.LogRecord memory log) private {
        VM.prank(SYSTEM);
        child.react(log);
    }

    function _log(uint256 received) private pure returns (IOmniSystem.LogRecord memory log) {
        log.chainId = BASE;
        log.contractAddress = TOKEN;
        log.topic0 = TRANSFER;
        log.topic2 = uint256(uint160(RECIPIENT));
        log.opCode = 3;
        log.txHash = uint256(keccak256("typed data log"));
        log.data = abi.encode(received);
    }

    function _detail(uint8 kind, uint256 value) private pure returns (WorkflowV1.Action memory) {
        return WorkflowV1.Action(WorkflowV1.ALERT, 0, 0, 7, bytes32("detail"), kind, bytes32(value));
    }

    function _check(Workflow child, IOmniSystem.LogRecord memory log, WorkflowV1.Action[] memory expected)
        private
        view
    {
        require(child.requestedCount() == 1 && system.requester() == address(child));
        bytes memory payload = abi.encodeCall(
            IActionExecutorV1.execute, (address(0), _executionId(child, log), child.configHash(), false, expected)
        );
        require(keccak256(system.lastRequest().payload) == keccak256(payload));
    }

    function _reject(WorkflowV1.Config memory config) private {
        VM.expectRevert(WorkflowConfig.InvalidConfig.selector);
        factory.create(abi.encode(config));
    }

    function _rejectOperator(
        WorkflowV1.Config memory config,
        uint8 opcode,
        uint256 op,
        uint256[6] memory left,
        uint256[6] memory right
    ) private {
        config.instructions[1] = _operator(1, opcode, op, left, right);
        _reject(config);
    }
}

contract WorkflowDataGasTest is WorkflowRuntimeTestBase {
    address private constant TOKEN = address(0x1111);
    Workflow private referenceChild;
    Workflow private literalChild;
    Workflow private conditionalChild;
    Workflow private cooldownChild;
    Workflow private terminalCooldownChild;
    bool private forked;

    function setUp() external {
        forked = block.chainid == LASNA && SYSTEM.code.length != 0;
        VM.chainId(LASNA);
        if (forked) VM.deal(address(this), 1 ether);
        else VM.etch(SYSTEM, address(new LocalSystem()).code);
        WorkflowFactory factory = new WorkflowFactory();
        referenceChild = _deploy(factory, false);
        literalChild = _deploy(factory, true);
        conditionalChild = _deployConditional(factory);
        cooldownChild = _deployCooldowns(factory, false);
        terminalCooldownChild = _deployCooldowns(factory, true);
    }

    function _deployConditional(WorkflowFactory factory) private returns (Workflow child) {
        WorkflowV1.Config memory config = abi.decode(_config(TOKEN), (WorkflowV1.Config));
        WorkflowV1.Instruction memory alert = config.instructions[1];
        WorkflowV1.Instruction[] memory steps = new WorkflowV1.Instruction[](WorkflowV1.MAX_BLOCKS);
        steps[0] = config.instructions[0];
        // Three nested branches with four selected alerts, a skipped fallback, and terminal unsubscribe.
        for (uint16 i = 1; i <= WorkflowV1.MAX_DEPTH; ++i) {
            bytes32[] memory predicate = new bytes32[](8);
            predicate[1] = bytes32(uint256(3));
            predicate[2] = bytes32(uint256(1));
            predicate[6] = bytes32(steps.length - i - 3);
            if (i == 1) predicate[7] = bytes32(uint256(1));
            steps[i] = WorkflowV1.Instruction(type(uint16).max - i + 1, WorkflowV1.IF, predicate);
        }
        for (uint16 i = uint16(WorkflowV1.MAX_DEPTH) + 1; i < steps.length - 6; ++i) {
            bytes32[] memory args = new bytes32[](1);
            args[0] = bytes32(uint256(type(uint32).max));
            steps[i] = WorkflowV1.Instruction(i + 100, WorkflowV1.COOLDOWN, args);
        }
        for (uint16 i = uint16(steps.length) - 6; i < steps.length - 1; ++i) {
            steps[i] = WorkflowV1.Instruction(i + 100, WorkflowV1.ALERT, alert.args);
        }
        steps[steps.length - 1] = WorkflowV1.Instruction(100, WorkflowV1.PAUSE, new bytes32[](0));
        config.instructions = steps;
        child = Workflow(payable(factory.create(abi.encode(config))));
        child.activate(address(0xCAFE));
        if (forked) IOmniForkSystem(SYSTEM).depositTo{value: 0.2 ether}(address(child));
    }

    function _deployCooldowns(WorkflowFactory factory, bool terminal) private returns (Workflow child) {
        WorkflowV1.Config memory config = abi.decode(_config(TOKEN), (WorkflowV1.Config));
        WorkflowV1.Instruction[] memory steps = new WorkflowV1.Instruction[](WorkflowV1.MAX_BLOCKS);
        steps[0] = config.instructions[0];
        uint256 alertIndex = steps.length - (terminal ? 2 : 1);
        for (uint16 i = 1; i < alertIndex; ++i) {
            bytes32[] memory args = new bytes32[](1);
            args[0] = bytes32(uint256(type(uint32).max));
            steps[i] = WorkflowV1.Instruction(type(uint16).max - i, WorkflowV1.COOLDOWN, args);
        }
        steps[alertIndex] = config.instructions[1];
        if (terminal) steps[steps.length - 1] = WorkflowV1.Instruction(100, WorkflowV1.PAUSE, new bytes32[](0));
        config.instructions = steps;
        child = Workflow(payable(factory.create(abi.encode(config))));
        child.activate(address(0xCAFE));
        if (forked) IOmniForkSystem(SYSTEM).depositTo{value: 0.2 ether}(address(child));
    }

    function _deploy(WorkflowFactory factory, bool literals) private returns (Workflow child) {
        WorkflowV1.Config memory config = abi.decode(_config(TOKEN), (WorkflowV1.Config));
        WorkflowV1.Instruction[] memory steps = new WorkflowV1.Instruction[](WorkflowV1.MAX_BLOCKS);
        steps[0] = config.instructions[0];
        for (uint16 i = 1; i < steps.length - 1; ++i) {
            bytes32[] memory args = new bytes32[](13);
            if (literals) {
                args[2] = bytes32(uint256(7)); // token amount
                args[3] = bytes32((uint256(1) << 200) + i);
                args[4] = bytes32(BASE);
                args[5] = bytes32((uint256(1) << 159) + i);
                args[6] = bytes32(uint256(36));
            } else {
                args[1] = bytes32(uint256(1)); // output reference
                args[2] = bytes32(uint256(steps[0].id));
                args[3] = bytes32(uint256(2));
            }
            for (uint256 j = 1; j <= 6; ++j) {
                args[6 + j] = args[j];
            }
            steps[i] = WorkflowV1.Instruction(type(uint16).max - i + 1, WorkflowV1.CALCULATE, args);
        }
        steps[steps.length - 1] = config.instructions[1];
        config.instructions = steps;
        bytes memory encoded = abi.encode(config);
        child = Workflow(payable(factory.create(encoded)));
        require(keccak256(child.config()) == keccak256(encoded) && child.configHash() == keccak256(encoded));
        child.activate(address(0xCAFE));
        if (forked) IOmniForkSystem(SYSTEM).depositTo{value: 0.2 ether}(address(child));
    }

    function testMaximumReferenceProgramFitsReactionGasBudget() external {
        _assertReaction(referenceChild);
    }

    function testMaximumWideLiteralProgramFitsReactionGasBudget() external {
        _assertReaction(literalChild);
    }

    function testMaximumConditionalProgramWithCooldownsAndPauseFitsReactionGasBudget() external {
        _assertReaction(conditionalChild);
        require(conditionalChild.status() == WorkflowV1.Status.Ended);
    }

    function testMaximumColdCooldownWritesFitReactionGasBudget() external {
        _assertReaction(cooldownChild);
        require(cooldownChild.status() == WorkflowV1.Status.Active);
    }

    function testMaximumColdCooldownWritesWithPauseFitReactionGasBudget() external {
        _assertReaction(terminalCooldownChild);
        require(terminalCooldownChild.status() == WorkflowV1.Status.Ended);
    }

    function _assertReaction(Workflow child) private {
        IOmniSystem.LogRecord memory log;
        log.chainId = BASE;
        log.contractAddress = TOKEN;
        log.topic0 = TRANSFER;
        log.topic2 = uint256(uint160(RECIPIENT));
        log.opCode = 3;
        log.txHash = 1;
        log.data = abi.encode(uint256(1));
        if (forked) {
            IOmniForkSystem liveSystem = IOmniForkSystem(SYSTEM);
            VM.txGasPrice(100 gwei);
            VM.prank(liveSystem.INJ_ADDR());
            liveSystem.trigger{gas: 900_000}(address(child), log);
            require(liveSystem.reserves(address(child)) < 0.2 ether);
        } else {
            // The standard mock stores the whole payload. Skip that synthetic cost here.
            VM.mockCall(SYSTEM, abi.encodePacked(IOmniSystem.requestCallbackV_1_0.selector), "");
            VM.prank(SYSTEM);
            child.react{gas: 900_000}(log);
        }
        require(child.requestedCount() == 1);
    }
}
