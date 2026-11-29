// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.29;

import {IOmniSystem} from "../src/omni/IOmniSystem.sol";
import {SpikeDestination, SpikeFactory, SpikeFeePayer, SpikeOrigin, SpikeWorkflow} from "../src/spike/OmniSpike.sol";

interface Vm {
    struct Log {
        bytes32[] topics;
        bytes data;
        address emitter;
    }

    function chainId(uint256) external;
    function deal(address, uint256) external;
    function etch(address, bytes calldata) external;
    function expectRevert(bytes4) external;
    function prank(address) external;
    function recordLogs() external;
    function getRecordedLogs() external returns (Log[] memory);
    function skip(bool) external;
    function txGasPrice(uint256) external;
    function warp(uint256) external;
}

contract LocalSystem is IOmniSystem {
    mapping(address subscriber => bytes32) public subscription;
    address public requester;
    CallbackConfig private request;

    function subscribe(uint256 chain, address source, uint256 topic0, uint256 topic1, uint256 topic2, uint256 topic3)
        external
    {
        subscription[msg.sender] = keccak256(abi.encode(chain, source, topic0, topic1, topic2, topic3));
    }

    function unsubscribe(uint256 chain, address source, uint256 topic0, uint256 topic1, uint256 topic2, uint256 topic3)
        external
    {
        require(subscription[msg.sender] == keccak256(abi.encode(chain, source, topic0, topic1, topic2, topic3)));
        delete subscription[msg.sender];
    }

    // forge-lint: disable-next-line(mixed-case-function)
    function requestCallbackV_1_0(CallbackConfig calldata config) external {
        requester = msg.sender;
        request = config;
    }

    function lastRequest() external view returns (CallbackConfig memory) {
        return request;
    }
}

abstract contract SpikeTestBase {
    Vm internal constant VM = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));
    address internal constant SYSTEM = 0x8888888888888888888888888888888888888888;
    uint256 internal constant LASNA = 5_318_007;
    uint256 internal constant BASE_SEPOLIA = 84_532;
    uint256 internal constant UNICHAIN_SEPOLIA = 1_301;

    function signalLog(SpikeOrigin origin) internal returns (IOmniSystem.LogRecord memory log) {
        VM.recordLogs();
        origin.emitSignal(42);
        Vm.Log[] memory logs = VM.getRecordedLogs();
        require(logs.length == 1 && logs[0].topics.length == 2);
        log.chainId = BASE_SEPOLIA;
        log.contractAddress = logs[0].emitter;
        log.topic0 = uint256(logs[0].topics[0]);
        log.topic1 = uint256(logs[0].topics[1]);
        log.data = logs[0].data;
        log.opCode = logs[0].topics.length;
        log.txHash = 100;
        log.logIndex = 2;
    }
}

contract OmniSpikeTest is SpikeTestBase {
    address private constant CALLBACK_PROXY = address(0xBEEF);
    address private constant OTHER_OWNER = address(0xCAFE);

    LocalSystem private system;
    SpikeOrigin private origin;
    SpikeDestination private destination;
    SpikeFactory private factory;
    SpikeWorkflow private first;

    function setUp() public {
        VM.chainId(LASNA);
        VM.etch(SYSTEM, address(new LocalSystem()).code);
        system = LocalSystem(SYSTEM);
        origin = new SpikeOrigin();
        destination = new SpikeDestination(CALLBACK_PROXY);
        factory = new SpikeFactory();
        first = factory.create(BASE_SEPOLIA, address(origin), BASE_SEPOLIA, address(destination), 0);
        destination.setAllowed(address(first), true);
    }

    function testFactoryRecordsExplicitOwnerAndChildSubscribes() public {
        VM.deal(OTHER_OWNER, 1 ether);
        VM.prank(OTHER_OWNER);
        SpikeWorkflow child =
            factory.create{value: 1 ether}(BASE_SEPOLIA, address(origin), UNICHAIN_SEPOLIA, address(destination), 0);

        require(child.owner() == OTHER_OWNER && address(child).balance == 1 ether);
        require(factory.workflowCount(OTHER_OWNER) == 1 && factory.workflowAt(OTHER_OWNER, 0) == child);
        require(
            system.subscription(address(child)) != bytes32(0) && system.subscription(address(factory)) == bytes32(0)
        );
    }

    function testSignalProducesRequestAndOneDestinationOutcome() public {
        IOmniSystem.LogRecord memory log = signalLog(origin);
        VM.prank(SYSTEM);
        first.react(log);

        IOmniSystem.CallbackConfig memory request = system.lastRequest();
        bytes32 executionId = keccak256(abi.encode(LASNA, address(first), BASE_SEPOLIA, log.txHash, log.logIndex));
        require(system.requester() == address(first));
        require(request.chainId == BASE_SEPOLIA && request.recipient == address(destination));
        require(
            keccak256(request.payload)
                == keccak256(abi.encodeCall(SpikeDestination.record, (address(0), executionId, uint256(42))))
        );

        // This simulates protocol injection. Live delivery must establish the actual injected address.
        VM.prank(CALLBACK_PROXY);
        destination.record(address(first), executionId, 42);
        require(destination.processed(address(first), executionId));

        VM.prank(CALLBACK_PROXY);
        VM.expectRevert(SpikeDestination.DuplicateExecution.selector);
        destination.record(address(first), executionId, 42);
    }

    function testRejectsForgedDirectCallAndIsolatesSiblingIdentity() public {
        SpikeWorkflow sibling = factory.create(BASE_SEPOLIA, address(origin), BASE_SEPOLIA, address(destination), 0);
        bytes32 executionId = bytes32(uint256(123));

        VM.expectRevert(SpikeFeePayer.Unauthorized.selector);
        destination.record(address(first), executionId, 42);

        VM.prank(CALLBACK_PROXY);
        VM.expectRevert(SpikeFeePayer.Unauthorized.selector);
        destination.record(address(sibling), executionId, 42);

        destination.setAllowed(address(sibling), true);
        VM.prank(CALLBACK_PROXY);
        destination.record(address(sibling), executionId, 42);
        require(destination.processed(address(sibling), executionId));
        require(!destination.processed(address(first), executionId));

        destination.setAllowed(address(sibling), false);
        VM.prank(CALLBACK_PROXY);
        VM.expectRevert(SpikeFeePayer.Unauthorized.selector);
        destination.record(address(sibling), bytes32(uint256(124)), 42);
    }

    function testRejectsWrongReactionCallerAndSource() public {
        IOmniSystem.LogRecord memory log = signalLog(origin);
        VM.expectRevert(SpikeFeePayer.Unauthorized.selector);
        first.react(log);

        log.chainId = UNICHAIN_SEPOLIA;
        VM.prank(SYSTEM);
        VM.expectRevert(SpikeWorkflow.UnexpectedLog.selector);
        first.react(log);
    }

    function testCronGatesOnTimestampAndUnsubscribesAfterRequest() public {
        uint256 startsAt = block.timestamp + 60;
        SpikeWorkflow scheduled = factory.create(0, address(0), BASE_SEPOLIA, address(destination), startsAt);
        IOmniSystem.LogRecord memory log;
        log.chainId = LASNA;
        log.contractAddress = scheduled.CRON_SOURCE();
        log.topic0 = scheduled.CRON_TOPIC();
        log.opCode = 2;
        log.topic1 = 10;
        log.txHash = 101;

        VM.prank(SYSTEM);
        scheduled.react(log);
        require(system.requester() == address(0) && scheduled.active());

        VM.warp(startsAt);
        VM.prank(SYSTEM);
        scheduled.react(log);
        require(system.requester() == address(scheduled) && !scheduled.active());
        require(system.subscription(address(scheduled)) == bytes32(0));
    }

    function testOnlyOwnerCanStopAndOnlyProviderCanDebit() public {
        VM.prank(OTHER_OWNER);
        VM.expectRevert(SpikeFeePayer.Unauthorized.selector);
        first.stop();

        VM.deal(address(first), 1 ether);
        VM.expectRevert(SpikeFeePayer.Unauthorized.selector);
        first.pay(1 ether);
        require(address(first).balance == 1 ether);

        first.stop();
        require(!first.active() && system.subscription(address(first)) == bytes32(0));
    }
}

interface IOmniForkSystem {
    function INJ_ADDR() external view returns (address);
    function depositTo(address target) external payable;
    function reserves(address target) external view returns (uint256);
    function trigger(address reactive, IOmniSystem.LogRecord calldata log) external;
}

contract LasnaForkTest is SpikeTestBase {
    function testRealSystemAcceptsFactoryChildSubscriptionFundingAndCallbackRequest() public {
        VM.skip(block.chainid != LASNA || SYSTEM.code.length == 0);

        SpikeOrigin origin = new SpikeOrigin();
        SpikeFactory factory = new SpikeFactory();
        address target = address(0xCAFE);

        VM.recordLogs();
        SpikeWorkflow child = factory.create(BASE_SEPOLIA, address(origin), BASE_SEPOLIA, target, 0);
        Vm.Log[] memory logs = VM.getRecordedLogs();
        require(logs.length == 2);
        require(logs[0].emitter == SYSTEM);
        require(logs[0].topics[0] == keccak256("Subscribe(address,uint256,address,uint256,uint256,uint256,uint256)"));
        require(logs[0].topics[1] == bytes32(uint256(uint160(address(child)))));
        require(child.owner() == address(this) && factory.workflowAt(address(this), 0) == child);

        IOmniForkSystem liveSystem = IOmniForkSystem(SYSTEM);
        VM.deal(address(this), 1 ether);
        liveSystem.depositTo{value: 1 ether}(address(child));
        uint256 fundedReserves = liveSystem.reserves(address(child));
        require(fundedReserves == 1 ether);

        IOmniSystem.LogRecord memory log = signalLog(origin);
        address injected = liveSystem.INJ_ADDR();
        VM.txGasPrice(100 gwei);
        VM.recordLogs();
        VM.prank(injected);
        liveSystem.trigger{gas: 900_000}(address(child), log);
        logs = VM.getRecordedLogs();
        require(logs.length >= 2 && logs[0].emitter == SYSTEM);
        require(logs[0].topics[0] == keccak256("CallbackRequest(uint256,address,address,uint8,bytes)"));
        require(logs[0].topics[2] == bytes32(uint256(uint160(address(child)))));
        require(liveSystem.reserves(address(child)) < fundedReserves);
    }
}
