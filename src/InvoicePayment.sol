// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.36;
import {Invoice, InvoiceStatus} from "./InvoiceTypes.sol";

interface IInvoiceRegistry {
    function getInvoice(uint256 invoiceId) external view returns (Invoice memory);

    function markAsPaid(uint256 invoiceId) external;
}

interface IPullPayment {
    function deposit(address supplier) external payable;
}

contract InvoicePayment {
    mapping(address => uint256) public deposits;

    IInvoiceRegistry public invoiceRegistry;
    IPullPayment public pullPayment;

    constructor(address registryAddress, address pullPaymentAddress) {
        invoiceRegistry = IInvoiceRegistry(registryAddress);
        pullPayment = IPullPayment(pullPaymentAddress);
    }

    function payInvoice(uint256 invoiceId) external payable {
        Invoice memory invoice = invoiceRegistry.getInvoice(invoiceId);

        require(msg.sender == invoice.customer, "Wrong customer.");
        require(!(invoice.status == InvoiceStatus.Paid), "Invoice already paid.");
        require(msg.value == invoice.amount, "Incorrect amount.");

        invoiceRegistry.markAsPaid(invoiceId);
        pullPayment.deposit{value: invoice.amount}(invoice.supplier);
    }

    function getPaymentStatus(uint256 invoiceId) external view returns (bool) {
        Invoice memory invoice = invoiceRegistry.getInvoice(invoiceId);
        return invoice.status == InvoiceStatus.Paid;
    }
}
