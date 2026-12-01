// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.29;

import {IOmniSystem} from "../src/omni/IOmniSystem.sol";
import {ActionExecutor} from "../src/workflow/ActionExecutor.sol";
import {ExactToken} from "../src/workflow/ExactToken.sol";
import {Workflow} from "../src/workflow/Workflow.sol";
import {WorkflowConfig} from "../src/workflow/WorkflowConfig.sol";
import {WorkflowFactory} from "../src/workflow/WorkflowFactory.sol";
import {IActionExecutorV1, WorkflowV1} from "../src/workflow/WorkflowV1.sol";
import {LocalCallbackProxy} from "./ActionExecutor.t.sol";
import {IOmniForkSystem, LocalSystem, Vm} from "./OmniSpike.t.sol";
import {IBaseCallbackFork, WorkflowRuntimeTestBase} from "./WorkflowRuntime.t.sol";

contract TransferTestToken {
    event Transfer(address indexed from, address indexed to, uint256 amount);

    enum Mode {
        Normal,
        NoReturn,
        FalseReturn,
        NoMove,
        Fee,
        Rebase,
        StickyAllowance
    }

    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;
    Mode private mode;
    address private hook;
    bytes private hookData;
    bytes4 public hookRevert;

    function mint(address account, uint256 amount) external {
        balanceOf[account] += amount;
    }

    function setMode(Mode mode_) external {
        mode = mode_;
    }

    function setHook(address hook_, bytes calldata data_) external {
        hook = hook_;
        hookData = data_;
    }

    function approve(address spender, uint256 amount) external {
        if (mode != Mode.StickyAllowance || amount != 0) allowance[msg.sender][spender] = amount;
    }

    function transfer(address to, uint256 amount) external returns (bool) {
        return _move(msg.sender, to, amount);
    }

    function transferFrom(address from, address to, uint256 amount) external returns (bool) {
        if (mode == Mode.StickyAllowance) require(allowance[from][msg.sender] >= amount);
        else allowance[from][msg.sender] -= amount;
        return _move(from, to, amount);
    }

    function _move(address from, address to, uint256 amount) private returns (bool) {
        if (mode == Mode.NoMove) return true;
        balanceOf[from] -= mode == Mode.Rebase ? amount - 1 : amount;
        uint256 credited = mode == Mode.Fee ? amount - 1 : amount;
        balanceOf[to] += credited;
        emit Transfer(from, to, credited);
        if (hook != address(0)) {
            (bool ok, bytes memory reason) = hook.call(hookData);
            require(!ok);
            hookRevert = bytes4(reason);
        }
        if (mode == Mode.NoReturn) {
            assembly ("memory-safe") {
                return(0, 0)
            }
        }
        return mode != Mode.FalseReturn;
    }
}

contract WorkflowTransferTest is WorkflowRuntimeTestBase {
    address private constant OWNER = address(0x1111);
    address private constant CHILD = address(0x1234);
    address private constant TARGET = address(0x3333);
    bytes32 private constant CONFIG_HASH = keccak256("transfer config");
    bytes32 private constant ID = keccak256("execution");
    uint8 private constant ALLOWANCE = 1;
    uint8 private constant PREFUNDED = 2;
    TransferTestToken private token;

    function setUp() external {
        VM.chainId(BASE);
        VM.etch(PROXY, address(new LocalCallbackProxy()).code);
        token = new TransferTestToken();
    }

    function testAggregatesPerPolicyAcrossActionsAndEnforcesLifetimeBudget() external {
        ActionExecutor executor = _executor(ALLOWANCE, false);
        _approve(executor, 100);
        WorkflowV1.Action[] memory actions = new WorkflowV1.Action[](2);
        actions[0] = _action(0, 6);
        actions[1] = _action(0, 5);
        VM.expectRevert(ActionExecutor.BudgetExceeded.selector);
        _deliver(executor, ID, actions);
        require(executor.remainingBudget(0) == 15 && token.balanceOf(TARGET) == 0 && !executor.processed(ID));

        actions[1].amount = 4;
        _deliver(executor, ID, actions);
        require(executor.processed(ID) && executor.remainingBudget(0) == 5 && token.balanceOf(TARGET) == 10);
        bytes32 nextId = keccak256("second run");
        VM.expectRevert(ActionExecutor.BudgetExceeded.selector);
        _deliver(executor, nextId, actions);
        require(executor.remainingBudget(0) == 5 && token.balanceOf(TARGET) == 10 && !executor.processed(nextId));

        actions[0].amount = 2;
        actions[1].amount = 3;
        _deliver(executor, nextId, actions);
        require(executor.remainingBudget(0) == 0 && token.balanceOf(OWNER) == 85 && token.balanceOf(TARGET) == 15);
        require(token.allowance(OWNER, address(executor)) == 85);
    }

    function testInsufficientFundsRollBackAnEarlierTransferAndOneShot() external {
        WorkflowV1.Policy[] memory policies = new WorkflowV1.Policy[](2);
        policies[0] = _policy(address(token), TARGET, ALLOWANCE);
        policies[1] = _policy(address(token), address(0x4444), PREFUNDED);
        ActionExecutor executor = new ActionExecutor(OWNER, CHILD, CONFIG_HASH, true, policies, address(0));
        WorkflowV1.Action[] memory actions = new WorkflowV1.Action[](2);
        actions[0] = _action(0, 6);
        actions[1] = _action(1, 10);

        _approve(executor, 5);
        VM.expectRevert(ExactToken.TokenCallFailed.selector);
        _deliverWithFlag(executor, ID, true, actions);
        require(!executor.processed(ID) && token.balanceOf(TARGET) == 0);

        VM.prank(OWNER);
        token.approve(address(executor), 6);
        token.mint(address(executor), 9);
        VM.expectRevert(ExactToken.TokenCallFailed.selector);
        _deliverWithFlag(executor, ID, true, actions);
        require(executor.remainingBudget(0) == 15 && executor.remainingBudget(1) == 15 && !executor.processed(ID));
        require(token.allowance(OWNER, address(executor)) == 6 && token.balanceOf(TARGET) == 0);

        token.mint(address(executor), 1);
        _deliverWithFlag(executor, ID, true, actions);
        require(executor.processed(ID) && executor.remainingBudget(0) == 9 && executor.remainingBudget(1) == 5);
        require(token.balanceOf(TARGET) == 6 && token.balanceOf(address(0x4444)) == 10);
    }

    function testPrefundingIsIsolatedAndWithdrawalRemainsAvailableWhenDisabled() external {
        ActionExecutor a = _executor(PREFUNDED, false);
        ActionExecutor b = _executor(PREFUNDED, false);
        token.mint(address(a), 10);
        token.mint(address(b), 10);
        VM.deal(address(a), 1 ether);
        _deliver(a, ID, _singleAction(0, 4));
        require(token.balanceOf(address(a)) == 6 && token.balanceOf(address(b)) == 10);
        VM.expectRevert(ActionExecutor.Unauthorized.selector);
        a.withdrawToken(address(token), 6);
        VM.prank(OWNER);
        a.setEnabled(false);
        VM.prank(OWNER);
        a.withdrawToken(address(token), 6);
        require(token.balanceOf(OWNER) == 6 && token.balanceOf(TARGET) == 4 && token.balanceOf(address(a)) == 0);
        require(address(a).balance == 1 ether && a.remainingBudget(0) == 11 && b.remainingBudget(0) == 15);
    }

    function testNativeWithdrawalRequiresDisabledExecutorAndPreservesTokenAndReplayState() external {
        ActionExecutor executor = _executor(PREFUNDED, false);
        token.mint(address(executor), 10);
        VM.deal(address(executor), 1 ether);
        _deliver(executor, ID, _singleAction(0, 4));

        VM.expectRevert(ActionExecutor.ExecutorEnabled.selector);
        VM.prank(OWNER);
        executor.withdrawNative(1 ether);
        VM.prank(OWNER);
        executor.setEnabled(false);
        VM.expectRevert(ActionExecutor.Unauthorized.selector);
        executor.withdrawNative(1 ether);
        VM.expectRevert(ActionExecutor.InvalidWithdrawal.selector);
        VM.prank(OWNER);
        executor.withdrawNative(1 ether + 1);
        VM.expectRevert(ActionExecutor.InvalidWithdrawal.selector);
        VM.prank(OWNER);
        executor.withdrawNative(0);
        uint256 previous = OWNER.balance;
        VM.prank(OWNER);
        executor.withdrawNative(1 ether);

        require(OWNER.balance == previous + 1 ether && address(executor).balance == 0);
        require(!executor.enabled() && executor.processed(ID) && executor.remainingBudget(0) == 11);
        require(token.balanceOf(address(executor)) == 6 && token.balanceOf(TARGET) == 4);
    }

    function testRejectsAllowanceSelfTransferInExecutorAndFactoryButAllowsPrefundedPayout() external {
        WorkflowV1.Config memory config = _configWithTransfer(false);
        config.policies[0].target = address(this);
        config.policies[0].funding = ALLOWANCE;
        VM.expectRevert(ActionExecutor.InvalidPolicy.selector);
        new ActionExecutor(address(this), CHILD, CONFIG_HASH, false, config.policies, address(0));

        VM.chainId(LASNA);
        WorkflowFactory factory = new WorkflowFactory();
        _reject(factory, config);
        require(factory.workflowCount(address(this)) == 0);
        config.policies[0].funding = PREFUNDED;
        Workflow workflow = Workflow(payable(factory.create(abi.encode(config))));

        VM.chainId(BASE);
        ActionExecutor executor = new ActionExecutor(
            address(this), address(workflow), workflow.configHash(), false, config.policies, address(0)
        );
        require(executor.owner() == address(this) && executor.policyHash() == workflow.policyHash());
    }

    function testRejectsFalseOrInexactTransfersAndAcceptsExactNoReturnToken() external {
        ActionExecutor executor = _executor(PREFUNDED, false);
        token.mint(address(executor), 10);
        WorkflowV1.Action[] memory actions = _singleAction(0, 5);
        token.setMode(TransferTestToken.Mode.FalseReturn);
        VM.expectRevert(ExactToken.TokenCallFailed.selector);
        _deliver(executor, ID, actions);
        for (
            uint256 mode = uint256(TransferTestToken.Mode.NoMove);
            mode <= uint256(TransferTestToken.Mode.Rebase);
            ++mode
        ) {
            token.setMode(TransferTestToken.Mode(mode));
            VM.expectRevert(ExactToken.InexactTransfer.selector);
            _deliver(executor, ID, actions);
            require(!executor.processed(ID) && executor.remainingBudget(0) == 15);
            require(token.balanceOf(address(executor)) == 10 && token.balanceOf(TARGET) == 0);
        }

        token.setMode(TransferTestToken.Mode.NoReturn);
        _deliver(executor, ID, actions);
        require(executor.processed(ID) && token.balanceOf(TARGET) == 5);
    }

    function testNestedCallbackDuringTransferCannotUseASecondExecutionId() external {
        ActionExecutor executor = _executor(PREFUNDED, false);
        token.mint(address(executor), 10);
        bytes32 otherId = keccak256("nested call");
        bytes memory nested = _request(otherId, false, _singleAction(0, 1));
        token.setHook(PROXY, abi.encodeCall(LocalCallbackProxy.deliver, (executor, nested, CHILD)));
        _deliver(executor, ID, _singleAction(0, 4));
        require(token.hookRevert() == ActionExecutor.ReentrantCall.selector);
        require(executor.processed(ID) && !executor.processed(otherId) && token.balanceOf(TARGET) == 4);
        require(executor.remainingBudget(0) == 11);
    }

    function testRejectsUnsupportedPolicyAndMalformedSpendActions() external {
        WorkflowV1.Policy[] memory policies = new WorkflowV1.Policy[](1);
        policies[0] = _policy(address(token), TARGET, 3);
        VM.expectRevert(ActionExecutor.InvalidPolicy.selector);
        new ActionExecutor(OWNER, CHILD, CONFIG_HASH, false, policies, address(0));
        policies[0].funding = PREFUNDED;
        policies[0].kind = 3;
        VM.expectRevert(ActionExecutor.InvalidPolicy.selector);
        new ActionExecutor(OWNER, CHILD, CONFIG_HASH, false, policies, address(0));

        ActionExecutor executor = _executor(PREFUNDED, false);
        VM.expectRevert(ActionExecutor.InvalidPolicy.selector);
        executor.remainingBudget(1);
        WorkflowV1.Action[] memory actions = _singleAction(1, 1);
        VM.expectRevert(ActionExecutor.InvalidActions.selector);
        _deliver(executor, ID, actions);
        actions[0] = _action(0, 0);
        VM.expectRevert(ActionExecutor.InvalidActions.selector);
        _deliver(executor, ID, actions);
        actions[0].amount = 1;
        actions[0].message = "unexpected";
        VM.expectRevert(ActionExecutor.InvalidActions.selector);
        _deliver(executor, ID, actions);
        require(!executor.processed(ID) && executor.remainingBudget(0) == 15);
    }

    function testOriginAmountDrivesAuthenticatedTransferAndZeroOmitsOnlySpend() external {
        WorkflowV1.Config memory config = _configWithTransfer(true);
        bytes memory encoded = abi.encode(config);
        Workflow child = _create(encoded);
        VM.chainId(BASE);
        ActionExecutor executor =
            new ActionExecutor(address(this), address(child), child.configHash(), false, config.policies, address(0));
        token.mint(address(executor), 11);
        require(
            executor.policyHash() == child.policyHash() && child.policyHash() == keccak256(abi.encode(config.policies))
        );
        require(keccak256(child.config()) == keccak256(encoded));
        VM.chainId(LASNA);
        child.activate(address(executor));

        IOmniSystem.LogRecord memory log = _log(7);
        _react(child, log);
        _deliverReaction(child, executor, log, 2);
        require(token.balanceOf(TARGET) == 7 && executor.remainingBudget(0) == 8);

        log.txHash++;
        log.data = abi.encode(uint256(0));
        _react(child, log);
        _deliverReaction(child, executor, log, 1);
        require(child.requestedCount() == 2 && token.balanceOf(TARGET) == 7 && executor.remainingBudget(0) == 8);
    }

    function testZeroOnlySpendRequestsNothingAndTerminalPauseStillEnds() external {
        WorkflowV1.Config memory config = _configWithTransfer(false);
        Workflow child = _create(abi.encode(config));
        child.activate(address(0xCAFE));
        IOmniSystem.LogRecord memory log = _log(0);
        _react(child, log);
        require(child.requestedCount() == 0 && child.status() == WorkflowV1.Status.Active);
        require(LocalSystem(SYSTEM).requester() == address(0));

        WorkflowV1.Instruction[] memory steps = new WorkflowV1.Instruction[](3);
        steps[0] = config.instructions[0];
        steps[1] = config.instructions[1];
        steps[2] = WorkflowV1.Instruction(222, WorkflowV1.PAUSE, new bytes32[](0));
        config.instructions = steps;
        child = Workflow(payable(new WorkflowFactory().create(abi.encode(config))));
        child.activate(address(0xCAFE));
        _react(child, log);
        require(child.requestedCount() == 0 && child.status() == WorkflowV1.Status.Ended);
        require(LocalSystem(SYSTEM).requester() == address(0) && LocalSystem(SYSTEM).subscription(address(child)) == 0);
    }

    function testAutomaticDonationSkipsBelowMinimumAndAcceptsEquality() external {
        Workflow child = _create(abi.encode(_donationConfig(5)));
        child.activate(address(0xCAFE));
        IOmniSystem.LogRecord memory log = _log(4); // Would donate one unit without the minimum.
        log.topic2 = uint256(uint160(address(this)));
        _react(child, log);
        require(child.requestedCount() == 0);

        log.logIndex++;
        log.data = abi.encode(uint256(5));
        _react(child, log);
        require(child.requestedCount() == 1);
    }

    function testAutomaticDonationRoundsDownAndRespectsAllowanceAndCap() external {
        WorkflowV1.Config memory config = _donationConfig(1);
        Workflow child = _create(abi.encode(config));
        VM.chainId(BASE);
        ActionExecutor executor =
            new ActionExecutor(address(this), address(child), child.configHash(), false, config.policies, address(0));
        token.mint(address(this), 100);
        VM.chainId(LASNA);
        child.activate(address(executor));

        IOmniSystem.LogRecord memory log = _log(1); // Meets the minimum, but 25% rounds to zero.
        log.topic2 = uint256(uint160(address(this)));
        _react(child, log);
        require(child.requestedCount() == 0);

        log.logIndex++;
        log.data = abi.encode(uint256(7)); // 25% rounds down to one base unit.
        _react(child, log);
        require(child.requestedCount() == 1);
        bytes memory payload = LocalSystem(SYSTEM).lastRequest().payload;
        VM.chainId(BASE);
        VM.expectRevert(ExactToken.TokenCallFailed.selector);
        LocalCallbackProxy(payable(PROXY)).deliver(executor, payload, address(child));
        require(token.balanceOf(TARGET) == 0 && !executor.processed(_executionId(child, log)));

        token.approve(address(executor), 15);
        LocalCallbackProxy(payable(PROXY)).deliver(executor, payload, address(child));
        require(token.balanceOf(TARGET) == 1 && executor.processed(_executionId(child, log)));

        VM.chainId(LASNA);
        log.logIndex++;
        log.data = abi.encode(uint256(44)); // Rounds to 11, above the 10-unit cap.
        _react(child, log);
        require(child.requestedCount() == 2);
        payload = LocalSystem(SYSTEM).lastRequest().payload;
        VM.chainId(BASE);
        VM.expectRevert(ActionExecutor.BudgetExceeded.selector);
        LocalCallbackProxy(payable(PROXY)).deliver(executor, payload, address(child));
        require(token.balanceOf(TARGET) == 1 && !executor.processed(_executionId(child, log)));
        require(token.allowance(address(this), address(executor)) == 14 && executor.remainingBudget(0) == 14);
    }

    function _donationConfig(uint256 minimumReceipt) private view returns (WorkflowV1.Config memory config) {
        config = _configWithTransfer(false);
        config.policies[0].funding = ALLOWANCE;
        config.instructions = new WorkflowV1.Instruction[](6);
        uint256[6] memory receipt = [uint256(1), 2, 0, 0, 0, 0];
        uint256[6] memory comparison = [uint256(1), 3, 0, 0, 0, 0];
        uint256[6] memory donation = [uint256(1), 5, 0, 0, 0, 0];
        uint256[6] memory minimum = [uint256(0), 7, minimumReceipt, BASE, uint256(uint160(address(token))), 6];
        uint256[6] memory percentage = [uint256(0), 6, 2500, 0, 0, 0];
        config.instructions[0] =
            _instruction(1, WorkflowV1.TOKEN_RECEIVED, abi.encode(BASE, address(token), uint256(6), address(this)));
        config.instructions[1] = _instruction(2, WorkflowV1.GET_EVENT_DATA, abi.encode(uint256(2)));
        config.instructions[2] = _instruction(3, WorkflowV1.COMPARE, abi.encode(uint256(3), receipt, minimum));
        config.instructions[3] = _instruction(4, WorkflowV1.IF, abi.encode(comparison, uint256(2), uint256(0)));
        config.instructions[4] = _instruction(5, WorkflowV1.CALCULATE, abi.encode(uint256(4), receipt, percentage));
        config.instructions[5] = _instruction(6, WorkflowV1.TRANSFER, abi.encode(uint256(0), donation));
    }

    function testRevenueSplitterPreservesOddAmountAndRollsBackEitherFailedShare() external {
        WorkflowV1.Config memory config = _splitterConfig(5000);
        (Workflow child, ActionExecutor executor) = _activateSplitter(config);
        address second = config.policies[1].target;
        IOmniSystem.LogRecord memory log = _log(7);
        log.topic2 = uint256(uint160(address(this)));
        _react(child, log);
        require(child.requestedCount() == 1);
        bytes memory payload = LocalSystem(SYSTEM).lastRequest().payload;
        bytes32 id = _executionId(child, log);
        VM.chainId(BASE);
        LocalCallbackProxy proxy = LocalCallbackProxy(payable(PROXY));

        for (uint256 available = 2; available <= 3; ++available) {
            // Two units fail the first share. Three units cover the first share and fail the second.
            token.approve(address(executor), available);
            VM.expectRevert(ExactToken.TokenCallFailed.selector);
            proxy.deliver(executor, payload, address(child));
            require(!executor.processed(id) && token.balanceOf(TARGET) == 0 && token.balanceOf(second) == 0);
            require(
                token.balanceOf(address(this)) == 100 && token.allowance(address(this), address(executor)) == available
            );
            require(executor.remainingBudget(0) == 15 && executor.remainingBudget(1) == 15);
        }

        token.approve(address(executor), 7);
        proxy.deliver(executor, payload, address(child));
        require(executor.processed(id) && token.balanceOf(TARGET) == 3 && token.balanceOf(second) == 4);
        require(token.balanceOf(address(this)) == 93 && token.allowance(address(this), address(executor)) == 0);
        require(executor.remainingBudget(0) == 12 && executor.remainingBudget(1) == 11);
    }

    function testRevenueSplitterOmitsEitherZeroShare() external {
        _checkZeroShare(5000, 0);
        _checkZeroShare(10_000, 1);
    }

    function _checkZeroShare(uint256 firstShareBasisPoints, uint256 skipped) private {
        WorkflowV1.Config memory config = _splitterConfig(firstShareBasisPoints);
        (Workflow child, ActionExecutor executor) = _activateSplitter(config);
        uint256 paid = 1 - skipped;
        address target = config.policies[paid].target;
        address skippedTarget = config.policies[skipped].target;
        uint256 beforePayment = token.balanceOf(target);
        uint256 beforeSkipped = token.balanceOf(skippedTarget);
        IOmniSystem.LogRecord memory log = _log(1);
        log.topic2 = uint256(uint160(address(this)));
        _react(child, log);
        require(child.requestedCount() == 1);
        bytes memory payload = LocalSystem(SYSTEM).lastRequest().payload;
        VM.chainId(BASE);
        token.approve(address(executor), 1);
        LocalCallbackProxy(payable(PROXY)).deliver(executor, payload, address(child));
        require(executor.processed(_executionId(child, log)));
        require(token.balanceOf(target) == beforePayment + 1 && token.balanceOf(skippedTarget) == beforeSkipped);
        require(executor.remainingBudget(paid) == 14 && executor.remainingBudget(skipped) == 15);
    }

    function _activateSplitter(WorkflowV1.Config memory config)
        private
        returns (Workflow child, ActionExecutor executor)
    {
        child = _create(abi.encode(config));
        VM.chainId(BASE);
        executor =
            new ActionExecutor(address(this), address(child), child.configHash(), false, config.policies, address(0));
        token.mint(address(this), 100);
        VM.chainId(LASNA);
        child.activate(address(executor));
    }

    function _splitterConfig(uint256 firstShareBasisPoints) private view returns (WorkflowV1.Config memory config) {
        config = _configWithTransfer(false);
        config.policies = new WorkflowV1.Policy[](2);
        config.policies[0] = _policy(address(token), TARGET, ALLOWANCE);
        config.policies[1] = _policy(address(token), address(0x4444), ALLOWANCE);
        config.instructions = new WorkflowV1.Instruction[](7);
        uint256[6] memory receipt = [uint256(1), 2, 0, 0, 0, 0];
        uint256[6] memory total = [uint256(1), 3, 0, 0, 0, 0];
        uint256[6] memory first = [uint256(1), 4, 0, 0, 0, 0];
        uint256[6] memory second = [uint256(1), 6, 0, 0, 0, 0];
        uint256[6] memory percentage = [uint256(0), 6, firstShareBasisPoints, 0, 0, 0];
        config.instructions[0] =
            _instruction(1, WorkflowV1.TOKEN_RECEIVED, abi.encode(BASE, address(token), uint256(6), address(this)));
        config.instructions[1] = _instruction(2, WorkflowV1.GET_EVENT_DATA, abi.encode(uint256(2)));
        config.instructions[2] =
            _instruction(3, WorkflowV1.SET_VARIABLE, abi.encode(bytes32("Total received"), receipt));
        config.instructions[3] = _instruction(4, WorkflowV1.CALCULATE, abi.encode(uint256(4), total, percentage));
        config.instructions[4] = _instruction(5, WorkflowV1.TRANSFER, abi.encode(uint256(0), first));
        config.instructions[5] = _instruction(6, WorkflowV1.CALCULATE, abi.encode(uint256(1), total, first));
        config.instructions[6] = _instruction(7, WorkflowV1.TRANSFER, abi.encode(uint256(1), second));
    }

    function _instruction(uint16 id, uint8 opcode, bytes memory words)
        private
        pure
        returns (WorkflowV1.Instruction memory)
    {
        return WorkflowV1.Instruction(
            id, opcode, abi.decode(bytes.concat(abi.encode(32, words.length / 32), words), (bytes32[]))
        );
    }

    function testDecoderRejectsWrongAssetChainTokenOrDecimalsAndUnusedPolicies() external {
        VM.chainId(LASNA);
        WorkflowFactory factory = new WorkflowFactory();
        WorkflowV1.Config memory config = _configWithTransfer(false);
        config.destinationChainId = 1_301;
        _reject(factory, config);
        config.destinationChainId = uint64(BASE);
        config.policies[0].token = address(99);
        _reject(factory, config);
        config.policies[0].token = address(token);
        config.policies[0].decimals = 7;
        _reject(factory, config);
        config.policies[0].decimals = 6;
        config.policies[0].maxPerRun = 16;
        _reject(factory, config);
        config.policies[0].maxPerRun = 10;
        config.instructions[1].args[0] = bytes32(uint256(1));
        _reject(factory, config);
        config.instructions[1] = abi.decode(_config(address(token)), (WorkflowV1.Config)).instructions[1];
        _reject(factory, config);
    }

    function _deliverReaction(Workflow child, ActionExecutor executor, IOmniSystem.LogRecord memory log, uint256 count)
        private
    {
        IOmniSystem.CallbackConfig memory request = LocalSystem(SYSTEM).lastRequest();
        require(request.gasLimit == (count == 2 ? 500_000 : 300_000));
        bytes32 id = _executionId(child, log);
        VM.chainId(BASE);
        VM.recordLogs();
        LocalCallbackProxy(payable(PROXY)).deliver(executor, request.payload, address(child));
        require(executor.processed(id));
        Vm.Log[] memory logs = VM.getRecordedLogs();
        require(logs.length == count + 1);
        if (count == 2) {
            require(logs[0].emitter == address(token) && logs[0].topics[0] == bytes32(TRANSFER));
            require(logs[0].topics[1] == bytes32(uint256(uint160(address(executor)))));
            require(logs[0].topics[2] == bytes32(uint256(uint160(TARGET))));
            require(abi.decode(logs[0].data, (uint256)) == abi.decode(log.data, (uint256)));
        }
        Vm.Log memory outcome = logs[count];
        require(outcome.emitter == address(executor));
        require(
            outcome.topics[0] == keccak256("ExecutionCompleted(bytes32,address,uint256)") && outcome.topics[1] == id
        );
        require(abi.decode(outcome.data, (uint256)) == count);
        VM.chainId(LASNA);
    }

    function _configWithTransfer(bool alert) private view returns (WorkflowV1.Config memory config) {
        config = abi.decode(_config(address(token)), (WorkflowV1.Config));
        WorkflowV1.Instruction[] memory steps = new WorkflowV1.Instruction[](alert ? 3 : 2);
        steps[0] = config.instructions[0];
        bytes32[] memory args = new bytes32[](7);
        args[1] = bytes32(uint256(1)); // output reference
        args[2] = bytes32(uint256(steps[0].id));
        args[3] = bytes32(uint256(2)); // trigger amount
        steps[1] = WorkflowV1.Instruction(111, WorkflowV1.TRANSFER, args);
        if (alert) steps[2] = config.instructions[1];
        config.instructions = steps;
        config.policies = new WorkflowV1.Policy[](1);
        config.policies[0] = _policy(address(token), TARGET, PREFUNDED);
    }

    function _reject(WorkflowFactory factory, WorkflowV1.Config memory config) private {
        VM.expectRevert(WorkflowConfig.InvalidConfig.selector);
        factory.create(abi.encode(config));
    }

    function _create(bytes memory encoded) private returns (Workflow child) {
        VM.chainId(LASNA);
        VM.etch(SYSTEM, address(new LocalSystem()).code);
        child = Workflow(payable(new WorkflowFactory().create(encoded)));
    }

    function _react(Workflow child, IOmniSystem.LogRecord memory log) private {
        VM.prank(SYSTEM);
        child.react(log);
    }

    function _log(uint256 amount) private view returns (IOmniSystem.LogRecord memory log) {
        log.chainId = BASE;
        log.contractAddress = address(token);
        log.topic0 = TRANSFER;
        log.topic2 = uint256(uint160(RECIPIENT));
        log.opCode = 3;
        log.txHash = 1;
        log.data = abi.encode(amount);
    }

    function _approve(ActionExecutor executor, uint256 allowance) private {
        token.mint(OWNER, 100);
        VM.prank(OWNER);
        token.approve(address(executor), allowance);
    }

    function _executor(uint8 funding, bool oneShot) private returns (ActionExecutor) {
        WorkflowV1.Policy[] memory policies = new WorkflowV1.Policy[](1);
        policies[0] = _policy(address(token), TARGET, funding);
        return new ActionExecutor(OWNER, CHILD, CONFIG_HASH, oneShot, policies, address(0));
    }

    function _policy(address asset, address target, uint8 funding) private pure returns (WorkflowV1.Policy memory) {
        return WorkflowV1.Policy(1, funding, asset, 6, target, 10, 15);
    }

    function _action(uint8 policy, uint256 amount) private pure returns (WorkflowV1.Action memory) {
        return WorkflowV1.Action(WorkflowV1.TRANSFER, policy, amount, 0, 0, 0, 0);
    }

    function _singleAction(uint8 policy, uint256 amount) private pure returns (WorkflowV1.Action[] memory actions) {
        actions = new WorkflowV1.Action[](1);
        actions[0] = _action(policy, amount);
    }

    function _request(bytes32 id, bool oneShot, WorkflowV1.Action[] memory actions)
        private
        pure
        returns (bytes memory)
    {
        return abi.encodeCall(IActionExecutorV1.execute, (address(0), id, CONFIG_HASH, oneShot, actions));
    }

    function _deliver(ActionExecutor executor, bytes32 id, WorkflowV1.Action[] memory actions) private {
        _deliverWithFlag(executor, id, false, actions);
    }

    function _deliverWithFlag(ActionExecutor executor, bytes32 id, bool oneShot, WorkflowV1.Action[] memory actions)
        private
    {
        LocalCallbackProxy(payable(PROXY)).deliver(executor, _request(id, oneShot, actions), CHILD);
    }
}

contract WorkflowTransferForkTest is WorkflowRuntimeTestBase {
    address private constant CHILD = address(0x1234);
    address private constant TARGET = address(0x3333);
    bytes32 private constant CONFIG_HASH = keccak256("four distinct transfers");
    bytes32 private constant ID = keccak256("execution");
    ActionExecutor private executor;
    TransferTestToken[4] private tokens;

    function setUp() external {
        if (block.chainid != BASE || PROXY.code.length == 0) return;
        WorkflowV1.Policy[] memory policies = new WorkflowV1.Policy[](4);
        for (uint256 i; i < policies.length; ++i) {
            tokens[i] = new TransferTestToken();
            policies[i] = WorkflowV1.Policy(1, 1, address(tokens[i]), 6, TARGET, 10, 15);
        }
        VM.deal(address(this), 1 ether);
        executor =
            new ActionExecutor{value: 0.0001 ether}(address(this), CHILD, CONFIG_HASH, true, policies, address(0));
        for (uint256 i; i < policies.length; ++i) {
            tokens[i].mint(address(this), 11);
            tokens[i].approve(address(executor), 11);
        }
    }

    function testLasnaForkQueuesTransferToUnichainWithSpendGasLimit() external {
        _queueSpendToUnichain(WorkflowV1.TRANSFER, 1);
    }

    function testLasnaForkQueuesDepositToUnichainWithSpendGasLimit() external {
        _queueSpendToUnichain(WorkflowV1.DEPOSIT, 2);
    }

    function _queueSpendToUnichain(uint8 action, uint8 kind) private {
        VM.skip(block.chainid != LASNA || SYSTEM.code.length == 0);
        address originToken = address(0x1111);
        WorkflowV1.Config memory config = abi.decode(_config(originToken), (WorkflowV1.Config));
        config.destinationChainId = 1_301;
        config.policies = new WorkflowV1.Policy[](1);
        config.policies[0] = WorkflowV1.Policy(kind, 2, address(0x2222), 6, TARGET, 10, 15);
        bytes32[] memory args = new bytes32[](7);
        args[2] = bytes32(uint256(7));
        args[3] = bytes32(uint256(2));
        args[4] = bytes32(uint256(config.destinationChainId));
        args[5] = bytes32(uint256(uint160(config.policies[0].token)));
        args[6] = bytes32(uint256(config.policies[0].decimals));
        config.instructions[1] = WorkflowV1.Instruction(101, action, args);
        Workflow child = Workflow(payable(new WorkflowFactory().create(abi.encode(config))));
        child.activate(address(0xCAFE));

        VM.deal(address(this), 1 ether);
        IOmniForkSystem system = IOmniForkSystem(SYSTEM);
        system.depositTo{value: 0.2 ether}(address(child));
        IOmniSystem.LogRecord memory log;
        log.chainId = BASE;
        log.contractAddress = originToken;
        log.topic0 = TRANSFER;
        log.topic2 = uint256(uint160(RECIPIENT));
        log.opCode = 3;
        log.txHash = 1;
        log.data = abi.encode(uint256(100));
        VM.txGasPrice(100 gwei);
        VM.prank(system.INJ_ADDR());
        system.trigger{gas: 900_000}(address(child), log);
        require(child.requestedCount() == 1 && system.reserves(address(child)) < 0.2 ether);
    }

    function testBaseForkDeliversFourColdAllowanceTransfersThroughOfficialProxy() external {
        VM.skip(address(executor) == address(0));
        WorkflowV1.Action[] memory actions = new WorkflowV1.Action[](4);
        for (uint8 i; i < actions.length; ++i) {
            actions[i] = WorkflowV1.Action(WorkflowV1.TRANSFER, i, 10, 0, 0, 0, 0);
        }
        bytes memory payload = abi.encodeCall(IActionExecutorV1.execute, (CHILD, ID, CONFIG_HASH, true, actions));
        IOmniSystem.CallbackConfig memory config = IOmniSystem.CallbackConfig(BASE, address(executor), 500_000, payload);
        VM.txGasPrice(6 gwei / 1000);
        // Relay that delivered the first P0 Base Sepolia callback at block 64912668.
        VM.prank(0xF9F61C1D3325e2d4aBb55dd9e0Db84F7A0D914B0);
        IBaseCallbackFork(PROXY).deliverCallback{gas: 500_000}(0, abi.encode(config));

        require(executor.processed(ID) && address(executor).balance < 0.0001 ether);
        for (uint256 i; i < tokens.length; ++i) {
            require(tokens[i].balanceOf(TARGET) == 10 && executor.remainingBudget(i) == 5);
        }
    }
}
