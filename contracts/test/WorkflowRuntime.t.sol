// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.29;

import {SmokeToken} from "../script/SmokeToken.sol";
import {IOmniSystem} from "../src/omni/IOmniSystem.sol";
import {ActionExecutor} from "../src/workflow/ActionExecutor.sol";
import {Workflow} from "../src/workflow/Workflow.sol";
import {WorkflowFactory} from "../src/workflow/WorkflowFactory.sol";
import {IActionExecutorV1, WorkflowV1} from "../src/workflow/WorkflowV1.sol";
import {LocalCallbackProxy} from "./ActionExecutor.t.sol";
import {IOmniForkSystem, LocalSystem, Vm} from "./OmniSpike.t.sol";
import {IFixtureVm} from "./WorkflowV1.t.sol";

interface IRuntimeVm is IFixtureVm, Vm {
    function mockCall(address callee, bytes calldata data, bytes calldata returnData) external;
    function mockCallRevert(address callee, bytes calldata data, bytes calldata revertData) external;
    function clearMockedCalls() external;
}

interface IBaseCallbackFork {
    function deliverCallback(uint8 version, bytes calldata config) external;
}

abstract contract WorkflowRuntimeTestBase {
    IRuntimeVm internal constant VM = IRuntimeVm(address(uint160(uint256(keccak256("hevm cheat code")))));
    uint256 internal constant LASNA = 5_318_007;
    uint256 internal constant BASE = 84_532;
    address internal constant SYSTEM = 0x8888888888888888888888888888888888888888;
    address internal constant PROXY = 0x476F44b11F5C942c58f4c8E3d0300E5710743585;
    address internal constant RECIPIENT = address(0x2222222222222222222222222222222222222222);
    uint256 internal constant IGNORE = 0xa65f96fc951c35ead38878e0f0b7a3c744a6f5ccc1476b313353ce31712313ad;
    uint256 internal constant TRANSFER = uint256(keccak256("Transfer(address,address,uint256)"));
    bytes32 internal constant REACTION = keccak256("CallbackRequested(bytes32,bytes32,uint256)");

    function _config(address token) internal view returns (bytes memory) {
        string memory fixture = VM.readFile("test/fixtures/pending-workflow-v1.json");
        WorkflowV1.Config memory config = abi.decode(VM.parseJsonBytes(fixture, ".config"), (WorkflowV1.Config));
        config.instructions[0].args[1] = bytes32(uint256(uint160(token)));
        return abi.encode(config);
    }

    function _recordTransfer(SmokeToken token) internal returns (IOmniSystem.LogRecord memory log) {
        VM.recordLogs();
        require(token.transfer(RECIPIENT, 1));
        Vm.Log[] memory logs = VM.getRecordedLogs();
        require(logs.length == 1 && logs[0].topics.length == 3);
        log.chainId = BASE;
        log.contractAddress = logs[0].emitter;
        log.topic0 = uint256(logs[0].topics[0]);
        log.topic1 = uint256(logs[0].topics[1]);
        log.topic2 = uint256(logs[0].topics[2]);
        log.data = logs[0].data;
        log.opCode = logs[0].topics.length;
        log.txHash = uint256(keccak256("simulated origin transaction"));
        log.logIndex = 6;
    }

    function _executionId(Workflow child, IOmniSystem.LogRecord memory log) internal pure returns (bytes32) {
        return keccak256(abi.encode(LASNA, address(child), BASE, bytes32(log.txHash), log.logIndex));
    }
}

contract WorkflowRuntimeGoldenTest is WorkflowRuntimeTestBase {
    receive() external payable {}

    function testFrozenGoldenConfigRunsThroughFactoryAndProducesDerivedCallback() external {
        string memory fixture = VM.readFile("test/fixtures/workflow-v1.json");
        bytes memory encoded = VM.parseJsonBytes(fixture, ".config");
        address token = 0x1111111111111111111111111111111111111111;
        address recipient = 0x2222222222222222222222222222222222222222;
        bytes32 configHash = VM.parseJsonBytes32(fixture, ".configHash");

        VM.chainId(LASNA);
        VM.etch(SYSTEM, address(new LocalSystem()).code);
        Workflow child = Workflow(payable(new WorkflowFactory().create(encoded)));
        require(keccak256(child.config()) == configHash && child.configHash() == configHash);
        require(child.policyHash() == VM.parseJsonBytes32(fixture, ".policyHash"));
        child.activate(address(0xCAFE));

        IOmniSystem.LogRecord memory log;
        log.chainId = BASE;
        log.contractAddress = token;
        log.topic0 = TRANSFER;
        log.topic2 = uint256(uint160(recipient));
        log.opCode = 3;
        log.txHash = 99;
        log.logIndex = 4;
        log.data = abi.encode(uint256(99));
        VM.prank(SYSTEM);
        child.react(log);

        WorkflowV1.Action[] memory actions = new WorkflowV1.Action[](1);
        // The frozen codec vector encodes an illustrative 5. The program floors 5% of 99 to 4.
        actions[0] = WorkflowV1.Action(WorkflowV1.DEPOSIT, 0, 4, 0, 0, 0, 0);
        bytes memory payload = abi.encodeCall(
            IActionExecutorV1.execute, (address(0), _executionId(child, log), configHash, true, actions)
        );
        IOmniSystem.CallbackConfig memory request = LocalSystem(SYSTEM).lastRequest();
        require(keccak256(request.payload) == keccak256(payload) && request.gasLimit == 900_000);
        require(child.requestedCount() == 1 && child.status() == WorkflowV1.Status.Ended);
        require(LocalSystem(SYSTEM).subscription(address(child)) == 0);

        uint256 previous = address(this).balance;
        VM.deal(address(child), 1 ether);
        child.withdrawNative(1 ether);
        require(address(child).balance == 0 && address(this).balance == previous + 1 ether);
        require(child.status() == WorkflowV1.Status.Ended && child.requestedCount() == 1);
    }
}

contract WorkflowRuntimeTest is WorkflowRuntimeTestBase {
    LocalSystem private system;
    SmokeToken private token;
    Workflow private child;
    ActionExecutor private executor;
    WorkflowFactory private factory;

    function setUp() external {
        VM.chainId(BASE);
        token = new SmokeToken();
        VM.chainId(LASNA);
        VM.etch(SYSTEM, address(new LocalSystem()).code);
        system = LocalSystem(SYSTEM);
        factory = new WorkflowFactory();
        child = Workflow(payable(factory.create(_config(address(token)))));
        VM.chainId(BASE);
        VM.etch(PROXY, address(new LocalCallbackProxy()).code);
        executor = new ActionExecutor(
            address(this), address(child), child.configHash(), false, new WorkflowV1.Policy[](0), address(0)
        );
        VM.chainId(LASNA);
    }

    function testFactoryTransferReactionAndAlertShareExecutionId() external {
        require(factory.workflowAt(address(this), 0) == address(child));
        require(child.policyHash() == executor.policyHash() && child.configHash() == executor.configHash());
        require(system.subscription(address(child)) == 0);
        child.activate(address(executor));
        require(system.subscription(address(child)) == _filter());

        VM.chainId(BASE);
        IOmniSystem.LogRecord memory log = _recordTransfer(token);
        VM.chainId(LASNA);
        VM.warp(1_795_905_000);
        VM.recordLogs();
        VM.prank(SYSTEM);
        child.react(log);
        Vm.Log[] memory logs = VM.getRecordedLogs();
        bytes32 id = _executionId(child, log);
        require(logs.length == 1 && logs[0].emitter == address(child));
        require(logs[0].topics[0] == REACTION && logs[0].topics[1] == id);
        require(logs[0].topics[2] == bytes32(log.txHash) && abi.decode(logs[0].data, (uint256)) == log.logIndex);
        require(child.requestedCount() == 1 && child.lastRequestedAt() == block.timestamp);
        require(system.requester() == address(child));

        IOmniSystem.CallbackConfig memory request = system.lastRequest();
        require(request.chainId == BASE && request.recipient == address(executor) && request.gasLimit == 300_000);
        WorkflowV1.Action[] memory actions = new WorkflowV1.Action[](1);
        actions[0] = WorkflowV1.Action(WorkflowV1.ALERT, 0, 0, 7, bytes32("Token received"), 7, bytes32(uint256(1)));
        require(
            keccak256(request.payload)
                == keccak256(
                    abi.encodeCall(IActionExecutorV1.execute, (address(0), id, child.configHash(), false, actions))
                )
        );

        VM.chainId(BASE);
        VM.recordLogs();
        LocalCallbackProxy(payable(PROXY)).deliver(executor, request.payload, address(child));
        logs = VM.getRecordedLogs();
        require(logs.length == 2 && logs[0].emitter == address(executor) && logs[1].emitter == address(executor));
        require(logs[0].topics[0] == keccak256("Alert(bytes32,uint32,bytes32,uint8,bytes32)"));
        require(logs[0].topics[1] == id && logs[0].topics[2] == bytes32(uint256(7)));
        require(logs[1].topics[0] == keccak256("ExecutionCompleted(bytes32,address,uint256)"));
        require(logs[1].topics[1] == id && logs[1].topics[2] == bytes32(uint256(uint160(address(child)))));
        require(abi.decode(logs[1].data, (uint256)) == 1 && executor.processed(id));
    }

    function testLifecycleIsOwnerOnlyAndResumesSameFilterWithoutReplaying() external {
        VM.expectRevert(Workflow.Unauthorized.selector);
        VM.prank(address(1));
        child.activate(address(executor));
        child.activate(address(executor));
        require(child.status() == WorkflowV1.Status.Active);
        VM.expectRevert(Workflow.InvalidStatus.selector);
        child.activate(address(1));

        IOmniSystem.LogRecord memory log = _recordTransfer(token);
        VM.prank(SYSTEM);
        child.react(log);
        VM.expectRevert(Workflow.Unauthorized.selector);
        VM.prank(address(1));
        child.pause();
        child.pause();
        require(child.status() == WorkflowV1.Status.Paused && system.subscription(address(child)) == 0);
        uint256 firstLogIndex = log.logIndex;
        ++log.logIndex;
        VM.prank(SYSTEM);
        child.react(log);
        require(child.requestedCount() == 1);
        VM.expectRevert(Workflow.Unauthorized.selector);
        VM.prank(address(1));
        child.resume();
        child.resume();
        require(child.executor() == address(executor) && system.subscription(address(child)) == _filter());

        VM.prank(SYSTEM);
        child.react(log);
        log.logIndex = firstLogIndex;
        VM.prank(SYSTEM);
        child.react(log);
        require(child.requestedCount() == 2);
    }

    function testOwnerCanRecoverNativeBalanceOnlyWhenWorkflowIsInactive() external {
        address owner = address(0xA11CE);
        VM.prank(owner);
        Workflow owned = Workflow(payable(factory.create(_config(address(token)))));
        VM.deal(address(owned), 1 ether);
        VM.expectRevert(Workflow.Unauthorized.selector);
        owned.withdrawNative(1 ether);
        uint256 previous = owner.balance;
        VM.prank(owner);
        owned.withdrawNative(0.25 ether);
        require(owner.balance == previous + 0.25 ether && address(owned).balance == 0.75 ether);
        require(owned.status() == WorkflowV1.Status.Pending);

        VM.prank(owner);
        owned.activate(address(executor));
        VM.expectRevert(Workflow.InvalidStatus.selector);
        VM.prank(owner);
        owned.withdrawNative(0.75 ether);
        VM.prank(owner);
        owned.pause();
        VM.expectRevert(Workflow.InvalidWithdrawal.selector);
        VM.prank(owner);
        owned.withdrawNative(0.75 ether + 1);
        VM.prank(owner);
        owned.withdrawNative(0.75 ether);
        require(owner.balance == previous + 1 ether && address(owned).balance == 0);
        require(owned.status() == WorkflowV1.Status.Paused && system.subscription(address(owned)) == 0);
        require(owned.executor() == address(executor) && owned.requestedCount() == 0);
    }

    function testRejectsUnauthorizedReactionsAndIgnoresUnmatchedLogs() external {
        child.activate(address(executor));
        IOmniSystem.LogRecord memory log = _recordTransfer(token);
        VM.expectRevert(Workflow.Unauthorized.selector);
        child.react(log);
        VM.expectRevert(Workflow.Unauthorized.selector);
        child.pay(0);
        log.chainId = 1;
        VM.prank(SYSTEM);
        child.react(log);
        log.chainId = BASE;
        log.contractAddress = address(1);
        VM.prank(SYSTEM);
        child.react(log);
        log.contractAddress = address(token);
        log.topic0 = 0;
        VM.prank(SYSTEM);
        child.react(log);
        log.topic0 = TRANSFER;
        log.opCode = 4;
        VM.prank(SYSTEM);
        child.react(log);
        log.opCode = 3;
        log.topic1 = uint256(1) << 160;
        VM.prank(SYSTEM);
        child.react(log);
        log.topic1 = 0;
        log.topic2 = uint256(uint160(address(1)));
        VM.prank(SYSTEM);
        child.react(log);
        log.topic2 = uint256(uint160(RECIPIENT));
        log.data = hex"0000";
        VM.prank(SYSTEM);
        child.react(log);
        require(child.requestedCount() == 0 && system.requester() == address(0));
    }

    function testSystemRequestRevertLeavesLogRetryable() external {
        child.activate(address(executor));
        IOmniSystem.LogRecord memory log = _recordTransfer(token);
        bytes4 failed = bytes4(keccak256("RequestFailed()"));
        VM.mockCallRevert(SYSTEM, abi.encodePacked(IOmniSystem.requestCallbackV_1_0.selector), abi.encodePacked(failed));
        VM.expectRevert(failed);
        VM.prank(SYSTEM);
        child.react(log);
        require(child.requestedCount() == 0 && child.lastRequestedAt() == 0);

        VM.clearMockedCalls();
        VM.prank(SYSTEM);
        child.react(log);
        require(child.requestedCount() == 1);
    }

    function _filter() private view returns (bytes32) {
        return keccak256(abi.encode(BASE, address(token), TRANSFER, IGNORE, uint256(uint160(RECIPIENT)), IGNORE));
    }
}

contract WorkflowRuntimeForkTest is WorkflowRuntimeTestBase {
    function testLasnaForkAcceptsProductionSubscriptionAndRequest() external {
        VM.skip(block.chainid != LASNA || SYSTEM.code.length == 0);
        VM.chainId(BASE);
        SmokeToken token = new SmokeToken();
        IOmniSystem.LogRecord memory log = _recordTransfer(token);
        VM.chainId(LASNA);

        WorkflowFactory factory = new WorkflowFactory();
        Workflow child = Workflow(payable(factory.create(_config(address(token)))));
        VM.recordLogs();
        child.activate(address(0xCAFE));
        Vm.Log[] memory logs = VM.getRecordedLogs();
        require(logs.length == 2 && logs[0].emitter == SYSTEM);
        require(logs[0].topics[0] == keccak256("Subscribe(address,uint256,address,uint256,uint256,uint256,uint256)"));
        require(logs[0].topics[1] == bytes32(uint256(uint160(address(child)))));
        require(child.status() == WorkflowV1.Status.Active && factory.workflowAt(address(this), 0) == address(child));

        IOmniForkSystem liveSystem = IOmniForkSystem(SYSTEM);
        VM.deal(address(this), 1 ether);
        liveSystem.depositTo{value: 0.06 ether}(address(child));
        require(liveSystem.reserves(address(child)) == 0.06 ether);
        VM.txGasPrice(100 gwei);
        VM.recordLogs();
        VM.prank(liveSystem.INJ_ADDR());
        liveSystem.trigger{gas: 900_000}(address(child), log);
        logs = VM.getRecordedLogs();
        require(logs.length >= 2 && logs[0].emitter == SYSTEM);
        require(logs[0].topics[0] == keccak256("CallbackRequest(uint256,address,address,uint8,bytes)"));
        require(logs[0].topics[2] == bytes32(uint256(uint160(address(child)))));
        require(logs[1].emitter == address(child) && logs[1].topics[0] == REACTION);
        require(logs[1].topics[1] == _executionId(child, log) && child.requestedCount() == 1);
        require(liveSystem.reserves(address(child)) < 0.06 ether);

        VM.recordLogs();
        child.pause();
        logs = VM.getRecordedLogs();
        require(logs.length == 2 && logs[0].emitter == SYSTEM);
        require(logs[0].topics[0] == keccak256("Unsubscribe(address,uint256,address,uint256,uint256,uint256,uint256)"));
    }

    function testLasnaForkReplaysObservedCron1000AndEndsWorkflow() external {
        VM.skip(block.chainid != LASNA || SYSTEM.code.length == 0);
        WorkflowV1.Config memory config = abi.decode(_config(address(1)), (WorkflowV1.Config));
        WorkflowV1.Instruction[] memory instructions = new WorkflowV1.Instruction[](3);
        instructions[0] = config.instructions[0];
        instructions[0].opcode = WorkflowV1.SCHEDULED;
        instructions[0].args = new bytes32[](3);
        instructions[0].args[0] = bytes32(block.timestamp);
        instructions[0].args[1] = bytes32(uint256(60));
        instructions[0].args[2] = bytes32(uint256(1000));
        instructions[1] = config.instructions[1];
        instructions[1].args[4] = bytes32(uint256(1)); // Tick block number port.
        instructions[2] = WorkflowV1.Instruction(1, WorkflowV1.PAUSE, new bytes32[](0));
        config.instructions = instructions;

        WorkflowFactory factory = new WorkflowFactory();
        Workflow child = Workflow(payable(factory.create(abi.encode(config))));
        child.activate(address(0xCAFE));
        IOmniForkSystem liveSystem = IOmniForkSystem(SYSTEM);
        VM.deal(address(this), 1 ether);
        liveSystem.depositTo{value: 0.06 ether}(address(child));

        // Record delivered in native transaction 0x202bdb5f0e645ee7e4f40dd87d15d26060f526eb7c466f819b7d9da39ff6f69b.
        IOmniSystem.LogRecord memory log = IOmniSystem.LogRecord({
            chainId: LASNA,
            contractAddress: 0x0000000000000000000000000000000000fffFfF,
            topic0: uint256(keccak256("Cron1000(uint256)")),
            topic1: 9_526_000,
            topic2: 0,
            topic3: 0,
            data: "",
            blockNumber: 9_526_000,
            opCode: 2,
            blockHash: 0xe81601f3376d773ddb1fc077380e0752f53d1db6a03e0a2a9a3a1294c055af92,
            txHash: 0xdf5e1da47eba23cc63cec154f2ae709efd6e694a6eb05a3cdb9c3302464872c0,
            logIndex: 3
        });

        VM.txGasPrice(100 gwei);
        VM.recordLogs();
        VM.prank(liveSystem.INJ_ADDR());
        liveSystem.trigger{gas: 900_000}(address(child), log);
        Vm.Log[] memory logs = VM.getRecordedLogs();
        bytes32 unsubscribe = keccak256("Unsubscribe(address,uint256,address,uint256,uint256,uint256,uint256)");
        bytes32 request = keccak256("CallbackRequest(uint256,address,address,uint8,bytes)");
        bytes32 id = keccak256(abi.encode(LASNA, address(child), LASNA, bytes32(log.txHash), log.logIndex));
        require(logs[0].emitter == SYSTEM && logs[0].topics[0] == unsubscribe);
        require(logs[2].emitter == SYSTEM && logs[2].topics[0] == request);
        require(logs[3].emitter == address(child) && logs[3].topics[0] == REACTION && logs[3].topics[1] == id);
        require(child.status() == WorkflowV1.Status.Ended && child.requestedCount() == 1);
        require(liveSystem.reserves(address(child)) < 0.06 ether);
    }

    function testBaseForkDeliversProductionAlertAndBillsRecipient() external {
        VM.skip(block.chainid != BASE || PROXY.code.length == 0);
        // Relay that delivered the first P0 Base Sepolia callback at block 64912668.
        address relay = 0xF9F61C1D3325e2d4aBb55dd9e0Db84F7A0D914B0;
        address lasnaChild = address(0x1234);
        bytes32 hash = keccak256(_config(address(0x1111)));
        bytes32 id = keccak256(abi.encode(LASNA, lasnaChild, BASE, bytes32(uint256(89)), uint256(6)));
        VM.deal(address(this), 1 ether);
        ActionExecutor executor = new ActionExecutor{value: 0.0001 ether}(
            address(this), lasnaChild, hash, false, new WorkflowV1.Policy[](0), address(0)
        );
        WorkflowV1.Action[] memory actions = new WorkflowV1.Action[](1);
        actions[0] = WorkflowV1.Action(WorkflowV1.ALERT, 0, 0, 7, bytes32("Token received"), 7, bytes32(uint256(1)));
        bytes memory relayPayload = abi.encodeCall(IActionExecutorV1.execute, (lasnaChild, id, hash, false, actions));
        IOmniSystem.CallbackConfig memory config =
            IOmniSystem.CallbackConfig(BASE, address(executor), 300_000, relayPayload);
        VM.txGasPrice(6 gwei / 1000);
        VM.recordLogs();
        VM.prank(relay);
        IBaseCallbackFork(PROXY).deliverCallback{gas: 300_000}(0, abi.encode(config));
        Vm.Log[] memory logs = VM.getRecordedLogs();
        require(logs.length >= 2 && logs[0].emitter == address(executor));
        require(logs[0].topics[0] == keccak256("Alert(bytes32,uint32,bytes32,uint8,bytes32)"));
        require(logs[0].topics[1] == id && executor.processed(id));
        require(address(executor).balance < 0.0001 ether);
    }
}
