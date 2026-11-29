// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.29;

// Disposable test token for C1 origin-event and prefunded transfer smoke runs.
contract SmokeToken {
    error WrongChain();
    error InvalidRecipient();
    error InsufficientBalance();

    event Transfer(address indexed from, address indexed to, uint256 amount);

    uint8 public constant decimals = 6;
    uint256 public constant totalSupply = 1_000_000;
    mapping(address account => uint256) public balanceOf;

    constructor() {
        if (block.chainid != 84_532 && block.chainid != 1_301) revert WrongChain();
        balanceOf[msg.sender] = totalSupply;
        emit Transfer(address(0), msg.sender, totalSupply);
    }

    function transfer(address to, uint256 amount) external returns (bool) {
        if (to == address(0)) revert InvalidRecipient();
        uint256 balance = balanceOf[msg.sender];
        if (balance < amount) revert InsufficientBalance();
        balanceOf[msg.sender] = balance - amount;
        balanceOf[to] += amount;
        emit Transfer(msg.sender, to, amount);
        return true;
    }
}
