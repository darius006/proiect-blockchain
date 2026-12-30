// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.36;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

struct SubscriptionPlan {
    uint256 id;
    address supplier;
    uint256 amount;
    uint256 interval;
    uint256 timeToPay;
    uint256 lateFee;
    bool active;
}

struct CustomerSubscription {
    bytes32 id;
    uint256 planId;
    address customer;
    uint256 nextBillingDate;
    bool active;
}

interface IInvoiceRegistry {
    function createInvoice(address supplier, address customer, uint256 amount, uint256 dueDate, uint256 lateFee)
        external;
}

contract SubscriptionRegistry is Ownable {
    constructor() Ownable(msg.sender) {}

    mapping(uint256 => SubscriptionPlan) public plans;
    mapping(bytes32 => CustomerSubscription) public subscriptions;

    uint256 public nextPlanId = 1;
    uint256 public nextSubId = 1;

    IInvoiceRegistry public invoiceRegistry;

    event PlanCreated(uint256 indexed id, address indexed supplier);
    event SubscriptionAdded(bytes32 indexed subId, address indexed customer);
    event SubscriptionCancelled(bytes32 indexed subId);
    event PlanDeactivated(uint256 planId);
    event PlanReactivated(uint256 planId);

    function getSubscriptionId(uint256 planId, address customer) public pure returns (bytes32) {
        return keccak256(abi.encode(planId, customer));
    }

    modifier validPlan(uint256 planId) {
        require(plans[planId].id != 0, "Plan does not exist");
        require(plans[planId].active, "Plan is inactive");
        _;
    }

    modifier notSupplier(uint256 planId) {
        require(msg.sender != plans[planId].supplier, "Cannot subscribe to your own plan");
        _;
    }

    modifier onlySupplier(uint256 planId) {
        require(msg.sender == plans[planId].supplier, "Unauthorized");
        _;
    }

    modifier inactivePlan(uint256 planId) {
        require(plans[planId].id != 0, "Plan does not exist");
        require(!plans[planId].active, "Plan already active");
        _;
    }

    function setInvoiceRegistry(address _invoiceRegistry) external onlyOwner {
        invoiceRegistry = IInvoiceRegistry(_invoiceRegistry);
    }

    function createPlan(uint256 amount, uint256 interval, uint256 timeToPay, uint256 lateFee) external {
        require(amount > 0, "Amount must be greater than zero");
        require(interval > 0, "Interval must be greater than zero");
        require(timeToPay >= 24 * 3600, "Time to pay must be at least one day");

        uint256 planId = nextPlanId++;

        plans[planId] = SubscriptionPlan({
            id: planId,
            supplier: msg.sender,
            amount: amount,
            interval: interval,
            timeToPay: timeToPay,
            lateFee: lateFee,
            active: true
        });

        emit PlanCreated(planId, msg.sender);
    }

    function subscribe(uint256 planId) external validPlan(planId) notSupplier(planId) {
        bytes32 subId = getSubscriptionId(planId, msg.sender);

        require(subscriptions[subId].id == bytes32(0) || !subscriptions[subId].active, "Already subscribed");

        uint256 nextBillingDate = block.timestamp + plans[planId].interval;

        subscriptions[subId] = CustomerSubscription({
            id: subId, planId: planId, customer: msg.sender, nextBillingDate: nextBillingDate, active: true
        });

        invoiceRegistry.createInvoice(
            plans[planId].supplier,
            msg.sender,
            plans[planId].amount,
            block.timestamp + plans[planId].timeToPay,
            plans[planId].lateFee
        );

        emit SubscriptionAdded(subId, msg.sender);
    }

    function cancelSub(bytes32 subId) external {
        require(subscriptions[subId].id != 0, "Subscription does not exist");
        require(subscriptions[subId].customer == msg.sender, "Not subscription owner");
        require(subscriptions[subId].active, "Already cancelled");

        subscriptions[subId].active = false;

        emit SubscriptionCancelled(subId);
    }

    // dezactiveaza planul, clientul nu va mai primi facturi dar va ramane abonamentul
    function deactivatePlan(uint256 planId) external validPlan(planId) onlySupplier(planId) {
        plans[planId].active = false;

        emit PlanDeactivated(planId);
    }

    // reactiveaza planul
    function activatePlan(uint256 planId) external inactivePlan(planId) onlySupplier(planId) {
        plans[planId].active = true;

        emit PlanReactivated(planId);
    }

    function generateInvoice(bytes32 subId) external {
        CustomerSubscription storage sub = subscriptions[subId];

        require(sub.active, "Subscription inactive");
        require(block.timestamp >= sub.nextBillingDate, "Not due yet");

        SubscriptionPlan storage plan = plans[sub.planId];

        require(plan.active, "Plan inactive");

        uint256 dueDate = block.timestamp + plan.timeToPay;

        invoiceRegistry.createInvoice(plan.supplier, sub.customer, plan.amount, dueDate, plan.lateFee);

        sub.nextBillingDate += plan.interval;
    }
}
