// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.29;

import {ExactToken} from "./ExactToken.sol";

contract SavingsVault {
    error InvalidDeposit();
    error InvalidWithdrawal();
    error ReentrantCall();

    event Deposited(address indexed owner, address indexed token, address indexed depositor, uint256 amount);
    event Withdrawn(address indexed owner, address indexed token, uint256 amount);

    mapping(address owner => mapping(address token => uint256)) public balanceOf;
    uint256 private lock = 1;

    modifier nonReentrant() {
        if (lock != 1) revert ReentrantCall();
        lock = 2;
        _;
        lock = 1;
    }

    function depositFor(address owner, address token, uint256 amount) external nonReentrant {
        if (owner == address(0) || amount == 0) revert InvalidDeposit();
        ExactToken.move(token, msg.sender, address(this), amount);
        balanceOf[owner][token] += amount;
        emit Deposited(owner, token, msg.sender, amount);
    }

    function withdraw(address token, uint256 amount) external nonReentrant {
        uint256 balance = balanceOf[msg.sender][token];
        if (amount == 0 || amount > balance) revert InvalidWithdrawal();
        balanceOf[msg.sender][token] = balance - amount;
        ExactToken.move(token, address(this), msg.sender, amount);
        emit Withdrawn(msg.sender, token, amount);
    }
}
