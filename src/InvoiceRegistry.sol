// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.36;

contract InvoiceRegistry {

    struct Invoice {
        uint256 id;
        address supplier;
        address customer;
        uint256 amount;
        uint256 dueDate;
        InvoiceStatus status;
    }

    enum InvoiceStatus {
        Created,
        Paid,
        Cancelled,
        Expired
    }

    event InvoiceCreated(uint256 indexed invoiceId, address indexed supplier);
    event InvoiceCancelled(uint256 indexed invoiceId);
    event InvoicePaid(uint256 indexed invoiceId);

    function createInvoice(
        address customer,
        uint256 amount,
        uint256 dueDate
    ) external {

    }

    function cancelInvoice(uint256 invoiceId) external {

    }

    function getInvoice(uint256 invoiceId)
        external
        view
        returns (Invoice memory) {

    }

    function markInvoiceAsPaid(uint256 invoiceId) external {

    }

}