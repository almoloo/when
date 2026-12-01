// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.29;

import {SmokeToken} from "../script/SmokeToken.sol";
import {IOmniSystem} from "../src/omni/IOmniSystem.sol";
import {ActionExecutor} from "../src/workflow/ActionExecutor.sol";
import {ExactToken} from "../src/workflow/ExactToken.sol";
import {Workflow} from "../src/workflow/Workflow.sol";
import {WorkflowConfig} from "../src/workflow/WorkflowConfig.sol";
import {WorkflowFactory} from "../src/workflow/WorkflowFactory.sol";
import {IActionExecutorV1, WorkflowV1} from "../src/workflow/WorkflowV1.sol";
import {LocalCallbackProxy} from "./ActionExecutor.t.sol";
import {LocalSystem} from "./OmniSpike.t.sol";
import {WorkflowRuntimeTestBase} from "./WorkflowRuntime.t.sol";

contract WorkflowScheduleTest is WorkflowRuntimeTestBase {
    address private constant CRON_EMITTER = 0x0000000000000000000000000000000000fffFfF;
    uint256 private constant START = 1_795_910_000;
    uint256 private constant INTERVAL = 60;

    LocalSystem private system;
    WorkflowFactory private factory;

    function setUp() external {
        VM.chainId(LASNA);
        VM.etch(SYSTEM, address(new LocalSystem()).code);
        system = LocalSystem(SYSTEM);
        factory = new WorkflowFactory();
    }

    function testEarlyDueAndMissedTicksPreserveSchedulePhase() external {
        uint256 signature = uint256(keccak256("Cron10(uint256)"));
        Workflow child = _create(_schedule(10, false, true));
        child.activate(address(0xCAFE));
        require(system.subscription(address(child)) == _filter(signature));
        IOmniSystem.LogRecord memory log = _tick(signature, 9_523_000);

        VM.warp(START - 1);
        _react(child, log);
        require(child.requestedCount() == 0 && child.lastRequestedAt() == 0);
        VM.warp(START);
        _react(child, log);
        require(child.requestedCount() == 1 && child.lastRequestedAt() == START);
        require(keccak256(system.lastRequest().payload) == _payloadHash(child, log, START, false));

        child.pause();
        require(system.subscription(address(child)) == 0);
        VM.warp(START + 3 * INTERVAL + 7);
        _react(child, _tick(signature, 9_523_010));
        require(child.requestedCount() == 1);
        child.resume();
        require(system.subscription(address(child)) == _filter(signature));

        _react(child, log);
        require(child.requestedCount() == 1);
        log = _tick(signature, 9_523_020);
        _react(child, log);
        require(child.requestedCount() == 2 && child.lastRequestedAt() == START + 3 * INTERVAL + 7);
        require(keccak256(system.lastRequest().payload) == _payloadHash(child, log, block.timestamp, false));

        log = _tick(signature, 9_523_030);
        VM.warp(START + 4 * INTERVAL - 1);
        _react(child, log);
        require(child.requestedCount() == 2);
        VM.warp(START + 4 * INTERVAL);
        _react(child, log);
        require(child.requestedCount() == 3);
    }

    function testAllStridesAcceptOnlyTheObservedCronRecordShape() external {
        _checkStride(10, uint256(keccak256("Cron10(uint256)")));
        _checkStride(100, uint256(keccak256("Cron100(uint256)")));
        _checkStride(1000, uint256(keccak256("Cron1000(uint256)")));
    }

    function testRecurringPaymentSkipsMissedIntervalsAndHonorsPrefundingAndBudget() external {
        uint256 signature = uint256(keccak256("Cron10(uint256)"));
        VM.chainId(BASE);
        SmokeToken token = new SmokeToken();
        VM.etch(PROXY, address(new LocalCallbackProxy()).code);
        LocalCallbackProxy proxy = LocalCallbackProxy(payable(PROXY));

        WorkflowV1.Config memory config = _recurringPayment(address(token));
        VM.chainId(LASNA);
        Workflow child = _create(config);
        VM.chainId(BASE);
        ActionExecutor executor =
            new ActionExecutor(address(this), address(child), child.configHash(), false, config.policies, address(0));
        require(token.transfer(address(executor), 2));
        VM.chainId(LASNA);
        child.activate(address(executor));

        VM.warp(START - 1);
        _react(child, _tick(signature, 9_523_000));
        require(child.requestedCount() == 0);

        VM.warp(START);
        IOmniSystem.LogRecord memory firstTick = _tick(signature, 9_523_010);
        _react(child, firstTick);
        require(child.requestedCount() == 1);
        IOmniSystem.CallbackConfig memory request = system.lastRequest();
        require(request.chainId == BASE && request.recipient == address(executor));
        VM.chainId(BASE);
        proxy.deliver(executor, request.payload, address(child));
        require(token.balanceOf(RECIPIENT) == 2 && executor.processed(_scheduleExecutionId(child, firstTick)));

        VM.chainId(LASNA);
        VM.warp(START + 3 * INTERVAL + 7);
        IOmniSystem.LogRecord memory secondTick = _tick(signature, 9_523_020);
        _react(child, secondTick);
        require(child.requestedCount() == 2);
        request = system.lastRequest();
        VM.warp(START + 4 * INTERVAL - 1);
        _react(child, _tick(signature, 9_523_030));
        require(child.requestedCount() == 2); // The next tick does not backfill the missed intervals.

        bytes32 secondId = _scheduleExecutionId(child, secondTick);
        VM.chainId(BASE);
        VM.expectRevert(ExactToken.TokenCallFailed.selector);
        proxy.deliver(executor, request.payload, address(child));
        require(!executor.processed(secondId) && token.balanceOf(RECIPIENT) == 2 && executor.remainingBudget(0) == 2);
        require(token.transfer(address(executor), 4));
        proxy.deliver(executor, request.payload, address(child));
        require(executor.processed(secondId) && token.balanceOf(RECIPIENT) == 4 && executor.remainingBudget(0) == 0);

        VM.chainId(LASNA);
        VM.warp(START + 4 * INTERVAL);
        IOmniSystem.LogRecord memory thirdTick = _tick(signature, 9_523_040);
        _react(child, thirdTick);
        require(child.requestedCount() == 3);
        request = system.lastRequest();
        VM.chainId(BASE);
        VM.expectRevert(ActionExecutor.BudgetExceeded.selector);
        proxy.deliver(executor, request.payload, address(child));
        require(!executor.processed(_scheduleExecutionId(child, thirdTick)));
        require(token.balanceOf(RECIPIENT) == 4 && token.balanceOf(address(executor)) == 2);
    }

    function _recurringPayment(address token) private pure returns (WorkflowV1.Config memory config) {
        config = _schedule(10, false, false);
        WorkflowV1.Instruction memory trigger = config.instructions[0];
        config.destinationChainId = uint64(BASE);
        config.policies = new WorkflowV1.Policy[](1);
        config.policies[0] = WorkflowV1.Policy(1, 2, token, 6, RECIPIENT, 2, 4);
        config.instructions = new WorkflowV1.Instruction[](2);
        config.instructions[0] = trigger;
        bytes32[] memory args = new bytes32[](7);
        args[2] = bytes32(uint256(7)); // Token amount literal with Base Sepolia asset identity.
        args[3] = bytes32(uint256(2));
        args[4] = bytes32(BASE);
        args[5] = bytes32(uint256(uint160(token)));
        args[6] = bytes32(uint256(6));
        config.instructions[1] = WorkflowV1.Instruction(2, WorkflowV1.TRANSFER, args);
    }

    function testLocalTerminalPauseEndsWithoutAnExecutorOrCallback() external {
        uint256 signature = uint256(keccak256("Cron100(uint256)"));
        Workflow child = _create(_schedule(100, true, false));
        require(child.destinationChainId() == 0);
        VM.expectRevert(Workflow.InvalidExecutor.selector);
        child.activate(address(1));
        child.activate(address(0));

        IOmniSystem.LogRecord memory log = _tick(signature, 9_526_000);
        VM.warp(START - 1);
        _react(child, log);
        require(child.status() == WorkflowV1.Status.Active);
        VM.warp(START);
        _react(child, log);
        require(child.status() == WorkflowV1.Status.Ended && system.subscription(address(child)) == 0);
        require(child.requestedCount() == 0 && child.lastRequestedAt() == 0 && system.requester() == address(0));
        _assertCannotRestart(child);
    }

    function testTerminalCallbackSurvivesOriginEndAndRollbackAllowsRetry() external {
        uint256 signature = uint256(keccak256("Cron1000(uint256)"));
        Workflow child = _create(_schedule(1000, true, true));
        VM.chainId(BASE);
        VM.etch(PROXY, address(new LocalCallbackProxy()).code);
        ActionExecutor executor = new ActionExecutor(
            address(this), address(child), child.configHash(), true, new WorkflowV1.Policy[](0), address(0)
        );
        VM.chainId(LASNA);
        VM.expectRevert(Workflow.InvalidExecutor.selector);
        child.activate(address(0));
        child.activate(address(executor));

        IOmniSystem.LogRecord memory log = _tick(signature, 9_526_000);
        bytes4 failure = bytes4(keccak256("RequestFailed()"));
        VM.warp(START);
        VM.mockCallRevert(
            SYSTEM, abi.encodePacked(IOmniSystem.requestCallbackV_1_0.selector), abi.encodePacked(failure)
        );
        VM.expectRevert(failure);
        _react(child, log);
        require(child.status() == WorkflowV1.Status.Active && system.subscription(address(child)) == _filter(signature));
        require(child.requestedCount() == 0 && child.lastRequestedAt() == 0);

        VM.clearMockedCalls();
        _react(child, log);
        require(child.status() == WorkflowV1.Status.Ended && system.subscription(address(child)) == 0);
        require(child.requestedCount() == 1 && child.lastRequestedAt() == START);
        _assertCannotRestart(child);
        _react(child, _tick(signature, 9_527_000));
        require(child.requestedCount() == 1);
        IOmniSystem.CallbackConfig memory request = system.lastRequest();
        require(request.chainId == BASE && request.recipient == address(executor));
        require(keccak256(request.payload) == _payloadHash(child, log, START, true));

        VM.chainId(BASE);
        LocalCallbackProxy proxy = LocalCallbackProxy(payable(PROXY));
        bytes32 id = _scheduleExecutionId(child, log);
        executor.setEnabled(false);
        VM.expectRevert(ActionExecutor.CallbackDisabled.selector);
        proxy.deliver(executor, request.payload, address(child));
        require(!executor.processed(id));
        executor.setEnabled(true);
        proxy.deliver(executor, request.payload, address(child));
        require(executor.processed(id));
    }

    function testRejectsInvalidScheduleBoundsRouteAndPausePlacement() external {
        WorkflowV1.Config memory config = _schedule(10, true, true);
        bytes32[] memory args = config.instructions[0].args;
        args[0] = 0;
        _reject(config);
        args[0] = bytes32(uint256(1) << 53);
        _reject(config);
        args[0] = bytes32(START);
        args[1] = bytes32(uint256(9));
        _reject(config);
        args[1] = bytes32(uint256(1) << 32);
        _reject(config);
        args[1] = bytes32(INTERVAL);
        args[2] = bytes32(uint256(1));
        _reject(config);
        args[2] = bytes32(uint256(10));
        config.destinationChainId = 1_301;
        _reject(config);
        config.destinationChainId = uint64(BASE);
        config.instructions[3].args = new bytes32[](1);
        _reject(config);
        config.instructions[3].args = new bytes32[](0);
        (config.instructions[2], config.instructions[3]) = (config.instructions[3], config.instructions[2]);
        _reject(config);
        config = _schedule(10, true, false);
        config.destinationChainId = uint64(BASE);
        _reject(config);
    }

    function testTokenEventCanEndLocally() external {
        WorkflowV1.Config memory config = _schedule(10, true, false);
        config.instructions[0] = abi.decode(_config(address(0x1234)), (WorkflowV1.Config)).instructions[0];
        Workflow child = _create(config);
        child.activate(address(0));
        IOmniSystem.LogRecord memory log = IOmniSystem.LogRecord({
            chainId: BASE,
            contractAddress: address(0x1234),
            topic0: TRANSFER,
            topic1: 0,
            topic2: uint256(uint160(RECIPIENT)),
            topic3: 0,
            data: abi.encode(uint256(1)),
            blockNumber: 1,
            opCode: 3,
            blockHash: 1,
            txHash: 1,
            logIndex: 0
        });
        _react(child, log);
        require(child.status() == WorkflowV1.Status.Ended && system.subscription(address(child)) == 0);
        require(system.requester() == address(0));
    }

    function _checkStride(uint256 stride, uint256 signature) private {
        Workflow child = _create(_schedule(stride, false, true));
        child.activate(address(0xCAFE));
        require(system.subscription(address(child)) == _filter(signature));
        VM.warp(START);
        IOmniSystem.LogRecord memory log = _tick(signature, 9_526_000);
        log.chainId = BASE;
        _react(child, log);
        log.chainId = LASNA;
        log.contractAddress = SYSTEM;
        _react(child, log);
        log.contractAddress = CRON_EMITTER;
        log.topic0 = 1;
        _react(child, log);
        log.topic0 = signature;
        log.opCode = 1;
        log.data = abi.encode(log.blockNumber);
        _react(child, log);
        log.opCode = 2;
        log.data = "";
        log.topic1 = log.blockNumber - 1;
        _react(child, log);
        require(child.requestedCount() == 0);
        log.topic1 = log.blockNumber;
        _react(child, log);
        require(child.requestedCount() == 1);
        require(keccak256(system.lastRequest().payload) == _payloadHash(child, log, START, false));
    }

    function _schedule(uint256 stride, bool terminal, bool alert)
        private
        pure
        returns (WorkflowV1.Config memory config)
    {
        config.version = WorkflowV1.VERSION;
        config.destinationChainId = alert ? uint64(BASE) : 0;
        config.policies = new WorkflowV1.Policy[](0);
        config.instructions = new WorkflowV1.Instruction[](1 + (alert ? 2 : 0) + (terminal ? 1 : 0));
        bytes32[] memory args = new bytes32[](3);
        args[0] = bytes32(START);
        args[1] = bytes32(INTERVAL);
        args[2] = bytes32(stride);
        config.instructions[0] = WorkflowV1.Instruction(1, WorkflowV1.SCHEDULED, args);
        if (alert) {
            for (uint16 port = 0; port < 2; ++port) {
                bytes32[] memory detail = new bytes32[](8);
                detail[0] = bytes32(uint256(port));
                detail[2] = bytes32(uint256(1));
                detail[3] = bytes32(uint256(1));
                detail[4] = bytes32(uint256(port));
                config.instructions[port + 1] = WorkflowV1.Instruction(port + 2, WorkflowV1.ALERT, detail);
            }
        }
        if (terminal) {
            config.instructions[config.instructions.length - 1] =
                WorkflowV1.Instruction(4, WorkflowV1.PAUSE, new bytes32[](0));
        }
    }

    function _tick(uint256 signature, uint256 tickBlock) private pure returns (IOmniSystem.LogRecord memory log) {
        log.chainId = LASNA;
        log.contractAddress = CRON_EMITTER;
        log.topic0 = signature;
        log.topic1 = tickBlock;
        log.blockNumber = tickBlock;
        log.opCode = 2;
        log.txHash = uint256(keccak256(abi.encode(tickBlock)));
    }

    function _react(Workflow child, IOmniSystem.LogRecord memory log) private {
        VM.prank(SYSTEM);
        child.react(log);
    }

    function _create(WorkflowV1.Config memory config) private returns (Workflow) {
        return Workflow(payable(factory.create(abi.encode(config))));
    }

    function _reject(WorkflowV1.Config memory config) private {
        VM.expectRevert(WorkflowConfig.InvalidConfig.selector);
        factory.create(abi.encode(config));
    }

    function _assertCannotRestart(Workflow child) private {
        VM.expectRevert(Workflow.InvalidStatus.selector);
        child.resume();
        VM.expectRevert(Workflow.InvalidStatus.selector);
        child.activate(address(0));
    }

    function _filter(uint256 signature) private pure returns (bytes32) {
        return keccak256(abi.encode(LASNA, CRON_EMITTER, signature, IGNORE, IGNORE, IGNORE));
    }

    function _scheduleExecutionId(Workflow child, IOmniSystem.LogRecord memory log) private pure returns (bytes32) {
        return keccak256(abi.encode(LASNA, address(child), LASNA, bytes32(log.txHash), log.logIndex));
    }

    function _payloadHash(Workflow child, IOmniSystem.LogRecord memory log, uint256 timestamp, bool oneShot)
        private
        view
        returns (bytes32)
    {
        WorkflowV1.Action[] memory expected = new WorkflowV1.Action[](2);
        expected[0] = WorkflowV1.Action(WorkflowV1.ALERT, 0, 0, 0, 0, 5, bytes32(timestamp));
        expected[1] = WorkflowV1.Action(WorkflowV1.ALERT, 0, 0, 1, 0, 1, bytes32(log.topic1));
        return keccak256(
            abi.encodeCall(
                IActionExecutorV1.execute,
                (address(0), _scheduleExecutionId(child, log), child.configHash(), oneShot, expected)
            )
        );
    }
}
