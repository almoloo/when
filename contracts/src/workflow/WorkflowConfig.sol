// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.29;

import {WorkflowData} from "./WorkflowData.sol";
import {WorkflowEvent} from "./WorkflowEvent.sol";
import {WorkflowPolicy} from "./WorkflowPolicy.sol";
import {WorkflowV1} from "./WorkflowV1.sol";

library WorkflowConfig {
    error InvalidConfig();
    error UnsupportedOpcode(uint8 opcode);

    uint256 private constant LASNA = 5_318_007;
    address private constant CRON_EMITTER = 0x0000000000000000000000000000000000fffFfF;
    uint256 private constant MAX_SCHEDULE_START = 9_007_199_254_740_991; // V1 TypeScript safe integer bound.
    uint256 private constant BASE_SEPOLIA = 84_532;
    uint256 private constant UNICHAIN_SEPOLIA = 1_301;

    struct ValueType {
        uint8 kind;
        bytes32 asset;
    }

    struct Scope {
        WorkflowV1.Instruction[] instructions;
        ValueType[] eventTypes;
        ValueType[] outputs;
        WorkflowV1.Policy[] policies;
        uint64 destinationChainId;
        uint256 usedPolicies;
    }

    function decode(bytes memory encoded, address owner)
        internal
        pure
        returns (WorkflowV1.Config memory decoded, WorkflowEvent.Filter memory filter, uint256 actionCount)
    {
        if (encoded.length > WorkflowV1.MAX_CONFIG_BYTES) revert InvalidConfig();
        decoded = abi.decode(encoded, (WorkflowV1.Config));
        if (decoded.version != WorkflowV1.VERSION || keccak256(abi.encode(decoded)) != keccak256(encoded)) {
            revert InvalidConfig();
        }

        WorkflowV1.Instruction[] memory instructions = decoded.instructions;
        if (instructions.length < 2 || instructions.length > WorkflowV1.MAX_BLOCKS) {
            revert InvalidConfig();
        }
        WorkflowV1.Instruction memory trigger = instructions[0];
        filter = _eventFilter(trigger);

        actionCount = _validateSteps(decoded, _eventTypes(trigger, filter), owner);
        uint256 destination = decoded.destinationChainId;
        if (actionCount == 0) {
            if (destination != 0 || instructions[instructions.length - 1].opcode != WorkflowV1.PAUSE) {
                revert InvalidConfig();
            }
        } else if (destination != BASE_SEPOLIA && (destination != UNICHAIN_SEPOLIA || filter.chainId == LASNA)) {
            revert InvalidConfig();
        }
    }

    function _validateSteps(WorkflowV1.Config memory config, ValueType[] memory eventTypes, address owner)
        private
        pure
        returns (uint256 actionCount)
    {
        WorkflowV1.Instruction[] memory instructions = config.instructions;
        WorkflowV1.Policy[] memory policies = config.policies;
        if (policies.length > WorkflowV1.MAX_POLICIES) revert InvalidConfig();
        for (uint256 i; i < policies.length; ++i) {
            WorkflowV1.Policy memory policy = policies[i];
            if (
                !WorkflowPolicy.validLimits(policy)
                    || (policy.funding == WorkflowPolicy.ALLOWANCE && WorkflowPolicy.isSelfTransfer(policy, owner))
            ) {
                revert InvalidConfig();
            }
        }
        Scope memory scope = Scope(
            instructions, eventTypes, new ValueType[](instructions.length), policies, config.destinationChainId, 0
        );
        for (uint256 i = 1; i < instructions.length; ++i) {
            uint16 id = instructions[i].id;
            if (id == 0 || WorkflowData.instructionIndex(instructions, i, id) != i) revert InvalidConfig();
        }
        uint256 actions = _validateRange(scope, 1, instructions.length, 0);
        if (scope.usedPolicies != (1 << policies.length) - 1) revert InvalidConfig();
        return actions;
    }

    function _validateRange(Scope memory scope, uint256 start, uint256 end, uint256 depth)
        private
        pure
        returns (uint256 actionCount)
    {
        for (uint256 i = start; i < end; ++i) {
            WorkflowV1.Instruction memory step = scope.instructions[i];
            uint8 opcode = step.opcode;
            bytes32[] memory args = step.args;
            if (opcode == WorkflowV1.IF) {
                (uint256 branchEnd, uint256 branchActions) = _validateBranches(scope, i, end, depth);
                actionCount += branchActions;
                i = branchEnd - 1;
            } else if (opcode == WorkflowV1.COOLDOWN) {
                if (args.length != 1 || args[0] == 0 || uint256(args[0]) > type(uint32).max) revert InvalidConfig();
            } else if (opcode == WorkflowV1.PAUSE) {
                if (depth != 0 || i != end - 1 || args.length != 0) revert InvalidConfig();
            } else if (opcode == WorkflowV1.TRANSFER || opcode == WorkflowV1.DEPOSIT) {
                _validateSpend(scope, i, opcode, args);
                ++actionCount;
            } else if (opcode == WorkflowV1.ALERT) {
                if ((args.length != 2 && args.length != 8) || uint256(args[0]) > type(uint32).max) {
                    revert InvalidConfig();
                }
                if (args.length == 8) _operand(scope, i, 2);
                ++actionCount;
            } else if (opcode == WorkflowV1.GET_EVENT_DATA) {
                if (args.length != 1 || uint256(args[0]) >= scope.eventTypes.length) revert InvalidConfig();
                scope.outputs[i] = scope.eventTypes[uint256(args[0])];
            } else if (opcode == WorkflowV1.SET_VARIABLE) {
                if (args.length != 7 || args[0] == 0) revert InvalidConfig();
                scope.outputs[i] = _operand(scope, i, 1);
            } else if (opcode == WorkflowV1.CALCULATE || opcode == WorkflowV1.COMPARE) {
                scope.outputs[i] = _operatorType(scope, i, opcode);
            } else {
                revert UnsupportedOpcode(opcode);
            }
        }
        if (actionCount > WorkflowV1.MAX_ACTIONS) revert InvalidConfig();
        if (depth != 0) {
            for (uint256 i = start; i < end; ++i) {
                scope.outputs[i] = ValueType(0, 0);
            }
        }
    }

    function _validateSpend(Scope memory scope, uint256 index, uint8 opcode, bytes32[] memory args) private pure {
        if (args.length != 7) revert InvalidConfig();
        uint256 policyIndex = uint256(args[0]);
        if (policyIndex >= scope.policies.length) revert InvalidConfig();
        WorkflowV1.Policy memory policy = scope.policies[policyIndex];
        if (policy.kind != WorkflowPolicy.kindForAction(opcode)) revert InvalidConfig();
        ValueType memory amount = _operand(scope, index, 1);
        bytes32 asset = _asset(
            bytes32(uint256(scope.destinationChainId)),
            bytes32(uint256(uint160(policy.token))),
            bytes32(uint256(policy.decimals))
        );
        if (amount.kind != WorkflowData.AMOUNT || amount.asset != asset) revert InvalidConfig();
        scope.usedPolicies |= 1 << policyIndex;
    }

    function _validateBranches(Scope memory scope, uint256 index, uint256 end, uint256 depth)
        private
        pure
        returns (uint256 elseEnd, uint256 actionCount)
    {
        bytes32[] memory args = scope.instructions[index].args;
        if (depth >= WorkflowV1.MAX_DEPTH || args.length != 8 || _operand(scope, index, 0).kind != WorkflowData.BOOL) {
            revert InvalidConfig();
        }
        uint256 start = index + 1;
        uint256 thenSize = uint256(args[6]);
        uint256 elseSize = uint256(args[7]);
        if (thenSize == 0 || thenSize > end - start || elseSize > end - start - thenSize) revert InvalidConfig();
        uint256 thenEnd = start + thenSize;
        elseEnd = thenEnd + elseSize;
        uint256 thenActions = _validateRange(scope, start, thenEnd, depth + 1);
        uint256 elseActions = _validateRange(scope, thenEnd, elseEnd, depth + 1);
        actionCount = thenActions > elseActions ? thenActions : elseActions;
    }

    function _eventTypes(WorkflowV1.Instruction memory trigger, WorkflowEvent.Filter memory filter)
        private
        pure
        returns (ValueType[] memory types)
    {
        types = new ValueType[](filter.portCount);
        if (trigger.opcode == WorkflowV1.SCHEDULED) {
            types[0].kind = WorkflowData.TIMESTAMP;
            types[1].kind = WorkflowData.UINT;
        } else {
            uint256 layout = filter.layout;
            for (uint256 i; i < types.length; ++i) {
                types[i].kind = uint8(layout & 15);
                layout >>= WorkflowEvent.FIELD_BITS;
            }
            if (trigger.opcode != WorkflowV1.CONTRACT_EVENT) {
                bytes32[] memory args = trigger.args;
                types[2].asset = _asset(args[0], args[1], args[2]);
            }
        }
    }

    function _operatorType(Scope memory scope, uint256 index, uint8 opcode) private pure returns (ValueType memory) {
        bytes32[] memory args = scope.instructions[index].args;
        if (args.length != 13) revert InvalidConfig();
        uint256 op = uint256(args[0]);
        ValueType memory left = _operand(scope, index, 1);
        ValueType memory right = _operand(scope, index, 7);
        bool arithmetic = left.kind == WorkflowData.UINT || left.kind == WorkflowData.AMOUNT
            || left.kind == WorkflowData.BASIS_POINTS;
        bool sameType = left.kind == right.kind && left.asset == right.asset;
        if (opcode == WorkflowV1.COMPARE) {
            if (op > 5 || !sameType || (op >= 2 && !arithmetic && left.kind != WorkflowData.TIMESTAMP)) {
                revert InvalidConfig();
            }
            return ValueType(WorkflowData.BOOL, 0);
        }
        if (op > 4 || !arithmetic) revert InvalidConfig();
        if (op < 2) {
            if (!sameType) revert InvalidConfig();
        } else {
            uint8 factorKind = op == 4 ? WorkflowData.BASIS_POINTS : WorkflowData.UINT;
            if (left.kind == WorkflowData.BASIS_POINTS || right.kind != factorKind) revert InvalidConfig();
            if (op == 3 && args[7] == 0 && args[9] == 0) revert InvalidConfig();
        }
        return left;
    }

    function _eventFilter(WorkflowV1.Instruction memory trigger)
        private
        pure
        returns (WorkflowEvent.Filter memory filter)
    {
        uint8 opcode = trigger.opcode;
        if (trigger.id == 0) revert InvalidConfig();
        bytes32[] memory args = trigger.args;
        if (opcode == WorkflowV1.SCHEDULED) return _scheduleFilter(args);
        if (opcode == WorkflowV1.CONTRACT_EVENT) {
            filter = _contractEventFilter(args);
        } else if (opcode >= WorkflowV1.TOKEN_RECEIVED && opcode <= WorkflowV1.TOKEN_APPROVAL) {
            filter = _tokenEventFilter(opcode, args);
        } else {
            revert UnsupportedOpcode(opcode);
        }
        // Base Sepolia is the only verified origin for these event routes.
        if (uint256(args[0]) != BASE_SEPOLIA || !_isNonzeroAddress(args[1])) {
            revert InvalidConfig();
        }
        filter.chainId = BASE_SEPOLIA;
        filter.emitter = address(uint160(uint256(args[1])));
    }

    function _scheduleFilter(bytes32[] memory args) private pure returns (WorkflowEvent.Filter memory filter) {
        if (
            args.length != 3 || args[0] == 0 || uint256(args[0]) > MAX_SCHEDULE_START || uint256(args[1]) < 10
                || uint256(args[1]) > type(uint32).max
        ) revert InvalidConfig();

        uint256 stride = uint256(args[2]);
        if (stride == 10) filter.signature = uint256(keccak256("Cron10(uint256)"));
        else if (stride == 100) filter.signature = uint256(keccak256("Cron100(uint256)"));
        else if (stride == 1000) filter.signature = uint256(keccak256("Cron1000(uint256)"));
        else revert InvalidConfig();

        filter.chainId = LASNA;
        filter.emitter = CRON_EMITTER;
        filter.layout = WorkflowData.UINT | WorkflowEvent.INDEXED; // The indexed block number delivered by Lasna.
        filter.portCount = 2; // Reaction timestamp followed by tick block number.
    }

    function _tokenEventFilter(uint8 opcode, bytes32[] memory args)
        private
        pure
        returns (WorkflowEvent.Filter memory filter)
    {
        bool approval = opcode == WorkflowV1.TOKEN_APPROVAL;
        if (args.length != (approval ? 5 : 4)) revert InvalidConfig();
        if (uint256(args[2]) > WorkflowPolicy.MAX_TOKEN_DECIMALS || !_isNonzeroAddress(args[3])) {
            revert InvalidConfig();
        }

        filter.signature = approval
            ? uint256(keccak256("Approval(address,address,uint256)"))
            : uint256(keccak256("Transfer(address,address,uint256)"));
        filter.portCount = 3;
        uint256 indexedAddress = WorkflowData.ADDRESS | WorkflowEvent.INDEXED;
        filter.layout = indexedAddress | (indexedAddress << WorkflowEvent.FIELD_BITS)
            | (uint256(WorkflowData.AMOUNT) << (2 * WorkflowEvent.FIELD_BITS));
        if (opcode == WorkflowV1.TOKEN_RECEIVED) {
            filter.mask = 2;
            filter.topics[1] = uint256(args[3]);
        } else {
            filter.mask = 1;
            filter.topics[0] = uint256(args[3]);
            if (approval && args[4] != 0) {
                if (!_isNonzeroAddress(args[4])) revert InvalidConfig();
                filter.mask = 3;
                filter.topics[1] = uint256(args[4]);
            }
        }
    }

    function _contractEventFilter(bytes32[] memory args) private pure returns (WorkflowEvent.Filter memory filter) {
        if (args.length < 7 || args.length > 15 || args[2] == 0) revert InvalidConfig();
        filter.signature = uint256(args[2]);
        filter.mask = uint256(args[3]);
        filter.portCount = args.length - 7;

        uint256 indexedCount;
        for (uint256 port; port < filter.portCount; ++port) {
            uint256 descriptor = uint256(args[port + 7]);
            uint256 kind = descriptor & ~WorkflowEvent.INDEXED;
            if (kind < 1 || kind > 4) revert InvalidConfig();
            if (descriptor & WorkflowEvent.INDEXED != 0) ++indexedCount;
            filter.layout |= descriptor << (port * WorkflowEvent.FIELD_BITS);
        }
        if (indexedCount > 3 || filter.mask >= 1 << indexedCount) revert InvalidConfig();
        for (uint256 i; i < filter.topics.length; ++i) {
            if (filter.mask & (1 << i) == 0 && args[i + 4] != 0) revert InvalidConfig();
            filter.topics[i] = uint256(args[i + 4]);
        }
    }

    function _operand(Scope memory scope, uint256 index, uint256 offset) private pure returns (ValueType memory) {
        bytes32[] memory args = scope.instructions[index].args;
        uint256 tag = uint256(args[offset]);
        uint256 kindOrId = uint256(args[offset + 1]);
        uint256 valueOrPort = uint256(args[offset + 2]);
        bytes32 chain = args[offset + 3];
        bytes32 token = args[offset + 4];
        bytes32 decimals = args[offset + 5];

        if (tag == 0 && kindOrId == WorkflowData.AMOUNT) {
            if (
                (uint256(chain) != BASE_SEPOLIA && uint256(chain) != UNICHAIN_SEPOLIA) || !_isNonzeroAddress(token)
                    || uint256(decimals) > WorkflowPolicy.MAX_TOKEN_DECIMALS
            ) revert InvalidConfig();
            return ValueType(WorkflowData.AMOUNT, _asset(chain, token, decimals));
        }
        if (chain != 0 || token != 0 || decimals != 0) revert InvalidConfig();
        if (tag == 1) {
            uint256 source = WorkflowData.instructionIndex(scope.instructions, index, kindOrId);
            if (source == 0 && valueOrPort < scope.eventTypes.length) return scope.eventTypes[valueOrPort];
            if (source >= index || valueOrPort != 0 || scope.outputs[source].kind == 0) revert InvalidConfig();
            return scope.outputs[source];
        }

        if (
            tag != 0 || kindOrId == 0 || kindOrId > WorkflowData.AMOUNT
                || (kindOrId == WorkflowData.ADDRESS && valueOrPort > type(uint160).max)
                || (kindOrId == WorkflowData.BOOL && valueOrPort > 1)
                || (kindOrId == WorkflowData.TIMESTAMP && valueOrPort > type(uint64).max)
                || (kindOrId == WorkflowData.BASIS_POINTS && valueOrPort > WorkflowData.BPS_SCALE)
        ) revert InvalidConfig();
        // The kind is bounded above.
        // forge-lint: disable-next-line(unsafe-typecast)
        return ValueType(uint8(kindOrId), 0);
    }

    function _asset(bytes32 chain, bytes32 token, bytes32 decimals) private pure returns (bytes32) {
        return keccak256(abi.encode(chain, token, decimals));
    }

    function _isNonzeroAddress(bytes32 word) private pure returns (bool) {
        return word != 0 && uint256(word) <= type(uint160).max;
    }
}
