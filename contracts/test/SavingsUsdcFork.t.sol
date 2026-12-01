// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.29;

import {SavingsVault} from "../src/workflow/SavingsVault.sol";
import {ActionExecutor} from "../src/workflow/ActionExecutor.sol";
import {IActionExecutorV1, WorkflowV1} from "../src/workflow/WorkflowV1.sol";
import {IOmniSystem} from "../src/omni/IOmniSystem.sol";
import {IBaseCallbackFork} from "./WorkflowRuntime.t.sol";

interface SavingsForkVm {
    function envOr(string calldata name, string calldata defaultValue) external returns (string memory);
    function createSelectFork(string calldata url, uint256 blockNumber) external returns (uint256);
    function skip(bool skipTest) external;
    function record() external;
    function accesses(address target) external returns (bytes32[] memory reads, bytes32[] memory writes);
    function load(address target, bytes32 slot) external view returns (bytes32);
    function store(address target, bytes32 slot, bytes32 value) external;
    function deal(address account, uint256 balance) external;
    function prank(address sender) external;
    function txGasPrice(uint256 price) external;
}

interface SavingsForkToken {
    function balanceOf(address account) external view returns (uint256);
    function allowance(address owner, address spender) external view returns (uint256);
    function approve(address spender, uint256 amount) external returns (bool);
}

contract SavingsUsdcForkTest {
    SavingsForkVm private constant VM = SavingsForkVm(address(uint160(uint256(keccak256("hevm cheat code")))));
    SavingsForkToken private constant TOKEN = SavingsForkToken(0x036CbD53842c5426634e7929541eC2318f3dCF7e);
    SavingsVault private constant VAULT = SavingsVault(0xBc93D7302967fF55CE66fBEB4F01dC7e6Fd90A8a);
    address private constant PROXY = 0x476F44b11F5C942c58f4c8E3d0300E5710743585;
    address private constant RELAY = 0xF9F61C1D3325e2d4aBb55dd9e0Db84F7A0D914B0;
    address private constant CHILD = address(0x1234);

    function testBaseSepoliaUsdcDepositAndWithdrawal() external {
        string memory rpc = VM.envOr("WHEN_BASE_SEPOLIA_FORK_URL", string(""));
        if (bytes(rpc).length == 0) VM.skip(true);
        VM.createSelectFork(rpc, 65_775_544);
        require(block.chainid == 84532 && address(VAULT).code.length > 0);

        // Fund only this fork's test account, preserving all other recorded storage slots.
        VM.record();
        TOKEN.balanceOf(address(this));
        (bytes32[] memory reads,) = VM.accesses(address(TOKEN));
        bool funded;
        for (uint256 i = 0; i < reads.length; i++) {
            bytes32 oldValue = VM.load(address(TOKEN), reads[i]);
            if (oldValue != bytes32(0)) continue;
            VM.store(address(TOKEN), reads[i], bytes32(uint256(1_000_000)));
            if (TOKEN.balanceOf(address(this)) == 1_000_000) {
                funded = true;
                break;
            }
            VM.store(address(TOKEN), reads[i], oldValue);
        }
        require(funded, "Could not identify fork balance storage");
        bytes32 configHash = keccak256("automatic savings fork");
        bytes32 executionId = keccak256("USDC savings deposit");
        WorkflowV1.Policy[] memory policies = new WorkflowV1.Policy[](1);
        policies[0] = WorkflowV1.Policy(2, 1, address(TOKEN), 6, address(VAULT), 600_000, 1_000_000);
        VM.deal(address(this), 1 ether);
        ActionExecutor executor =
            new ActionExecutor{value: 0.0001 ether}(address(this), CHILD, configHash, false, policies, address(VAULT));
        require(TOKEN.approve(address(executor), 600_000));
        require(TOKEN.allowance(address(this), address(executor)) == 600_000);

        uint256 vaultBefore = TOKEN.balanceOf(address(VAULT));
        WorkflowV1.Action[] memory actions = new WorkflowV1.Action[](1);
        actions[0] = WorkflowV1.Action(WorkflowV1.DEPOSIT, 0, 600_000, 0, 0, 0, 0);
        bytes memory payload =
            abi.encodeCall(IActionExecutorV1.execute, (CHILD, executionId, configHash, false, actions));
        IOmniSystem.CallbackConfig memory callback =
            IOmniSystem.CallbackConfig(84532, address(executor), 500_000, payload);
        VM.txGasPrice(6 gwei / 1000);
        VM.prank(RELAY);
        IBaseCallbackFork(PROXY).deliverCallback{gas: 500_000}(0, abi.encode(callback));
        require(executor.processed(executionId) && executor.remainingBudget(0) == 400_000);
        require(TOKEN.allowance(address(this), address(executor)) == 0);
        require(TOKEN.allowance(address(executor), address(VAULT)) == 0);
        require(TOKEN.balanceOf(address(executor)) == 0);
        require(TOKEN.balanceOf(address(this)) == 400_000);
        require(TOKEN.balanceOf(address(VAULT)) == vaultBefore + 600_000);
        require(VAULT.balanceOf(address(this), address(TOKEN)) == 600_000);
        VAULT.withdraw(address(TOKEN), 600_000);
        require(TOKEN.balanceOf(address(this)) == 1_000_000);
        require(TOKEN.balanceOf(address(VAULT)) == vaultBefore);
        require(VAULT.balanceOf(address(this), address(TOKEN)) == 0);
    }
}
