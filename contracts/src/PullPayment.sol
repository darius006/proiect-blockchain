// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.36;

import "contracts/lib/openzeppelin-contracts/contracts/utils/ReentrancyGuard.sol";
import "contracts/lib/openzeppelin-contracts/contracts/access/Ownable.sol";

contract PullPayment is Ownable, ReentrancyGuard {
    mapping(address => uint256) public pendingPayments;

    address public paymentContract;

    event PaymentDeposited(address indexed supplier, uint256 amount);

    event PaymentWithdrawn(address indexed supplier, uint256 amount);

    constructor() Ownable(msg.sender) {}

    modifier onlyPaymentContract() {
        require(msg.sender == paymentContract, "Unauthorized");
        _;
    }

    function setPaymentContract(address _paymentContract) external onlyOwner {
        paymentContract = _paymentContract;
    }

    function deposit(address supplier) external payable onlyPaymentContract {
        pendingPayments[supplier] += msg.value;

        emit PaymentDeposited(supplier, msg.value);
    }

    function withdraw() external nonReentrant {
        uint256 amount = pendingPayments[msg.sender];

        require(amount > 0, "No funds available");

        pendingPayments[msg.sender] = 0;

        (bool success,) = payable(msg.sender).call{value: amount}("");

        require(success, "Transfer failed");

        emit PaymentWithdrawn(msg.sender, amount);
    }

    function getPendingPayment(address supplier) external view returns (uint256) {
        return pendingPayments[supplier];
    }
}
