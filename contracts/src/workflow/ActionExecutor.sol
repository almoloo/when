// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.29;

import {ExactToken} from "./ExactToken.sol";
import {SavingsVault} from "./SavingsVault.sol";
import {WorkflowPolicy} from "./WorkflowPolicy.sol";
import {IActionExecutorV1, WorkflowV1} from "./WorkflowV1.sol";

contract ActionExecutor is IActionExecutorV1 {
    error WrongChain();
    error InvalidBinding();
    error Unauthorized();
    error CallbackDisabled();
    error StaleConfig();
    error DuplicateExecution();
    error OneShotConsumed();
    error InvalidActions();
    error InvalidPolicy();
    error BudgetExceeded();
    error ReentrantCall();
    error PaymentFailed();
    error ExecutorEnabled();
    error InvalidWithdrawal();

    event NativeWithdrawn(uint256 amount);

    address private constant BASE_SEPOLIA_PROXY = 0x476F44b11F5C942c58f4c8E3d0300E5710743585;
    address private constant UNICHAIN_SEPOLIA_PROXY = 0x775c9B990ADe401060B78D0e98684eEf8d2466C1;

    struct SpendingPolicy {
        address token;
        uint8 funding;
        uint8 kind;
        address target;
        uint256 maxPerRun;
        uint256 remaining;
    }

    address public immutable owner;
    address public immutable workflow;
    address public immutable proxy;
    address public immutable vault;
    bytes32 public immutable configHash;
    bytes32 public immutable policyHash;
    bool public immutable oneShotRequired;

    bool public enabled = true;
    bool private oneShotConsumed;
    mapping(bytes32 executionId => bool) public processed;
    SpendingPolicy[] private policies;
    uint256 private lock = 1;

    constructor(
        address owner_,
        address workflow_,
        bytes32 configHash_,
        bool oneShotRequired_,
        WorkflowV1.Policy[] memory policies_,
        address vault_
    ) payable {
        if (block.chainid == 84_532) proxy = BASE_SEPOLIA_PROXY;
        else if (block.chainid == 1_301) proxy = UNICHAIN_SEPOLIA_PROXY;
        else revert WrongChain();
        if (owner_ == address(0) || workflow_ == address(0)) revert InvalidBinding();
        owner = owner_;
        workflow = workflow_;
        configHash = configHash_;
        oneShotRequired = oneShotRequired_;
        if (policies_.length > WorkflowV1.MAX_POLICIES) revert InvalidPolicy();
        bool hasDeposit;
        for (uint256 i; i < policies_.length; ++i) {
            WorkflowV1.Policy memory policy = policies_[i];
            address sender = policy.funding == WorkflowPolicy.ALLOWANCE ? owner_ : address(this);
            if (!WorkflowPolicy.validLimits(policy) || WorkflowPolicy.isSelfTransfer(policy, sender)) {
                revert InvalidPolicy();
            }
            if (policy.kind == WorkflowPolicy.DEPOSIT) {
                if (policy.target != vault_) revert InvalidPolicy();
                hasDeposit = true;
            }
            policies.push(
                SpendingPolicy(
                    policy.token, policy.funding, policy.kind, policy.target, policy.maxPerRun, policy.maxTotal
                )
            );
        }
        // The deployment selects the approved address and the constructor verifies its exact implementation.
        if (hasDeposit ? vault_.codehash != keccak256(type(SavingsVault).runtimeCode) : vault_ != address(0)) {
            revert InvalidBinding();
        }
        vault = vault_;
        policyHash = keccak256(abi.encode(policies_));
    }

    modifier nonReentrant() {
        if (lock != 1) revert ReentrantCall();
        lock = 2;
        _;
        lock = 1;
    }

    receive() external payable {}

    function pay(uint256 amount) external {
        if (msg.sender != proxy) revert Unauthorized();
        // Omni can bill a recipient even when execute reverts or permission is disabled.
        (bool paid,) = payable(proxy).call{value: amount}("");
        if (!paid) revert PaymentFailed();
    }

    function setEnabled(bool enabled_) external {
        if (msg.sender != owner) revert Unauthorized();
        enabled = enabled_;
        emit PermissionChanged(enabled_);
    }

    function remainingBudget(uint256 policy) external view returns (uint256) {
        if (policy >= policies.length) revert InvalidPolicy();
        return policies[policy].remaining;
    }

    function withdrawNative(uint256 amount) external nonReentrant {
        if (msg.sender != owner) revert Unauthorized();
        if (enabled) revert ExecutorEnabled();
        if (amount == 0 || amount > address(this).balance) revert InvalidWithdrawal();
        (bool paid,) = payable(owner).call{value: amount}("");
        if (!paid) revert PaymentFailed();
        emit NativeWithdrawn(amount);
    }

    function withdrawToken(address token, uint256 amount) external nonReentrant {
        if (msg.sender != owner) revert Unauthorized();
        if (amount == 0) revert InvalidActions();
        ExactToken.move(token, address(this), owner, amount);
    }

    function execute(
        address authenticatedWorkflow,
        bytes32 executionId,
        bytes32 workflowConfigHash,
        bool oneShot,
        WorkflowV1.Action[] calldata actions
    ) external nonReentrant {
        if (msg.sender != proxy || authenticatedWorkflow != workflow) revert Unauthorized();
        if (!enabled) revert CallbackDisabled();
        if (workflowConfigHash != configHash) revert StaleConfig();
        if (processed[executionId]) revert DuplicateExecution();
        if (oneShot != oneShotRequired || actions.length == 0 || actions.length > WorkflowV1.MAX_ACTIONS) {
            revert InvalidActions();
        }

        if (oneShot) {
            if (oneShotConsumed) revert OneShotConsumed();
            oneShotConsumed = true;
        }
        uint256[] memory spentThisRun = new uint256[](policies.length);
        for (uint256 i; i < actions.length; ++i) {
            WorkflowV1.Action calldata action = actions[i];
            if (action.opcode == WorkflowV1.ALERT) {
                if (
                    action.policy != 0 || action.amount != 0 || !_validDetail(action.detailKind, uint256(action.detail))
                ) {
                    revert InvalidActions();
                }
                emit Alert(executionId, action.alertCode, action.message, action.detailKind, action.detail);
            } else if (action.opcode == WorkflowV1.TRANSFER || action.opcode == WorkflowV1.DEPOSIT) {
                _spend(action, spentThisRun);
            } else {
                revert InvalidActions();
            }
        }
        processed[executionId] = true;
        emit ExecutionCompleted(executionId, authenticatedWorkflow, actions.length);
    }

    function _spend(WorkflowV1.Action calldata action, uint256[] memory spentThisRun) private {
        uint256 index = action.policy;
        uint256 amount = action.amount;
        if (
            index >= spentThisRun.length || amount == 0 || action.alertCode != 0 || action.message != 0
                || action.detailKind != 0 || action.detail != 0
        ) revert InvalidActions();
        SpendingPolicy storage policy = policies[index];
        if (policy.kind != WorkflowPolicy.kindForAction(action.opcode)) revert InvalidActions();
        if (amount > policy.maxPerRun - spentThisRun[index] || amount > policy.remaining) revert BudgetExceeded();
        spentThisRun[index] += amount;
        policy.remaining -= amount;
        address from = policy.funding == WorkflowPolicy.ALLOWANCE ? owner : address(this);
        if (action.opcode == WorkflowV1.TRANSFER) {
            ExactToken.move(policy.token, from, policy.target, amount);
        } else {
            address token = policy.token;
            if (from != address(this)) ExactToken.move(token, from, address(this), amount);
            ExactToken.setAllowance(token, vault, amount);
            SavingsVault(vault).depositFor(owner, token, amount);
            ExactToken.setAllowance(token, vault, 0);
        }
    }

    function _validDetail(uint8 kind, uint256 value) private pure returns (bool) {
        if (kind == 0) return value == 0;
        if (kind == 2) return value <= type(uint160).max; // address
        if (kind == 3) return value <= 1; // bool
        if (kind == 5) return value <= type(uint64).max; // timestamp
        if (kind == 6) return value <= 10_000; // basis points
        return kind <= 7; // uint256, bytes32 or token amount
    }
}
