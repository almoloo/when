// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.29;

library WorkflowConfigStorage {
    uint256 private constant OUT_OF_LINE = 65_535;

    // ABI headers, block IDs and most operand metadata fit in 16 bits.
    // Reserve one marker for full-width words and store those in program order.
    struct StoredConfig {
        uint256 length;
        uint256[] packedWords;
        bytes32[] largeWords;
    }

    function store(StoredConfig storage stored, bytes memory encoded) internal {
        stored.length = encoded.length;
        uint256 wordCount = encoded.length / 32;
        uint256[] memory packedWords = new uint256[]((wordCount + 15) / 16);
        for (uint256 i; i < wordCount; ++i) {
            uint256 word;
            assembly ("memory-safe") {
                word := mload(add(add(encoded, 32), mul(i, 32)))
            }
            if (word >= OUT_OF_LINE) {
                stored.largeWords.push(bytes32(word));
                word = OUT_OF_LINE;
            }
            packedWords[i / 16] |= word << ((i % 16) * 16);
        }
        stored.packedWords = packedWords;
    }

    function read(StoredConfig storage stored) internal view returns (bytes memory encoded) {
        uint256 length = stored.length;
        encoded = new bytes(length);
        uint256[] memory packedWords = stored.packedWords;
        bytes32[] storage largeWords = stored.largeWords;
        // The encoder appends exactly one large word for each marker.
        assembly ("memory-safe") {
            mstore(0, largeWords.slot)
            let nextSlot := keccak256(0, 32)
            let output := add(encoded, 32)
            let wordCount := div(length, 32)
            for { let i := 0 } lt(i, wordCount) { i := add(i, 1) } {
                let packed := mload(add(add(packedWords, 32), mul(shr(4, i), 32)))
                let word := and(shr(mul(and(i, 15), 16), packed), OUT_OF_LINE)
                if eq(word, OUT_OF_LINE) {
                    word := sload(nextSlot)
                    nextSlot := add(nextSlot, 1)
                }
                mstore(add(output, mul(i, 32)), word)
            }
        }
    }
}
