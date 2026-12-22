// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.36;

struct SubscriptionPlan {
    uint id;
    address supplier;
    uint amount;
    uint interval;
    bool active;
}

struct CustomerSubscription {
    uint id;
    uint planId;
    address customer;
    uint nextBillingDate;
    bool active;
}

contract SubscriptionRegistry {
    mapping (uint => SubscriptionPlan) public plans;
    mapping (uint => CustomerSubscription) public subscriptions;

    uint256 public nextPlanId = 1;
    uint256 public nextSubId = 1;

    event PlanCreated(uint indexed id, address indexed supplier);
    event SubscriptionAdded(uint indexed subId, address indexed customer);
    event SubscriptionCancelled(uint indexed subId);
    event PlanDeactivated(uint indexed planId);

    function createPlan(uint amount, uint interval) external {
        uint planId = nextPlanId++;

        plans[planId] = SubscriptionPlan({
            id: planId,
            supplier: msg.sender,
            amount: amount,
            interval: interval,
            active: true
        });

        emit PlanCreated(planId, msg.sender);
    }

    function subscribe(uint planId) external {
        require(plans[planId].id != 0, "Plan does not exist");
        require(plans[planId].active, "Plan is inactive");

        uint nextBillingDate = block.timestamp + plans[planId].interval;
        uint subId = nextSubId++;

        subscriptions[subId] = CustomerSubscription({
            id: subId,
            planId: planId,
            customer: msg.sender,
            nextBillingDate: nextBillingDate,
            active: true
        });

        emit SubscriptionAdded(subId, msg.sender);
    }

    function cancelSub(uint subId) external {
        require(subscriptions[subId].id != 0, "Subscription does not exist");
        require(subscriptions[subId].customer == msg.sender, "Not subscription owner");
        require(subscriptions[subId].active, "Already cancelled");

        subscriptions[subId].active = false;
    }

    // !! sterge doar planul, fara sa stearga abonamentele clientilor; trebuie sterse din aplicatie
    function deletePlanOnly(uint planId) external {
        require(plans[planId].id != 0, "Plan does not exist");
        require(plans[planId].supplier == msg.sender, "Not plan owner");
        require(plans[planId].active, "Already removed");

        plans[planId].active = false;
    }

}