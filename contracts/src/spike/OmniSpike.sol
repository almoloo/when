// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.29;

// Minimal Omni v0.1.0 ABI for the disposable feasibility probe.
interface IOmniSystem {
    struct LogRecord {
        uint256 chainId;
        address contractAddress;
        uint256 topic0;
        uint256 topic1;
        uint256 topic2;
        uint256 topic3;
        bytes data;
        uint256 blockNumber;
        uint256 opCode;
        uint256 blockHash;
        uint256 txHash;
        uint256 logIndex;
    }

    struct CallbackConfig {
        uint256 chainId;
        address recipient;
        uint64 gasLimit;
        bytes payload;
    }

    function subscribe(uint256, address, uint256, uint256, uint256, uint256) external;
    function unsubscribe(uint256, address, uint256, uint256, uint256, uint256) external;
    // forge-lint: disable-next-line(mixed-case-function)
    function requestCallbackV_1_0(CallbackConfig calldata config) external;
}

abstract contract SpikeFeePayer {
    error Unauthorized();
    error PaymentFailed();

    address public immutable serviceProvider;

    constructor(address provider) {
        if (provider == address(0)) revert Unauthorized();
        serviceProvider = provider;
    }

    modifier onlyServiceProvider() {
        if (msg.sender != serviceProvider) revert Unauthorized();
        _;
    }

    receive() external payable {}

    function pay(uint256 amount) external onlyServiceProvider {
        (bool paid,) = payable(serviceProvider).call{value: amount}("");
        if (!paid) revert PaymentFailed();
    }
}

contract SpikeOrigin {
    event Signal(uint256 indexed marker);

    error Unauthorized();

    address public immutable owner = msg.sender;

    function emitSignal(uint256 marker) external {
        if (msg.sender != owner) revert Unauthorized();
        emit Signal(marker);
    }
}

contract SpikeDestination is SpikeFeePayer {
    error DuplicateExecution();

    event Outcome(address indexed workflow, bytes32 indexed executionId, uint256 marker);

    address public immutable owner = msg.sender;
    mapping(address workflow => bool) public allowed;
    mapping(address workflow => mapping(bytes32 executionId => bool)) public processed;

    constructor(address proxy) payable SpikeFeePayer(proxy) {}

    function setAllowed(address workflow, bool enabled) external {
        if (msg.sender != owner || workflow == address(0)) revert Unauthorized();
        allowed[workflow] = enabled;
    }

    function record(address workflow, bytes32 executionId, uint256 marker) external onlyServiceProvider {
        // Omni injects the requesting contract into the first argument.
        if (!allowed[workflow]) revert Unauthorized();
        if (processed[workflow][executionId]) revert DuplicateExecution();
        processed[workflow][executionId] = true;
        emit Outcome(workflow, executionId, marker);
    }
}

contract SpikeWorkflow is SpikeFeePayer {
    error InvalidConfig();
    error UnexpectedLog();

    event Requested(bytes32 indexed executionId, uint256 indexed originTxHash, uint256 originLogIndex, uint256 marker);

    address public constant SYSTEM = 0x8888888888888888888888888888888888888888;
    address public constant CRON_SOURCE = 0x0000000000000000000000000000000000fffFfF;
    uint256 public constant SIGNAL_TOPIC = uint256(keccak256("Signal(uint256)"));
    uint256 public constant CRON_TOPIC = uint256(keccak256("Cron10(uint256)"));
    uint256 internal constant LASNA = 5_318_007;
    uint256 internal constant BASE_SEPOLIA = 84_532;
    uint256 internal constant UNICHAIN_SEPOLIA = 1_301;
    uint256 internal constant IGNORE = 0xa65f96fc951c35ead38878e0f0b7a3c744a6f5ccc1476b313353ce31712313ad;
    uint64 internal constant CALLBACK_GAS = 300_000;

    address public immutable owner;
    uint256 public immutable originChainId;
    address public immutable origin;
    uint256 public immutable destinationChainId;
    address public immutable destination;
    uint256 public immutable notBefore;
    bool public active = true;

    constructor(
        address workflowOwner,
        uint256 sourceChain,
        address source,
        uint256 targetChain,
        address target,
        uint256 scheduledAt
    ) payable SpikeFeePayer(SYSTEM) {
        if (
            block.chainid != LASNA || workflowOwner == address(0) || target == address(0)
                || (targetChain != BASE_SEPOLIA && targetChain != UNICHAIN_SEPOLIA)
        ) {
            revert InvalidConfig();
        }
        owner = workflowOwner;
        destinationChainId = targetChain;
        destination = target;
        notBefore = scheduledAt;

        if (scheduledAt == 0) {
            if ((sourceChain != BASE_SEPOLIA && sourceChain != UNICHAIN_SEPOLIA) || source == address(0)) {
                revert InvalidConfig();
            }
            originChainId = sourceChain;
            origin = source;
        } else {
            if (sourceChain != 0 || source != address(0)) revert InvalidConfig();
            originChainId = block.chainid;
            origin = CRON_SOURCE;
        }

        IOmniSystem(SYSTEM).subscribe(originChainId, origin, _topic(), IGNORE, IGNORE, IGNORE);
    }

    function stop() external {
        if (msg.sender != owner) revert Unauthorized();
        if (active) _stop();
    }

    function react(IOmniSystem.LogRecord calldata log) external onlyServiceProvider {
        if (!active) return;
        if (log.chainId != originChainId || log.contractAddress != origin || log.topic0 != _topic()) {
            revert UnexpectedLog();
        }

        // Lasna's observed Cron10 and the probe's Signal both have one indexed value.
        if (log.opCode != 2 || log.data.length != 0) revert UnexpectedLog();
        uint256 marker = log.topic1;
        if (notBefore != 0) {
            // The tick is a wake-up signal. The reaction timestamp gates elapsed time.
            if (block.timestamp < notBefore) return;
            _stop();
        }

        bytes32 executionId = keccak256(abi.encode(block.chainid, address(this), log.chainId, log.txHash, log.logIndex));
        IOmniSystem(SYSTEM)
            .requestCallbackV_1_0(
                IOmniSystem.CallbackConfig({
                    chainId: destinationChainId,
                    recipient: destination,
                    gasLimit: CALLBACK_GAS,
                    payload: abi.encodeCall(SpikeDestination.record, (address(0), executionId, marker))
                })
            );
        emit Requested(executionId, log.txHash, log.logIndex, marker);
    }

    function _stop() private {
        active = false;
        IOmniSystem(SYSTEM).unsubscribe(originChainId, origin, _topic(), IGNORE, IGNORE, IGNORE);
    }

    function _topic() private view returns (uint256) {
        return notBefore == 0 ? SIGNAL_TOPIC : CRON_TOPIC;
    }
}

contract SpikeFactory {
    event Created(address indexed owner, address indexed workflow);

    mapping(address owner => SpikeWorkflow[]) private workflows;

    function create(uint256 sourceChain, address source, uint256 targetChain, address target, uint256 scheduledAt)
        external
        payable
        returns (SpikeWorkflow workflow)
    {
        workflow =
            new SpikeWorkflow{value: msg.value}(msg.sender, sourceChain, source, targetChain, target, scheduledAt);
        workflows[msg.sender].push(workflow);
        emit Created(msg.sender, address(workflow));
    }

    function workflowCount(address owner) external view returns (uint256) {
        return workflows[owner].length;
    }

    function workflowAt(address owner, uint256 index) external view returns (SpikeWorkflow) {
        return workflows[owner][index];
    }
}
