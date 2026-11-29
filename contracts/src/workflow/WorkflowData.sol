// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.29;

import {WorkflowEvent} from "./WorkflowEvent.sol";
import {WorkflowV1} from "./WorkflowV1.sol";

library WorkflowData {
    uint8 internal constant UINT = 1;
    uint8 internal constant ADDRESS = 2;
    uint8 internal constant BOOL = 3;
    uint8 internal constant TIMESTAMP = 5;
    uint8 internal constant BASIS_POINTS = 6;
    uint8 internal constant AMOUNT = 7;
    uint256 internal constant BPS_SCALE = 10_000;

    struct Value {
        uint8 kind;
        bytes32 word;
    }

    struct Run {
        WorkflowEvent.Values eventValues;
        Value[] outputs;
        bytes indexById;
        WorkflowV1.Action[] actions;
        uint256 actionCount;
        uint256 cooldowns;
    }

    function instructionIndex(WorkflowV1.Instruction[] memory instructions, uint256 end, uint256 id)
        internal
        pure
        returns (uint256)
    {
        for (uint256 i = end; i != 0;) {
            --i;
            if (instructions[i].id == id) return i;
        }
        return end;
    }

    function evaluate(
        WorkflowV1.Instruction[] memory instructions,
        WorkflowEvent.Values memory eventValues,
        uint256 actionCount,
        mapping(uint256 position => uint256 until) storage cooldownUntil
    ) internal view returns (bool valid, WorkflowV1.Action[] memory actions, uint256 cooldowns) {
        Run memory run;
        run.eventValues = eventValues;
        run.outputs = new Value[](instructions.length);
        run.indexById = _indexById(instructions);
        actions = new WorkflowV1.Action[](actionCount);
        run.actions = actions;
        valid = _evaluateRange(run, instructions, 1, instructions.length, cooldownUntil);
        // Only the selected path contributes actions, up to the allocation bound.
        uint256 selected = run.actionCount;
        assembly ("memory-safe") {
            mstore(actions, selected)
        }
        return (valid, actions, run.cooldowns);
    }

    function _evaluateRange(
        Run memory run,
        WorkflowV1.Instruction[] memory instructions,
        uint256 start,
        uint256 end,
        mapping(uint256 position => uint256 until) storage cooldownUntil
    ) private view returns (bool) {
        for (uint256 i = start; i < end; ++i) {
            WorkflowV1.Instruction memory step = instructions[i];
            bytes32[] memory args = step.args;
            if (step.opcode == WorkflowV1.IF) {
                uint256 thenEnd = i + 1 + uint256(args[6]);
                uint256 elseEnd = thenEnd + uint256(args[7]);
                bool takeThen = _resolve(run, args, 0).word != 0;
                if (!_evaluateRange(
                        run, instructions, takeThen ? i + 1 : thenEnd, takeThen ? thenEnd : elseEnd, cooldownUntil
                    )) {
                    return false;
                }
                i = elseEnd - 1;
            } else if (step.opcode == WorkflowV1.COOLDOWN) {
                if (block.timestamp < cooldownUntil[i]) return false;
                run.cooldowns |= 1 << i;
            } else if (step.opcode == WorkflowV1.PAUSE) {
                break;
            } else if (step.opcode == WorkflowV1.GET_EVENT_DATA) {
                run.outputs[i] = _eventValue(run.eventValues, uint256(args[0]));
            } else if (step.opcode == WorkflowV1.SET_VARIABLE) {
                run.outputs[i] = _resolve(run, args, 1);
            } else if (step.opcode == WorkflowV1.TRANSFER || step.opcode == WorkflowV1.DEPOSIT) {
                uint256 amount = uint256(_resolve(run, args, 1).word);
                if (amount != 0) {
                    // The constructor bounds the policy index to the V1 policy array.
                    // forge-lint: disable-next-line(unsafe-typecast)
                    run.actions[run.actionCount++] =
                        WorkflowV1.Action(step.opcode, uint8(uint256(args[0])), amount, 0, 0, 0, 0);
                }
            } else if (step.opcode == WorkflowV1.ALERT) {
                Value memory detail;
                if (args.length == 8) detail = _resolve(run, args, 2);
                // The constructor validates alert codes and every operand before storing the config.
                // forge-lint: disable-next-line(unsafe-typecast)
                run.actions[run.actionCount++] = WorkflowV1.Action(
                    WorkflowV1.ALERT, 0, 0, uint32(uint256(args[0])), args[1], detail.kind, detail.word
                );
            } else {
                Value memory left = _resolve(run, args, 1);
                Value memory right = _resolve(run, args, 7);
                uint256 op = uint256(args[0]);
                if (step.opcode == WorkflowV1.COMPARE) {
                    run.outputs[i] =
                        Value(BOOL, bytes32(uint256(_compare(op, uint256(left.word), uint256(right.word)) ? 1 : 0)));
                } else {
                    (bool success, uint256 result) = _calculate(op, left, uint256(right.word));
                    if (!success) return false;
                    run.outputs[i] = Value(left.kind, bytes32(result));
                }
            }
        }
        return true;
    }

    function _indexById(WorkflowV1.Instruction[] memory instructions) private pure returns (bytes memory indices) {
        uint256 largestId;
        for (uint256 i; i < instructions.length; ++i) {
            if (instructions[i].id > largestId) largestId = instructions[i].id;
        }
        indices = new bytes(largestId + 1);
        for (uint256 i = 1; i < instructions.length; ++i) {
            // V1 permits at most 24 instruction positions. Index zero is the trigger.
            // forge-lint: disable-next-line(unsafe-typecast)
            indices[instructions[i].id] = bytes1(uint8(i));
        }
    }

    function _eventValue(WorkflowEvent.Values memory eventValues, uint256 port) private pure returns (Value memory) {
        return Value(eventValues.kinds[port], eventValues.words[port]);
    }

    function _resolve(Run memory run, bytes32[] memory args, uint256 offset) private pure returns (Value memory) {
        uint256 portOrWord = uint256(args[offset + 2]);
        if (args[offset] == 0) {
            // Literal kinds are validated at deployment.
            // forge-lint: disable-next-line(unsafe-typecast)
            return Value(uint8(uint256(args[offset + 1])), bytes32(portOrWord));
        }
        uint256 index = uint8(run.indexById[uint256(args[offset + 1])]);
        if (index == 0) return _eventValue(run.eventValues, portOrWord);
        return run.outputs[index];
    }

    function _compare(uint256 op, uint256 left, uint256 right) private pure returns (bool) {
        if (op == 0) return left == right;
        if (op == 1) return left != right;
        if (op == 2) return left > right;
        if (op == 3) return left >= right;
        if (op == 4) return left < right;
        return left <= right;
    }

    function _calculate(uint256 op, Value memory lhs, uint256 right) private pure returns (bool, uint256) {
        uint256 left = uint256(lhs.word);
        if (op == 0) {
            uint256 limit = lhs.kind == BASIS_POINTS ? BPS_SCALE : type(uint256).max;
            if (right > limit - left) return (false, 0);
            return (true, left + right);
        }
        if (op == 1) {
            if (right > left) return (false, 0);
            return (true, left - right);
        }
        if (op == 2) {
            if (right != 0 && left > type(uint256).max / right) return (false, 0);
            return (true, left * right);
        }
        if (op == 3) {
            if (right == 0) return (false, 0);
            return (true, left / right);
        }

        // The rate is at most 10,000. Split the amount to floor the exact product without overflowing.
        return (true, (left / BPS_SCALE) * right + ((left % BPS_SCALE) * right) / BPS_SCALE);
    }
}
