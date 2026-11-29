// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.29;

interface IERC20Transfer {
    function approve(address spender, uint256 amount) external returns (bool);
    function allowance(address owner, address spender) external view returns (uint256);
    function balanceOf(address account) external view returns (uint256);
    function transfer(address to, uint256 amount) external returns (bool);
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
}

library ExactToken {
    error TokenCallFailed();
    error InexactTransfer();

    function move(address token, address from, address to, uint256 amount) internal {
        if (from == to) revert InexactTransfer();
        uint256 fromBefore = _balanceOf(token, from);
        uint256 toBefore = _balanceOf(token, to);
        bytes memory callData = from == address(this)
            ? abi.encodeCall(IERC20Transfer.transfer, (to, amount))
            : abi.encodeCall(IERC20Transfer.transferFrom, (from, to, amount));
        _call(token, callData);
        uint256 fromAfter = _balanceOf(token, from);
        uint256 toAfter = _balanceOf(token, to);
        if (
            fromAfter > fromBefore || fromBefore - fromAfter != amount || toAfter < toBefore
                || toAfter - toBefore != amount
        ) {
            revert InexactTransfer();
        }
    }

    function setAllowance(address token, address spender, uint256 amount) internal {
        _call(token, abi.encodeCall(IERC20Transfer.approve, (spender, amount)));
        (bool ok, bytes memory data) =
            token.staticcall(abi.encodeCall(IERC20Transfer.allowance, (address(this), spender)));
        if (!ok || data.length != 32 || abi.decode(data, (uint256)) != amount) revert TokenCallFailed();
    }

    function _call(address token, bytes memory callData) private {
        (bool ok, bytes memory data) = token.call(callData);
        if (!ok || (data.length != 0 && (data.length != 32 || abi.decode(data, (uint256)) != 1))) {
            revert TokenCallFailed();
        }
    }

    function _balanceOf(address token, address account) private view returns (uint256) {
        (bool ok, bytes memory data) = token.staticcall(abi.encodeCall(IERC20Transfer.balanceOf, (account)));
        if (!ok || data.length != 32) revert TokenCallFailed();
        return abi.decode(data, (uint256));
    }
}
