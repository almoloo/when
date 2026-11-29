// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.29;

import {SmokeToken} from "../script/SmokeToken.sol";
import {IOmniSystem} from "../src/omni/IOmniSystem.sol";
import {ActionExecutor} from "../src/workflow/ActionExecutor.sol";
import {ExactToken} from "../src/workflow/ExactToken.sol";
import {SavingsVault} from "../src/workflow/SavingsVault.sol";
import {Workflow} from "../src/workflow/Workflow.sol";
import {WorkflowConfig} from "../src/workflow/WorkflowConfig.sol";
import {WorkflowFactory} from "../src/workflow/WorkflowFactory.sol";
import {IActionExecutorV1, WorkflowV1} from "../src/workflow/WorkflowV1.sol";
import {LocalCallbackProxy} from "./ActionExecutor.t.sol";
import {LocalSystem} from "./OmniSpike.t.sol";
import {IBaseCallbackFork, WorkflowRuntimeTestBase} from "./WorkflowRuntime.t.sol";
import {TransferTestToken} from "./WorkflowTransfer.t.sol";

contract WorkflowDepositTest is WorkflowRuntimeTestBase {
    address private constant OWNER = address(0x1111);
    address private constant CHILD = address(0x1234);
    bytes32 private constant CONFIG_HASH = keccak256("savings config");
    bytes32 private constant ID = keccak256("deposit execution");
    SavingsVault private vault;
    TransferTestToken private token;

    function setUp() external {
        VM.chainId(BASE);
        VM.etch(PROXY, address(new LocalCallbackProxy()).code);
        vault = new SavingsVault();
        token = new TransferTestToken();
    }

    function testBothFundingModesCreditOwnerAndOnlyOwnerCanWithdraw() external {
        WorkflowV1.Policy[] memory policies = new WorkflowV1.Policy[](2);
        policies[0] = _policy(address(token), 1);
        policies[1] = _policy(address(token), 2);
        ActionExecutor executor = new ActionExecutor(OWNER, CHILD, CONFIG_HASH, true, policies, address(vault));
        require(executor.vault() == address(vault) && executor.policyHash() == keccak256(abi.encode(policies)));
        token.mint(OWNER, 20);
        token.mint(address(executor), 10);
        VM.prank(OWNER);
        token.approve(address(executor), 6);

        WorkflowV1.Action[] memory actions = new WorkflowV1.Action[](2);
        actions[0] = _deposit(0, 6);
        actions[1] = _deposit(1, 7);
        _deliver(executor, actions);
        require(executor.processed(ID) && executor.remainingBudget(0) == 9 && executor.remainingBudget(1) == 8);
        require(token.balanceOf(OWNER) == 14 && token.balanceOf(address(executor)) == 3);
        require(token.balanceOf(address(vault)) == 13 && vault.balanceOf(OWNER, address(token)) == 13);
        require(vault.balanceOf(CHILD, address(token)) == 0 && vault.balanceOf(address(executor), address(token)) == 0);
        require(token.allowance(address(executor), address(vault)) == 0);

        VM.expectRevert(SavingsVault.InvalidWithdrawal.selector);
        vault.withdraw(address(token), 1);
        VM.prank(OWNER);
        vault.withdraw(address(token), 8);
        require(vault.balanceOf(OWNER, address(token)) == 5 && token.balanceOf(OWNER) == 22);
    }

    function testRejectsDifferentVaultWrongCodeAndCallbackPolicyKind() external {
        WorkflowV1.Policy[] memory policies = new WorkflowV1.Policy[](1);
        policies[0] = _policy(address(token), 2);
        SavingsVault other = new SavingsVault();
        VM.expectRevert(ActionExecutor.InvalidPolicy.selector);
        new ActionExecutor(OWNER, CHILD, CONFIG_HASH, true, policies, address(other));
        policies[0].target = address(token);
        VM.expectRevert(ActionExecutor.InvalidBinding.selector);
        new ActionExecutor(OWNER, CHILD, CONFIG_HASH, true, policies, address(token));

        policies[0].target = address(vault);
        ActionExecutor executor = new ActionExecutor(OWNER, CHILD, CONFIG_HASH, true, policies, address(vault));
        WorkflowV1.Action[] memory actions = new WorkflowV1.Action[](1);
        actions[0] = WorkflowV1.Action(WorkflowV1.TRANSFER, 0, 1, 0, 0, 0, 0);
        VM.expectRevert(ActionExecutor.InvalidActions.selector);
        _deliver(executor, actions);
        require(!executor.processed(ID) && executor.remainingBudget(0) == 15);
    }

    function testDepositFailureRollsBackEarlierActionAndAllowsRetry() external {
        TransferTestToken second = new TransferTestToken();
        WorkflowV1.Policy[] memory policies = new WorkflowV1.Policy[](2);
        policies[0] = _policy(address(token), 2);
        policies[1] = _policy(address(second), 2);
        ActionExecutor executor = new ActionExecutor(OWNER, CHILD, CONFIG_HASH, true, policies, address(vault));
        token.mint(address(executor), 10);
        second.mint(address(executor), 10);
        WorkflowV1.Action[] memory actions = new WorkflowV1.Action[](2);
        actions[0] = _deposit(0, 6);
        actions[1] = _deposit(1, 7);

        second.setMode(TransferTestToken.Mode.Fee);
        VM.expectRevert(ExactToken.InexactTransfer.selector);
        _deliver(executor, actions);
        second.setMode(TransferTestToken.Mode.StickyAllowance);
        VM.expectRevert(ExactToken.TokenCallFailed.selector);
        _deliver(executor, actions);
        require(!executor.processed(ID) && executor.remainingBudget(0) == 15 && executor.remainingBudget(1) == 15);
        require(vault.balanceOf(OWNER, address(token)) == 0 && vault.balanceOf(OWNER, address(second)) == 0);
        require(token.balanceOf(address(executor)) == 10 && second.balanceOf(address(executor)) == 10);
        require(token.allowance(address(executor), address(vault)) == 0);
        require(second.allowance(address(executor), address(vault)) == 0);

        second.setMode(TransferTestToken.Mode.Normal);
        _deliver(executor, actions);
        require(executor.processed(ID) && vault.balanceOf(OWNER, address(second)) == 7);
    }

    function testTokenCannotReenterVault() external {
        token.mint(address(this), 10);
        token.approve(address(vault), 10);
        token.setHook(address(vault), abi.encodeCall(SavingsVault.withdraw, (address(token), 1)));
        vault.depositFor(OWNER, address(token), 7);
        require(token.hookRevert() == SavingsVault.ReentrantCall.selector);
        VM.prank(OWNER);
        vault.withdraw(address(token), 3);
        require(token.hookRevert() == SavingsVault.ReentrantCall.selector);
        require(vault.balanceOf(OWNER, address(token)) == 4 && token.balanceOf(address(vault)) == 4);
    }

    function testTriggerAmountDrivesDepositAndDecoderRejectsPolicyMismatch() external {
        WorkflowV1.Config memory config = abi.decode(_config(address(token)), (WorkflowV1.Config));
        bytes32[] memory args = new bytes32[](7);
        args[1] = bytes32(uint256(1));
        args[2] = bytes32(uint256(config.instructions[0].id));
        args[3] = bytes32(uint256(2));
        config.instructions[1] = WorkflowV1.Instruction(111, WorkflowV1.DEPOSIT, args);
        config.policies = new WorkflowV1.Policy[](1);
        config.policies[0] = _policy(address(token), 2);
        VM.chainId(LASNA);
        VM.etch(SYSTEM, address(new LocalSystem()).code);
        WorkflowFactory factory = new WorkflowFactory();
        config.policies[0].kind = 1;
        VM.expectRevert(WorkflowConfig.InvalidConfig.selector);
        factory.create(abi.encode(config));
        config.policies[0].kind = 2;
        config.policies[0].token = address(9);
        VM.expectRevert(WorkflowConfig.InvalidConfig.selector);
        factory.create(abi.encode(config));
        config.policies[0].token = address(token);
        Workflow child = Workflow(payable(factory.create(abi.encode(config))));

        VM.chainId(BASE);
        ActionExecutor executor = new ActionExecutor(
            address(this), address(child), child.configHash(), false, config.policies, address(vault)
        );
        token.mint(address(executor), 10);
        VM.chainId(LASNA);
        child.activate(address(executor));

        IOmniSystem.LogRecord memory log;
        log.chainId = BASE;
        log.contractAddress = address(token);
        log.topic0 = TRANSFER;
        log.topic2 = uint256(uint160(RECIPIENT));
        log.opCode = 3;
        log.txHash = 1;
        log.data = abi.encode(uint256(0));
        VM.prank(SYSTEM);
        child.react(log);
        require(child.requestedCount() == 0);

        log.txHash++;
        log.data = abi.encode(uint256(8));
        VM.prank(SYSTEM);
        child.react(log);
        IOmniSystem.CallbackConfig memory request = LocalSystem(SYSTEM).lastRequest();
        require(request.gasLimit == 900_000 && child.requestedCount() == 1);
        VM.chainId(BASE);
        LocalCallbackProxy(payable(PROXY)).deliver(executor, request.payload, address(child));
        require(executor.processed(_executionId(child, log)) && vault.balanceOf(address(this), address(token)) == 8);
        require(token.allowance(address(executor), address(vault)) == 0);
    }

    function _policy(address asset, uint8 funding) private view returns (WorkflowV1.Policy memory) {
        return WorkflowV1.Policy(2, funding, asset, 6, address(vault), 10, 15);
    }

    function _deposit(uint8 index, uint256 amount) private pure returns (WorkflowV1.Action memory) {
        return WorkflowV1.Action(WorkflowV1.DEPOSIT, index, amount, 0, 0, 0, 0);
    }

    function _deliver(ActionExecutor executor, WorkflowV1.Action[] memory actions) private {
        bytes memory payload = abi.encodeCall(IActionExecutorV1.execute, (address(0), ID, CONFIG_HASH, true, actions));
        LocalCallbackProxy(payable(PROXY)).deliver(executor, payload, CHILD);
    }
}

contract WorkflowDepositForkTest is WorkflowRuntimeTestBase {
    address private constant UNICHAIN_PROXY = 0x775c9B990ADe401060B78D0e98684eEf8d2466C1;
    address private constant CHILD = address(0x1234);
    bytes32 private constant CONFIG_HASH = keccak256("four distinct vault deposits");
    bytes32 private constant ID = keccak256("vault execution");
    SavingsVault private vault;
    ActionExecutor private executor;
    TransferTestToken[4] private tokens;
    address private destinationProxy;

    function setUp() external {
        if (block.chainid == BASE) destinationProxy = PROXY;
        else if (block.chainid == 1_301) destinationProxy = UNICHAIN_PROXY;
        if (destinationProxy.code.length == 0) return;
        vault = new SavingsVault();
        WorkflowV1.Policy[] memory policies = new WorkflowV1.Policy[](4);
        for (uint256 i; i < policies.length; ++i) {
            tokens[i] = new TransferTestToken();
            policies[i] = WorkflowV1.Policy(2, 1, address(tokens[i]), 6, address(vault), 10, 15);
        }
        VM.deal(address(this), 1 ether);
        executor =
            new ActionExecutor{value: 0.0001 ether}(address(this), CHILD, CONFIG_HASH, true, policies, address(vault));
        for (uint256 i; i < policies.length; ++i) {
            tokens[i].mint(address(this), 11);
            tokens[i].approve(address(executor), 11);
        }
    }

    function testDestinationForkDeliversFourColdAllowanceDepositsThroughOfficialProxy() external {
        VM.skip(address(executor) == address(0));
        WorkflowV1.Action[] memory actions = new WorkflowV1.Action[](4);
        for (uint8 i; i < actions.length; ++i) {
            actions[i] = WorkflowV1.Action(WorkflowV1.DEPOSIT, i, 10, 0, 0, 0, 0);
        }
        _deliver(executor, actions, 900_000);
        for (uint256 i; i < tokens.length; ++i) {
            require(vault.balanceOf(address(this), address(tokens[i])) == 10 && executor.remainingBudget(i) == 5);
            require(tokens[i].allowance(address(executor), address(vault)) == 0);
        }
    }

    function testDestinationForkDeliversFourAlertsAtAlertLimit() external {
        VM.skip(destinationProxy == address(0));
        ActionExecutor alerts = new ActionExecutor{value: 0.0001 ether}(
            address(this), CHILD, CONFIG_HASH, true, new WorkflowV1.Policy[](0), address(0)
        );
        WorkflowV1.Action[] memory actions = new WorkflowV1.Action[](4);
        for (uint32 i; i < actions.length; ++i) {
            actions[i] = WorkflowV1.Action(WorkflowV1.ALERT, 0, 0, i, "test alert", 7, bytes32(uint256(i + 1)));
        }
        _deliver(alerts, actions, 300_000);
    }

    function testDestinationForkDeliversMixedBatchAtDepositLimit() external {
        VM.skip(destinationProxy == address(0));
        WorkflowV1.Policy[] memory policies = new WorkflowV1.Policy[](2);
        policies[0] = WorkflowV1.Policy(1, 1, address(tokens[0]), 6, address(0x5555), 10, 15);
        policies[1] = WorkflowV1.Policy(2, 1, address(tokens[1]), 6, address(vault), 10, 15);
        ActionExecutor mixed =
            new ActionExecutor{value: 0.0001 ether}(address(this), CHILD, CONFIG_HASH, true, policies, address(vault));
        tokens[0].approve(address(mixed), 10);
        tokens[1].approve(address(mixed), 10);

        WorkflowV1.Action[] memory actions = new WorkflowV1.Action[](4);
        actions[0] = WorkflowV1.Action(WorkflowV1.TRANSFER, 0, 10, 0, 0, 0, 0);
        actions[1] = WorkflowV1.Action(WorkflowV1.ALERT, 0, 0, 1, "test alert", 0, 0);
        actions[2] = WorkflowV1.Action(WorkflowV1.DEPOSIT, 1, 6, 0, 0, 0, 0);
        actions[3] = WorkflowV1.Action(WorkflowV1.DEPOSIT, 1, 4, 0, 0, 0, 0);
        _deliver(mixed, actions, 900_000);
        require(tokens[0].balanceOf(address(0x5555)) == 10 && mixed.remainingBudget(0) == 5);
        require(vault.balanceOf(address(this), address(tokens[1])) == 10 && mixed.remainingBudget(1) == 5);
        require(tokens[1].allowance(address(mixed), address(vault)) == 0);
    }

    function testDestinationForkDeliversPrefundedSmokeTokenAndBillsRecipient() external {
        VM.skip(destinationProxy == address(0));
        SmokeToken smokeToken = new SmokeToken();
        WorkflowV1.Policy[] memory policies = new WorkflowV1.Policy[](1);
        policies[0] = WorkflowV1.Policy(1, 2, address(smokeToken), 6, address(this), 1, 1);
        ActionExecutor spend =
            new ActionExecutor{value: 0.0001 ether}(address(this), CHILD, CONFIG_HASH, true, policies, address(0));
        require(smokeToken.transfer(address(spend), 1));
        WorkflowV1.Action[] memory actions = new WorkflowV1.Action[](1);
        actions[0] = WorkflowV1.Action(WorkflowV1.TRANSFER, 0, 1, 0, 0, 0, 0);
        _deliver(spend, actions, 500_000);
        require(spend.remainingBudget(0) == 0 && smokeToken.balanceOf(address(spend)) == 0);
        require(smokeToken.balanceOf(address(this)) == smokeToken.totalSupply());
    }

    function _deliver(ActionExecutor target, WorkflowV1.Action[] memory actions, uint64 gasLimit) private {
        bytes memory payload = abi.encodeCall(IActionExecutorV1.execute, (CHILD, ID, CONFIG_HASH, true, actions));
        IOmniSystem.CallbackConfig memory config =
            IOmniSystem.CallbackConfig(block.chainid, address(target), gasLimit, payload);
        VM.txGasPrice(6 gwei / 1000);
        // Relay observed on both destination chains in the P0 live runs.
        VM.prank(0xF9F61C1D3325e2d4aBb55dd9e0Db84F7A0D914B0);
        IBaseCallbackFork(destinationProxy).deliverCallback{gas: gasLimit}(0, abi.encode(config));
        require(target.processed(ID) && address(target).balance < 0.0001 ether);
    }
}
