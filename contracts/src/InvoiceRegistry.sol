// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.36;
import {Invoice, InvoiceStatus} from "./InvoiceTypes.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

contract InvoiceRegistry is Ownable {
    constructor() Ownable(msg.sender) {}

    mapping(uint256 => Invoice) invoices;
    uint256 public nextInvoiceId = 1;

    event InvoiceCreated(uint256 indexed invoiceId, address indexed supplier, address indexed customer);
    event InvoiceCancelled(uint256 indexed invoiceId);
    event InvoicePaid(uint256 indexed invoiceId);

    address public paymentContract;
    address public subscriptionRegistry;

    modifier onlySupplier(uint256 invoiceId) {
        require(msg.sender == invoices[invoiceId].supplier, "Only supplier!");
        _;
    }

    modifier onlyPaymentContract() {
        require(msg.sender == paymentContract, "Only payment contract!");
        _;
    }

    modifier unpaid(uint256 invoiceId) {
        require(invoices[invoiceId].status == InvoiceStatus.Created, "Invoice must be pending payment to be cancelled.");
        _;
    }

    function setPaymentContract(address _paymentContract) external onlyOwner {
        paymentContract = _paymentContract;
    }

    function setSubscriptionRegistry(address _subscriptionRegistry) external onlyOwner {
        subscriptionRegistry = _subscriptionRegistry;
    }

    function createInvoice(address supplier, address customer, uint256 amount, uint256 dueDate, uint256 lateFee)
        external
    {
        uint256 invoiceId = nextInvoiceId++;

        invoices[invoiceId] = Invoice({
            supplier: supplier,
            customer: customer,
            amount: amount,
            dueDate: dueDate,
            lateFee: lateFee,
            status: InvoiceStatus.Created
        });

        emit InvoiceCreated(invoiceId, supplier, customer);
    }

    function cancelInvoice(uint256 invoiceId) external onlySupplier(invoiceId) unpaid(invoiceId) {
        invoices[invoiceId].status = InvoiceStatus.Cancelled;

        emit InvoiceCancelled(invoiceId);
    }

    function getInvoice(uint256 invoiceId) external view returns (Invoice memory) {
        return invoices[invoiceId];
    }

    function markInvoiceAsPaid(uint256 invoiceId) external onlyPaymentContract {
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
