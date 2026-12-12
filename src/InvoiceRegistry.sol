// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.36;
import {Invoice, InvoiceStatus} from "./InvoiceTypes.sol";

contract InvoiceRegistry {
    mapping(uint256 => Invoice) public invoices;
    uint256 public nextInvoiceId;

    event InvoiceCreated(uint256 indexed invoiceId, address indexed supplier, address indexed customer);
    event InvoiceCancelled(uint256 indexed invoiceId);
    event InvoicePaid(uint256 indexed invoiceId);

    function createInvoice(address customer, uint256 amount, uint256 dueDate) external {
        uint256 invoiceId = nextInvoiceId++;

        invoices[invoiceId] = Invoice({
            supplier: msg.sender, customer: customer, amount: amount, dueDate: dueDate, status: InvoiceStatus.Created
        });

        emit InvoiceCreated(invoiceId, msg.sender, customer);
    }

    function cancelInvoice(uint256 invoiceId) external {
        invoices[invoiceId].status = InvoiceStatus.Cancelled;

        emit InvoiceCancelled(invoiceId);
    }

    function getInvoice(uint256 invoiceId) internal view returns (Invoice memory) {
        return invoices[invoiceId];
    }

    function markInvoiceAsPaid(uint256 invoiceId) external {
        invoices[invoiceId].status = InvoiceStatus.Paid;
    }
}
