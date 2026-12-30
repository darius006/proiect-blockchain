import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { ethers } from "ethers";
import {
    getContract,
    getReadOnlyProvider
} from "../utils/EthersUtils";
import PlanCard from "../components/PlanCard";

export default function AccountSubscriptions() {
    const { address } = useParams();

    const [refreshKey, setRefreshKey] = useState(0);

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

                // fetch subscriptions
                const subscriptionFilter =
                    registry.filters.SubscriptionAdded(null, null);

                const events = await registry.queryFilter(subscriptionFilter);

                const subscriptionIds = [
                    ...new Set(events.map(event => event.args[0]))
                ];

                const allSubscriptions = await Promise.all(
                    subscriptionIds.map(id => registry.subscriptions(id))
                );

                // fetch plans
                const nextPlanId = await registry.nextPlanId();

                const planIds = Array.from(
                    { length: Number(nextPlanId) - 1 },
                    (_, i) => i + 1
                );

                const allPlans = await Promise.all(
                    planIds.map(id => registry.plans(id))
                );

                const accountPlans = allPlans.filter(
                    plan => plan.supplier.toLowerCase() === account
                );

                const accountPlanIds = new Set(
                    accountPlans.map(plan => plan.id.toString())
                );

                // abonamentele acestui cont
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
    }, [address, refreshKey]);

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
                        return (
                            <div className="col-md-6 col-lg-4" key={plan.id.toString()}>
                                    <PlanCard
                                        plan={plan}
                                        subscriptions={subscriptions.filter(
                                            sub => sub.planId.toString() === plan.id.toString()
                                        )}
                                        showCustomers={true}
                                        onUpdate={() => setRefreshKey(prev => prev + 1)}
                                    />
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
