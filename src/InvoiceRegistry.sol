// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.36;
import {Invoice, InvoiceStatus} from "./InvoiceTypes.sol";

contract InvoiceRegistry {

    mapping(uint => Invoice) public invoices;
    uint public nextInvoiceId;

    event InvoiceCreated(
        uint indexed invoiceId, 
        address indexed supplier,
        address indexed customer
    );
    event InvoiceCancelled(uint indexed invoiceId);
    event InvoicePaid(uint indexed invoiceId);

    function createInvoice(
        address customer,
        uint amount,
        uint dueDate
    ) external {
        uint invoiceId = nextInvoiceId++;

        invoices[invoiceId] = Invoice({
            supplier: msg.sender,
            customer: customer,
            amount: amount,
            dueDate: dueDate,
            status: InvoiceStatus.Created
        });

        emit InvoiceCreated(invoiceId, msg.sender, customer);
    }

    function cancelInvoice(uint invoiceId) external {
        invoices[invoiceId].status = InvoiceStatus.Cancelled;

        emit InvoiceCancelled(invoiceId);
    }

    function getInvoice(uint invoiceId)
        internal
        view
        returns (Invoice memory) {
        return invoices[invoiceId];
    }

    function markInvoiceAsPaid(uint invoiceId) external {
        invoices[invoiceId].status = InvoiceStatus.Paid;
    }

}