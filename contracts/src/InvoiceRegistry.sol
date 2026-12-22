// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.36;
import {Invoice, InvoiceStatus} from "./InvoiceTypes.sol";

contract InvoiceRegistry {
    mapping(uint256 => Invoice) public invoices;
    uint256 public nextInvoiceId = 1;

    event InvoiceCreated(uint256 indexed invoiceId, address indexed supplier, address indexed customer);
    event InvoiceCancelled(uint256 indexed invoiceId);
    event InvoicePaid(uint256 indexed invoiceId);

    function createInvoice(address customer, uint256 amount, uint256 dueDate, uint256 lateFee) external {
        uint256 invoiceId = nextInvoiceId++;

        invoices[invoiceId] = Invoice({
            supplier: msg.sender,
            customer: customer,
            amount: amount,
            dueDate: dueDate,
            lateFee: lateFee,
            status: InvoiceStatus.Created
        });

        emit InvoiceCreated(invoiceId, msg.sender, customer);
    }

    function cancelInvoice(uint256 invoiceId) external {
        invoices[invoiceId].status = InvoiceStatus.Cancelled;

        emit InvoiceCancelled(invoiceId);
    }

    function getInvoice(uint256 invoiceId) external view returns (Invoice memory) {
        return invoices[invoiceId];
    }

    function markInvoiceAsPaid(uint256 invoiceId) external {
        invoices[invoiceId].status = InvoiceStatus.Paid;
    }

    function calculateFullPrice(uint256 amount, uint256 lateFee) internal pure returns (uint256) {
        return amount + amount * lateFee / 100;
    }

    function fullPrice(uint256 invoiceId) external view returns (uint256) {
        if (block.timestamp <= invoices[invoiceId].dueDate) {
            return invoices[invoiceId].amount;
        }
        return calculateFullPrice(invoices[invoiceId].amount, invoices[invoiceId].lateFee);
    }
}
