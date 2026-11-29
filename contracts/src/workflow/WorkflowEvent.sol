// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.29;

import {IOmniSystem} from "../omni/IOmniSystem.sol";

library WorkflowEvent {
    uint256 internal constant IGNORE = 0xa65f96fc951c35ead38878e0f0b7a3c744a6f5ccc1476b313353ce31712313ad;
    uint256 internal constant INDEXED = 16;
    uint256 internal constant FIELD_BITS = 5;

    struct Filter {
        uint256 chainId;
        address emitter;
        uint256 signature;
        uint256 mask;
        uint256[3] topics;
        uint256 layout;
        uint256 portCount;
    }

    struct Values {
        bytes32[8] words;
        uint8[8] kinds;
    }

    function read(uint256 layout, IOmniSystem.LogRecord calldata log)
        internal
        pure
        returns (bool valid, Values memory values)
    {
        uint256[3] memory topics = [log.topic1, log.topic2, log.topic3];
        uint256 topicIndex;
        uint256 offset;
        for (uint256 port; layout != 0; ++port) {
            uint8 descriptor = uint8(layout & 31);
            uint8 kind = descriptor & 15;
            bytes32 word;
            if (descriptor & INDEXED != 0) {
                word = bytes32(topics[topicIndex++]);
            } else {
                if (log.data.length < offset + 32) return (false, values);
                word = bytes32(log.data[offset:offset + 32]);
                offset += 32;
            }

            if ((kind == 2 && uint256(word) > type(uint160).max) || (kind == 3 && uint256(word) > 1)) {
                return (false, values);
            }
            values.words[port] = word;
            values.kinds[port] = kind;
            layout >>= FIELD_BITS;
        }
        if (log.opCode != topicIndex + 1 || log.data.length != offset) return (false, values);
        for (; topicIndex < topics.length; ++topicIndex) {
            if (topics[topicIndex] != 0) return (false, values);
        }
        return (true, values);
    }
}
