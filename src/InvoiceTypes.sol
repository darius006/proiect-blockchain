// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

enum InvoiceStatus {
    Created,
    Paid,
    Cancelled,
    Expired
}

struct Invoice {
    address supplier;
    address customer;
    uint256 amount;
    uint256 dueDate;
    uint256 lateFee;
    InvoiceStatus status;
}
