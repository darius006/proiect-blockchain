import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { ethers } from "ethers";
import {
    getContract,
    getReadOnlyProvider
} from "../utils/EthersUtils";

export default function AccountSubscriptions() {
    const { address } = useParams();

    const [plans, setPlans] = useState([]);
    const [subscriptions, setSubscriptions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let cancelled = false;

        const fetchAccountData = async () => {
            try {
                setLoading(true);
                setError("");

                if (!ethers.isAddress(address)) {
                    throw new Error("Invalid wallet address.");
                }

                const account = ethers.getAddress(address).toLowerCase();

                const provider = getReadOnlyProvider();
                const registry = getContract(
                    "SubscriptionRegistry",
                    provider
                );

                const [nextPlanId, nextSubId] = await Promise.all([
                    registry.nextPlanId(),
                    registry.nextSubId()
                ]);

                const planIds = Array.from(
                    { length: Number(nextPlanId) - 1 },
                    (_, i) => i + 1
                );

                const subIds = Array.from(
                    { length: Number(nextSubId) - 1 },
                    (_, i) => i + 1
                );

                const [allPlans, allSubscriptions] = await Promise.all([
                    Promise.all(
                        planIds.map(id => registry.plans(id))
                    ),
                    Promise.all(
                        subIds.map(id => registry.subscriptions(id))
                    )
                ]);

                const accountPlans = allPlans.filter(
                    plan => plan.supplier.toLowerCase() === account
                );

                const accountPlanIds = new Set(
                    accountPlans.map(plan => plan.id.toString())
                );

                const accountSubscriptions = allSubscriptions.filter(
                    subscription =>
                        accountPlanIds.has(subscription.planId.toString())
                );

                if (!cancelled) {
                    setPlans(accountPlans);
                    setSubscriptions(accountSubscriptions);
                }
            } catch (err) {
                if (!cancelled) {
                    setError(err.message || "Failed to load account data.");
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        fetchAccountData();

        return () => {
            cancelled = true;
        };
    }, [address]);

    if (loading) {
        return (
            <div className="container mt-4">
                <p>Loading account subscriptions...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="container mt-4">
                <div className="alert alert-danger">{error}</div>
            </div>
        );
    }

    return (
        <div className="container mt-4">
            <h2>Account Subscriptions</h2>

            <p className="text-muted text-break">
                Wallet: {ethers.getAddress(address)}
            </p>

            <hr />

            <h4 className="mb-3">Subscription Plans</h4>

            {plans.length === 0 ? (
                <p className="text-muted">
                    This account has not created any subscription plans.
                </p>
            ) : (
                <div className="row g-3">
                    {plans.map(plan => {
                        const planCustomers = subscriptions.filter(
                            sub => sub.planId.toString() === plan.id.toString()
                        );

                        return (
                            <div className="col-md-6 col-lg-4" key={plan.id.toString()}>
                                <div className="card h-100 shadow-sm">
                                    <div className="card-body">
                                        <div className="d-flex justify-content-between align-items-center mb-3">
                                            <h5 className="card-title mb-0">
                                                Plan #{plan.id.toString()}
                                            </h5>

                                            <span className={`badge ${
                                                plan.active
                                                    ? "bg-success"
                                                    : "bg-secondary"
                                            }`}>
                                                {plan.active ? "Active" : "Inactive"}
                                            </span>
                                        </div>

                                        <p>
                                            <strong>Price:</strong>{" "}
                                            {ethers.formatEther(plan.amount)} ETH
                                        </p>

                                        <p>
                                            <strong>Billing interval:</strong>{" "}
                                            {Number(plan.interval) / 86400} days
                                        </p>

                                        <p>
                                            <strong>Late fee:</strong>{" "}
                                            {plan.lateFee.toString()}%
                                        </p>

                                        <hr />

                                        <p>
                                            Customers: {
                                                planCustomers.length === 0 ? (
                                                        " No customers yet."
                                                ) : (
                                                    ` ${planCustomers.length}`
                                                )
                                            }
                                        </p>


                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
