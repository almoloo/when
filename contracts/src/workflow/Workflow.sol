// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.29;

import {IOmniSystem} from "../omni/IOmniSystem.sol";
import {WorkflowData} from "./WorkflowData.sol";
import {WorkflowEvent} from "./WorkflowEvent.sol";
import {WorkflowConfigStorage} from "./WorkflowConfigStorage.sol";
import {WorkflowConfig} from "./WorkflowConfig.sol";
import {IActionExecutorV1, IWorkflowV1, WorkflowV1} from "./WorkflowV1.sol";

contract Workflow is IWorkflowV1 {
    error Unauthorized();
    error InvalidStatus();
    error InvalidExecutor();
    error PaymentFailed();
    error InvalidWithdrawal();

    event NativeWithdrawn(uint256 amount);

    address private constant SYSTEM = 0x8888888888888888888888888888888888888888;
    uint64 private constant ALERT_CALLBACK_GAS = 300_000;
    uint64 private constant TRANSFER_CALLBACK_GAS = 500_000;
    uint64 private constant DEPOSIT_CALLBACK_GAS = 900_000;

    address public immutable owner;
    bytes32 public immutable configHash;
    bytes32 public immutable policyHash;
    uint64 public immutable destinationChainId;

    uint256 private immutable originChainId;
    address private immutable emitter;
    uint256 private immutable eventSignature;
    uint256 private immutable topicMask;
    uint256 private immutable topic1;
    uint256 private immutable topic2;
    uint256 private immutable topic3;
    uint256 private immutable eventLayout;
    uint256 private immutable scheduleInterval;
    uint256 private immutable actionCount;
    bool private immutable terminalPause;

    address public executor;
    WorkflowV1.Status public status;
    uint256 public requestedCount;
    uint64 public lastRequestedAt;

    uint256 private nextDueAt;
    WorkflowConfigStorage.StoredConfig private storedConfig;
    mapping(bytes32 executionId => bool) private requested;
    mapping(uint256 position => uint256 until) private cooldownUntil;

    constructor(address owner_, bytes memory config_) payable {
        (WorkflowV1.Config memory decoded, WorkflowEvent.Filter memory filter, uint256 count) =
            WorkflowConfig.decode(config_, owner_);
        owner = owner_;
        WorkflowConfigStorage.store(storedConfig, config_);
        configHash = keccak256(config_);
        policyHash = keccak256(abi.encode(decoded.policies));
        destinationChainId = decoded.destinationChainId;
        WorkflowV1.Instruction[] memory instructions = decoded.instructions;
        if (instructions[0].opcode == WorkflowV1.SCHEDULED) {
            nextDueAt = uint256(instructions[0].args[0]);
            scheduleInterval = uint256(instructions[0].args[1]);
        }
        terminalPause = instructions[instructions.length - 1].opcode == WorkflowV1.PAUSE;
        actionCount = count;
        originChainId = filter.chainId;
        emitter = filter.emitter;
        eventSignature = filter.signature;
        topicMask = filter.mask;
        topic1 = filter.topics[0];
        topic2 = filter.topics[1];
        topic3 = filter.topics[2];
        eventLayout = filter.layout;
    }

    modifier onlyOwner() {
        if (msg.sender != owner) revert Unauthorized();
        _;
    }

    receive() external payable {}

    function pay(uint256 amount) external {
        if (msg.sender != SYSTEM) revert Unauthorized();
        (bool paid,) = payable(SYSTEM).call{value: amount}("");
        if (!paid) revert PaymentFailed();
    }

    function withdrawNative(uint256 amount) external onlyOwner {
        if (status == WorkflowV1.Status.Active) revert InvalidStatus();
        if (amount == 0 || amount > address(this).balance) revert InvalidWithdrawal();
        (bool paid,) = payable(owner).call{value: amount}("");
        if (!paid) revert PaymentFailed();
        emit NativeWithdrawn(amount);
    }

    function config() external view returns (bytes memory) {
        return WorkflowConfigStorage.read(storedConfig);
    }

    function activate(address executor_) external onlyOwner {
        if (status != WorkflowV1.Status.Pending) revert InvalidStatus();
        if ((executor_ == address(0)) != (actionCount == 0)) revert InvalidExecutor();
        executor = executor_;
        _subscribe();
    }

    function pause() external onlyOwner {
        if (status != WorkflowV1.Status.Active) revert InvalidStatus();
        _stop(WorkflowV1.Status.Paused);
    }

    function resume() external onlyOwner {
        if (status != WorkflowV1.Status.Paused) revert InvalidStatus();
        _subscribe();
    }

    function react(IOmniSystem.LogRecord calldata log) external {
        if (msg.sender != SYSTEM) revert Unauthorized();
        if (status != WorkflowV1.Status.Active || !_matchesFilter(log)) return;

        bool scheduled = scheduleInterval != 0;
        if (scheduled && (block.timestamp < nextDueAt || log.topic1 != log.blockNumber || log.topic1 == 0)) return;

        bytes32 originTxHash = bytes32(log.txHash);
        bytes32 executionId =
            keccak256(abi.encode(block.chainid, address(this), log.chainId, originTxHash, log.logIndex));
        if (requested[executionId]) return;
        (bool valid, WorkflowEvent.Values memory values) = WorkflowEvent.read(eventLayout, log);
        if (!valid) return;

        if (scheduled) {
            values.kinds[1] = values.kinds[0];
            values.words[1] = values.words[0];
            values.kinds[0] = WorkflowData.TIMESTAMP;
            values.words[0] = bytes32(block.timestamp);
        }

        WorkflowV1.Config memory decoded = abi.decode(WorkflowConfigStorage.read(storedConfig), (WorkflowV1.Config));
        WorkflowV1.Action[] memory actions;
        uint256 cooldowns;
        (valid, actions, cooldowns) = WorkflowData.evaluate(decoded.instructions, values, actionCount, cooldownUntil);
        if (!valid) return;

        if (scheduled) {
            // Skip missed intervals while preserving the original phase.
            nextDueAt = block.timestamp + scheduleInterval - (block.timestamp - nextDueAt) % scheduleInterval;
        }
        if (terminalPause || actions.length != 0) {
            _commitCooldowns(decoded.instructions, cooldowns);
        }
        if (terminalPause) _stop(WorkflowV1.Status.Ended);
        if (actions.length == 0) return;

        requested[executionId] = true;
        ++requestedCount;
        // The V1 timestamp is uint64 seconds, well beyond current chain timestamps.
        // forge-lint: disable-next-line(unsafe-typecast)
        lastRequestedAt = uint64(block.timestamp);
        IOmniSystem(SYSTEM)
            .requestCallbackV_1_0(
                IOmniSystem.CallbackConfig({
                    chainId: destinationChainId,
                    recipient: executor,
                    gasLimit: _callbackGas(actions),
                    payload: abi.encodeCall(
                        IActionExecutorV1.execute, (address(0), executionId, configHash, terminalPause, actions)
                    )
                })
            );
        emit CallbackRequested(executionId, originTxHash, log.logIndex);
    }

    function _callbackGas(WorkflowV1.Action[] memory actions) private pure returns (uint64) {
        uint64 gasLimit = ALERT_CALLBACK_GAS;
        for (uint256 i; i < actions.length; ++i) {
            if (actions[i].opcode == WorkflowV1.DEPOSIT) return DEPOSIT_CALLBACK_GAS;
            if (actions[i].opcode == WorkflowV1.TRANSFER) gasLimit = TRANSFER_CALLBACK_GAS;
        }
        return gasLimit;
    }

    function _commitCooldowns(WorkflowV1.Instruction[] memory instructions, uint256 selected) private {
        for (uint256 i = 1; selected != 0; ++i) {
            if (selected & (1 << i) == 0) continue;
            cooldownUntil[i] = block.timestamp + uint256(instructions[i].args[0]);
            selected ^= 1 << i;
        }
    }

    function _subscribe() private {
        status = WorkflowV1.Status.Active;
        _setSubscription(true);
        emit LifecycleChanged(status, executor);
    }

    function _stop(WorkflowV1.Status newStatus) private {
        status = newStatus;
        _setSubscription(false);
        emit LifecycleChanged(status, executor);
    }

    function _setSubscription(bool subscribe) private {
        uint256 first = topicMask & 1 != 0 ? topic1 : WorkflowEvent.IGNORE;
        uint256 second = topicMask & 2 != 0 ? topic2 : WorkflowEvent.IGNORE;
        uint256 third = topicMask & 4 != 0 ? topic3 : WorkflowEvent.IGNORE;
        if (subscribe) {
            IOmniSystem(SYSTEM).subscribe(originChainId, emitter, eventSignature, first, second, third);
        } else {
            IOmniSystem(SYSTEM).unsubscribe(originChainId, emitter, eventSignature, first, second, third);
        }
    }

    function _matchesFilter(IOmniSystem.LogRecord calldata log) private view returns (bool) {
        // The native wildcard can also be a literal event word. Check the exact filter locally.
        return log.chainId == originChainId && log.contractAddress == emitter && log.topic0 == eventSignature
            && (topicMask & 1 == 0 || log.topic1 == topic1) && (topicMask & 2 == 0 || log.topic2 == topic2)
            && (topicMask & 4 == 0 || log.topic3 == topic3);
    }
}
