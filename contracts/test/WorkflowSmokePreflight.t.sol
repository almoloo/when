// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.29;

import {SmokeConfig} from "../script/SmokeConfig.sol";
import {IOmniSystem} from "../src/omni/IOmniSystem.sol";
import {Workflow} from "../src/workflow/Workflow.sol";
import {WorkflowFactory} from "../src/workflow/WorkflowFactory.sol";
import {WorkflowV1} from "../src/workflow/WorkflowV1.sol";
import {IOmniForkSystem} from "./OmniSpike.t.sol";
import {WorkflowRuntimeTestBase} from "./WorkflowRuntime.t.sol";

contract WorkflowSmokePreflightTest is WorkflowRuntimeTestBase {
    address private constant BASE_TOKEN = 0x5803f187B937331a038011B8801cc8E5C9cfC21c;
    address private constant OWNER = 0x4263F62504C5d70248f98dC2F6007839A2F6aaB3;
    address private constant CRON_EMITTER = 0x0000000000000000000000000000000000fffFfF;

    function testLasnaForkPreflightsScheduledAndCrossChainSmoke() external {
        VM.skip(block.chainid != LASNA || SYSTEM.code.length == 0);
        VM.deal(OWNER, 1 ether);
        SmokeConfig builder = new SmokeConfig();

        // forge-lint: disable-next-line(unsafe-typecast)
        uint64 start = uint64(block.timestamp);
        VM.prank(OWNER);
        WorkflowFactory factory = new WorkflowFactory();
        Workflow scheduled = _start(factory, builder.schedule(start));
        Workflow spend = _start(factory, builder.transfer(OWNER, BASE_TOKEN, address(0x4444)));
        require(scheduled.destinationChainId() == BASE && spend.destinationChainId() == 1_301);

        IOmniSystem.LogRecord memory tick;
        tick.chainId = LASNA;
        tick.contractAddress = CRON_EMITTER;
        tick.topic0 = uint256(keccak256("Cron10(uint256)"));
        tick.topic1 = block.number - block.number % 10;
        tick.blockNumber = tick.topic1;
        tick.opCode = 2;
        tick.txHash = 1;
        _trigger(scheduled, tick);

        IOmniSystem.LogRecord memory received;
        received.chainId = BASE;
        received.contractAddress = BASE_TOKEN;
        received.topic0 = TRANSFER;
        received.topic1 = uint256(uint160(OWNER));
        received.topic2 = received.topic1;
        received.opCode = 3;
        received.txHash = 2;
        received.data = abi.encode(uint256(1));
        _trigger(spend, received);
    }

    function _start(WorkflowFactory factory, bytes memory config) private returns (Workflow child) {
        VM.prank(OWNER);
        child = Workflow(payable(factory.create(config)));
        require(child.owner() == OWNER && child.configHash() == keccak256(config));
        VM.prank(OWNER);
        IOmniForkSystem(SYSTEM).depositTo{value: 0.06 ether}(address(child));
        VM.prank(OWNER);
        child.activate(address(0xCAFE)); // Unsigned Lasna simulation needs only the destination address shape.
    }

    function _trigger(Workflow child, IOmniSystem.LogRecord memory log) private {
        IOmniForkSystem system = IOmniForkSystem(SYSTEM);
        VM.txGasPrice(100 gwei);
        VM.prank(system.INJ_ADDR());
        system.trigger{gas: 900_000}(address(child), log);
        require(child.requestedCount() == 1 && child.status() == WorkflowV1.Status.Ended);
        require(system.reserves(address(child)) < 0.06 ether);
    }
}
