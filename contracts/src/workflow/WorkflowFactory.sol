// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.29;

import {Workflow} from "./Workflow.sol";
import {IWorkflowFactoryV1} from "./WorkflowV1.sol";

contract WorkflowFactory is IWorkflowFactoryV1 {
    error WrongChain();

    mapping(address owner => address[]) private workflows;

    constructor() {
        if (block.chainid != 5_318_007) revert WrongChain();
    }

    function create(bytes calldata config) external payable returns (address workflow) {
        Workflow child = new Workflow{value: msg.value}(msg.sender, config);
        workflow = address(child);
        workflows[msg.sender].push(workflow);
        emit WorkflowCreated(msg.sender, workflow, child.configHash());
    }

    function workflowCount(address owner) external view returns (uint256) {
        return workflows[owner].length;
    }

    function workflowAt(address owner, uint256 index) external view returns (address) {
        return workflows[owner][index];
    }
}
