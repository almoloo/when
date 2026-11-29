// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.29;

// Omni v0.1.0 system ABI used on Lasna.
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
