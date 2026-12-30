// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.36;
import {Invoice, InvoiceStatus} from "./InvoiceTypes.sol";

interface IInvoiceRegistry {
    function getInvoice(uint256 invoiceId) external view returns (Invoice memory);

    function markInvoiceAsPaid(uint256 invoiceId) external;

    function fullPrice(uint256 invoiceId) external view returns (uint256);
}

interface IPullPayment {
    function deposit(address supplier) external payable;
}

contract InvoicePayment {
    IInvoiceRegistry public invoiceRegistry;
    IPullPayment public pullPayment;

    error WrongCustomer(address expected, address actual);
    error AlreadyPaid();
    error WrongAmount(uint256 expected, uint256 actual);

    constructor(address registryAddress, address pullPaymentAddress) {
        invoiceRegistry = IInvoiceRegistry(registryAddress);
        pullPayment = IPullPayment(pullPaymentAddress);
    }

    function payInvoice(uint256 invoiceId) external payable {
        Invoice memory invoice = invoiceRegistry.getInvoice(invoiceId);
        uint256 price = invoiceRegistry.fullPrice(invoiceId);

        require(msg.sender == invoice.customer, WrongCustomer(invoice.customer, msg.sender));
        require(!(invoice.status == InvoiceStatus.Paid), AlreadyPaid());
        require(msg.value == price, WrongAmount(price, msg.value));

        invoiceRegistry.markInvoiceAsPaid(invoiceId);
        pullPayment.deposit{value: price}(invoice.supplier);
    }

    function getPaymentStatus(uint256 invoiceId) external view returns (bool) {
        Invoice memory invoice = invoiceRegistry.getInvoice(invoiceId);
        return invoice.status == InvoiceStatus.Paid;
    }
}
