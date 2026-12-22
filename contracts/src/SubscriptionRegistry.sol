// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.36;

struct SubscriptionPlan {
    uint256 id;
    address supplier;
    uint256 amount;
    uint256 interval;
    bool active;
}

struct CustomerSubscription {
    uint256 id;
    uint256 planId;
    address customer;
    uint256 nextBillingDate;
    bool active;
}

contract SubscriptionRegistry {
    mapping(uint256 => SubscriptionPlan) public plans;
    mapping(uint256 => CustomerSubscription) public subscriptions;

    uint256 public nextPlanId = 1;
    uint256 public nextSubId = 1;

    event PlanCreated(uint256 indexed id, address indexed supplier);
    event SubscriptionAdded(uint256 indexed subId, address indexed customer);
    event SubscriptionCancelled(uint256 indexed subId);
    event PlanDeactivated(uint256 indexed planId);

    function createPlan(uint256 amount, uint256 interval) external {
        uint256 planId = nextPlanId++;

        plans[planId] =
            SubscriptionPlan({id: planId, supplier: msg.sender, amount: amount, interval: interval, active: true});

        emit PlanCreated(planId, msg.sender);
    }

    function subscribe(uint256 planId) external {
        require(plans[planId].id != 0, "Plan does not exist");
        require(plans[planId].active, "Plan is inactive");

        uint256 nextBillingDate = block.timestamp + plans[planId].interval;
        uint256 subId = nextSubId++;

        subscriptions[subId] = CustomerSubscription({
            id: subId, planId: planId, customer: msg.sender, nextBillingDate: nextBillingDate, active: true
        });

        emit SubscriptionAdded(subId, msg.sender);
    }

    function cancelSub(uint256 subId) external {
        require(subscriptions[subId].id != 0, "Subscription does not exist");
        require(subscriptions[subId].customer == msg.sender, "Not subscription owner");
        require(subscriptions[subId].active, "Already cancelled");

        subscriptions[subId].active = false;
    }

    // !! sterge doar planul, fara sa stearga abonamentele clientilor; trebuie sterse din aplicatie
    function deletePlanOnly(uint256 planId) external {
        require(plans[planId].id != 0, "Plan does not exist");
        require(plans[planId].supplier == msg.sender, "Not plan owner");
        require(plans[planId].active, "Already removed");

        plans[planId].active = false;
    }
}
