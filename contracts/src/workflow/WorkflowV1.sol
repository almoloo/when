// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.29;

library WorkflowV1 {
    uint16 internal constant VERSION = 1;
    uint256 internal constant MAX_BLOCKS = 24;
    uint256 internal constant MAX_DEPTH = 3;
    uint256 internal constant MAX_ACTIONS = 4;
    uint256 internal constant MAX_POLICIES = 4;
    uint256 internal constant MAX_CONFIG_BYTES = 16_384;

    uint8 internal constant TOKEN_RECEIVED = 1;
    uint8 internal constant TOKEN_SENT = 2;
    uint8 internal constant TOKEN_APPROVAL = 3;
    uint8 internal constant SCHEDULED = 4;
    uint8 internal constant CONTRACT_EVENT = 5;
    uint8 internal constant IF = 6;
    uint8 internal constant COMPARE = 7;
    uint8 internal constant COOLDOWN = 8;
    uint8 internal constant GET_EVENT_DATA = 9;
    uint8 internal constant CALCULATE = 10;
    uint8 internal constant SET_VARIABLE = 11;
    uint8 internal constant TRANSFER = 12;
    uint8 internal constant DEPOSIT = 13;
    uint8 internal constant ALERT = 14;
    uint8 internal constant PAUSE = 15;

    struct Instruction {
        uint16 id;
        uint8 opcode;
        bytes32[] args;
    }

    struct Policy {
        uint8 kind;
        uint8 funding;
        address token;
        uint8 decimals;
        address target;
        uint256 maxPerRun;
        uint256 maxTotal;
    }

    struct Config {
        uint16 version;
        uint64 destinationChainId;
        Instruction[] instructions;
        Policy[] policies;
    }

    struct Action {
        uint8 opcode;
        uint8 policy;
        uint256 amount;
        uint32 alertCode;
        bytes32 message;
        uint8 detailKind;
        bytes32 detail;
    }

    enum Status {
        Pending,
        Active,
        Paused,
        Ended
    }
}

interface IWorkflowFactoryV1 {
    event WorkflowCreated(address indexed owner, address indexed workflow, bytes32 indexed configHash);

    function create(bytes calldata config) external payable returns (address workflow);
    function workflowCount(address owner) external view returns (uint256);
    function workflowAt(address owner, uint256 index) external view returns (address);
}

interface IWorkflowV1 {
    event LifecycleChanged(WorkflowV1.Status status, address indexed executor);
    event CallbackRequested(bytes32 indexed executionId, bytes32 indexed originTxHash, uint256 originLogIndex);

    function owner() external view returns (address);
    function config() external view returns (bytes memory);
    function configHash() external view returns (bytes32);
    function policyHash() external view returns (bytes32);
    function destinationChainId() external view returns (uint64);
    function executor() external view returns (address);
    function status() external view returns (WorkflowV1.Status);
    function requestedCount() external view returns (uint256);
    function lastRequestedAt() external view returns (uint64);
    function activate(address executor_) external;
    function pause() external;
    function resume() external;
}

interface IActionExecutorV1 {
    event ExecutionCompleted(bytes32 indexed executionId, address indexed workflow, uint256 actionCount);
    event Alert(bytes32 indexed executionId, uint32 indexed code, bytes32 message, uint8 detailKind, bytes32 detail);
    event PermissionChanged(bool enabled);

    function owner() external view returns (address);
    function workflow() external view returns (address);
    function configHash() external view returns (bytes32);
    function policyHash() external view returns (bytes32);
    function enabled() external view returns (bool);
    function processed(bytes32 executionId) external view returns (bool);
    function remainingBudget(uint256 policy) external view returns (uint256);
    function setEnabled(bool enabled_) external;
    function withdrawToken(address token, uint256 amount) external;
    function execute(
        address authenticatedWorkflow,
        bytes32 executionId,
        bytes32 workflowConfigHash,
        bool oneShot,
        WorkflowV1.Action[] calldata actions
    ) external;
}
