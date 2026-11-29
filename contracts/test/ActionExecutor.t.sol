// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.29;

import {ActionExecutor} from "../src/workflow/ActionExecutor.sol";
import {IActionExecutorV1, WorkflowV1} from "../src/workflow/WorkflowV1.sol";

interface IExecutorVm {
    struct Log {
        bytes32[] topics;
        bytes data;
        address emitter;
    }

    function chainId(uint256) external;
    function deal(address, uint256) external;
    function etch(address, bytes calldata) external;
    function prank(address) external;
    function expectRevert(bytes4) external;
    function recordLogs() external;
    function getRecordedLogs() external returns (Log[] memory);
}

contract LocalCallbackProxy {
    receive() external payable {}

    function deliver(ActionExecutor executor, bytes memory request, address requester) external {
        // Inject the Lasna requester into the first word after the function selector.
        assembly ("memory-safe") {
            mstore(add(request, 36), requester)
        }
        (bool success, bytes memory result) = address(executor).call(request);
        if (!success) {
            assembly ("memory-safe") {
                revert(add(result, 32), mload(result))
            }
        }
    }

    function bill(ActionExecutor executor, uint256 fee) external {
        executor.pay(fee);
    }
}

contract ActionExecutorTest {
    IExecutorVm private constant VM = IExecutorVm(address(uint160(uint256(keccak256("hevm cheat code")))));
    address private constant PROXY = 0x476F44b11F5C942c58f4c8E3d0300E5710743585;
    address private constant UNICHAIN_PROXY = 0x775c9B990ADe401060B78D0e98684eEf8d2466C1;
    address private constant OWNER = address(0xa11ce);
    address private constant WORKFLOW = address(0x1234);
    bytes32 private constant CONFIG_HASH = keccak256("Token Received -> Create Alert");
    bytes32 private constant EXECUTION_ID = keccak256("first origin log");

    ActionExecutor private executor;
    LocalCallbackProxy private proxy;

    function setUp() external {
        VM.chainId(84_532);
        VM.etch(PROXY, address(new LocalCallbackProxy()).code);
        proxy = LocalCallbackProxy(payable(PROXY));
        executor = new ActionExecutor(OWNER, WORKFLOW, CONFIG_HASH, false, new WorkflowV1.Policy[](0), address(0));
    }

    function testExecutesInjectedAlertsAndRejectsReplay() external {
        require(executor.owner() == OWNER && executor.workflow() == WORKFLOW);
        require(executor.proxy() == PROXY && executor.enabled());
        require(executor.configHash() == CONFIG_HASH && executor.policyHash() == keccak256(abi.encode(uint256(32), 0)));

        WorkflowV1.Action[] memory actions = _alerts(2);
        actions[1].detailKind = 7;
        actions[1].detail = bytes32(uint256(123));
        VM.recordLogs();
        _deliver(actions);
        IExecutorVm.Log[] memory logs = VM.getRecordedLogs();
        require(logs.length == 3);
        for (uint256 i; i < 2; ++i) {
            require(logs[i].emitter == address(executor) && logs[i].topics.length == 3);
            require(logs[i].topics[0] == keccak256("Alert(bytes32,uint32,bytes32,uint8,bytes32)"));
            require(logs[i].topics[1] == EXECUTION_ID && logs[i].topics[2] == bytes32(uint256(actions[i].alertCode)));
            require(
                keccak256(logs[i].data)
                    == keccak256(abi.encode(actions[i].message, actions[i].detailKind, actions[i].detail))
            );
        }
        require(logs[2].emitter == address(executor) && logs[2].topics.length == 3);
        require(logs[2].topics[0] == keccak256("ExecutionCompleted(bytes32,address,uint256)"));
        require(logs[2].topics[1] == EXECUTION_ID && logs[2].topics[2] == bytes32(uint256(uint160(WORKFLOW))));
        require(abi.decode(logs[2].data, (uint256)) == actions.length && executor.processed(EXECUTION_ID));

        VM.expectRevert(ActionExecutor.DuplicateExecution.selector);
        _deliver(actions);
    }

    function testRejectsForgedWorkflowAndStaleConfig() external {
        WorkflowV1.Action[] memory actions = _alerts(1);
        VM.expectRevert(ActionExecutor.Unauthorized.selector);
        executor.execute(WORKFLOW, EXECUTION_ID, CONFIG_HASH, false, actions);
        VM.expectRevert(ActionExecutor.Unauthorized.selector);
        proxy.deliver(executor, _request(CONFIG_HASH, false, actions), address(0x5678));
        VM.expectRevert(ActionExecutor.StaleConfig.selector);
        proxy.deliver(executor, _request(keccak256("different config"), false, actions), WORKFLOW);
        require(!executor.processed(EXECUTION_ID));
    }

    function testOnlyOwnerCanRevokeAndReenablePendingCallback() external {
        WorkflowV1.Action[] memory actions = _alerts(1);
        VM.expectRevert(ActionExecutor.Unauthorized.selector);
        executor.setEnabled(false);

        VM.recordLogs();
        VM.prank(OWNER);
        executor.setEnabled(false);
        IExecutorVm.Log[] memory logs = VM.getRecordedLogs();
        require(logs.length == 1 && logs[0].emitter == address(executor));
        require(logs[0].topics[0] == keccak256("PermissionChanged(bool)") && !abi.decode(logs[0].data, (bool)));

        VM.expectRevert(ActionExecutor.CallbackDisabled.selector);
        _deliver(actions);
        require(!executor.processed(EXECUTION_ID));

        VM.prank(OWNER);
        executor.setEnabled(true);
        _deliver(actions);
        require(executor.processed(EXECUTION_ID));
    }

    function testRejectsInvalidBatchesAndAllowsCorrectedRetry() external {
        WorkflowV1.Action[] memory actions = _alerts(2);
        VM.expectRevert(ActionExecutor.InvalidActions.selector);
        proxy.deliver(executor, _request(CONFIG_HASH, true, actions), WORKFLOW);
        VM.expectRevert(ActionExecutor.InvalidActions.selector);
        _deliver(_alerts(0));
        VM.expectRevert(ActionExecutor.InvalidActions.selector);
        _deliver(_alerts(5));

        actions[1].opcode = WorkflowV1.TRANSFER;
        VM.expectRevert(ActionExecutor.InvalidActions.selector);
        _deliver(actions);
        actions[1].opcode = WorkflowV1.ALERT;
        actions[1].policy = 1;
        VM.expectRevert(ActionExecutor.InvalidActions.selector);
        _deliver(actions);
        actions[1].policy = 0;
        actions[1].amount = 1;
        VM.expectRevert(ActionExecutor.InvalidActions.selector);
        _deliver(actions);
        require(!executor.processed(EXECUTION_ID));

        _deliver(_alerts(4));
        require(executor.processed(EXECUTION_ID));
    }

    function testOneShotBindingAndFailedBatchDoNotConsumePermission() external {
        ActionExecutor oneShot =
            new ActionExecutor(OWNER, WORKFLOW, CONFIG_HASH, true, new WorkflowV1.Policy[](0), address(0));
        WorkflowV1.Action[] memory actions = _alerts(2);
        require(oneShot.oneShotRequired());
        VM.expectRevert(ActionExecutor.InvalidActions.selector);
        proxy.deliver(oneShot, _request(CONFIG_HASH, false, actions), WORKFLOW);
        actions[1].amount = 1;
        VM.expectRevert(ActionExecutor.InvalidActions.selector);
        proxy.deliver(oneShot, _request(CONFIG_HASH, true, actions), WORKFLOW);
        require(!oneShot.processed(EXECUTION_ID));

        actions[1].amount = 0;
        proxy.deliver(oneShot, _request(CONFIG_HASH, true, actions), WORKFLOW);
        require(oneShot.processed(EXECUTION_ID));
        VM.expectRevert(ActionExecutor.DuplicateExecution.selector);
        proxy.deliver(oneShot, _request(CONFIG_HASH, true, actions), WORKFLOW);

        VM.prank(OWNER);
        oneShot.setEnabled(false);
        VM.prank(OWNER);
        oneShot.setEnabled(true);
        bytes32 otherId = keccak256("different origin log");
        bytes memory other =
            abi.encodeCall(IActionExecutorV1.execute, (address(0), otherId, CONFIG_HASH, true, actions));
        VM.expectRevert(ActionExecutor.OneShotConsumed.selector);
        proxy.deliver(oneShot, other, WORKFLOW);
        require(!oneShot.processed(otherId));
    }

    function testRejectsNoncanonicalAlertDetails() external {
        WorkflowV1.Action[] memory actions = _alerts(1);
        actions[0].detail = bytes32(uint256(2));
        VM.expectRevert(ActionExecutor.InvalidActions.selector);
        _deliver(actions);
        actions[0].detailKind = 3;
        VM.expectRevert(ActionExecutor.InvalidActions.selector);
        _deliver(actions);
        actions[0].detailKind = 8;
        VM.expectRevert(ActionExecutor.InvalidActions.selector);
        _deliver(actions);
        require(!executor.processed(EXECUTION_ID));
    }

    function testProxyBillsOnlyThisRecipientNativeBalance() external {
        VM.deal(address(this), 1 ether);
        ActionExecutor sibling = new ActionExecutor{value: 0.2 ether}(
            OWNER, address(2), CONFIG_HASH, false, new WorkflowV1.Policy[](0), address(0)
        );
        (bool funded,) = address(executor).call{value: 0.1 ether}("");
        require(funded);

        VM.expectRevert(ActionExecutor.Unauthorized.selector);
        executor.pay(1);
        VM.prank(OWNER);
        executor.setEnabled(false);
        uint256 beforePayment = PROXY.balance;
        proxy.bill(executor, 0.03 ether);
        require(address(executor).balance == 0.07 ether && address(sibling).balance == 0.2 ether);
        require(PROXY.balance == beforePayment + 0.03 ether);

        VM.expectRevert(ActionExecutor.PaymentFailed.selector);
        proxy.bill(executor, 0.08 ether);
        require(address(executor).balance == 0.07 ether);
    }

    function testDestinationAndBindingRestrictions() external {
        VM.expectRevert(ActionExecutor.InvalidBinding.selector);
        new ActionExecutor(address(0), WORKFLOW, CONFIG_HASH, false, new WorkflowV1.Policy[](0), address(0));
        VM.expectRevert(ActionExecutor.InvalidBinding.selector);
        new ActionExecutor(OWNER, address(0), CONFIG_HASH, false, new WorkflowV1.Policy[](0), address(0));

        VM.chainId(1_301);
        ActionExecutor unichain =
            new ActionExecutor(OWNER, WORKFLOW, CONFIG_HASH, false, new WorkflowV1.Policy[](0), address(0));
        require(unichain.proxy() == UNICHAIN_PROXY);
        VM.expectRevert(ActionExecutor.Unauthorized.selector);
        proxy.deliver(unichain, _request(CONFIG_HASH, false, _alerts(1)), WORKFLOW);

        VM.chainId(1);
        VM.expectRevert(ActionExecutor.WrongChain.selector);
        new ActionExecutor(OWNER, WORKFLOW, CONFIG_HASH, false, new WorkflowV1.Policy[](0), address(0));
    }

    function _deliver(WorkflowV1.Action[] memory actions) private {
        proxy.deliver(executor, _request(CONFIG_HASH, false, actions), WORKFLOW);
    }

    function _request(bytes32 hash, bool oneShot, WorkflowV1.Action[] memory actions)
        private
        pure
        returns (bytes memory)
    {
        return abi.encodeCall(IActionExecutorV1.execute, (address(0), EXECUTION_ID, hash, oneShot, actions));
    }

    function _alerts(uint256 count) private pure returns (WorkflowV1.Action[] memory actions) {
        actions = new WorkflowV1.Action[](count);
        for (uint32 i; i < count; ++i) {
            actions[i] = WorkflowV1.Action(WorkflowV1.ALERT, 0, 0, i + 1, bytes32("Token received"), 0, bytes32(0));
        }
    }
}
