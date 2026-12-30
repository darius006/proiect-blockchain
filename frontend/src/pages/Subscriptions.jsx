
import { useCallback, useEffect, useState } from "react";
import { ethers } from "ethers";
import { useWallet } from "../utils/WalletContext";
import {
    getContract,
    getReadOnlyProvider
} from "../utils/EthersUtils";
import PlanCard from "../components/PlanCard";

export default function Subscriptions() {
    const { wallet } = useWallet();

    const [plans, setPlans] = useState([]);
    const [subscriptions, setSubscriptions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchSubscriptions = useCallback(async () => {
        if (!wallet?.account) {
            setPlans([]);
            setSubscriptions([]);
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            setError("");

            const account = wallet.account.toLowerCase();

            const provider = getReadOnlyProvider();
            const registry = getContract(
                "SubscriptionRegistry",
                provider
            );

            const events = await registry.queryFilter(
                registry.filters.SubscriptionAdded()
            );

            const subscriptionIds = [
                ...new Set(events.map(event => event.args[0]))
            ];

            const allSubscriptions = await Promise.all(
                subscriptionIds.map(id => registry.subscriptions(id))
            );

            const mySubscriptions = allSubscriptions.filter(
                sub =>
                    sub.customer.toLowerCase() === account &&
                    sub.active
            );

            const planIds = [
                ...new Set(
                    mySubscriptions.map(sub => sub.planId.toString())
                )
            ];

            const myPlans = await Promise.all(
                planIds.map(id => registry.plans(id))
            );

            setSubscriptions(mySubscriptions);
            setPlans(myPlans);
        } catch (err) {
            setError(
                err.message || "Failed to load your subscriptions."
            );
        } finally {
            setLoading(false);
        }
    }, [wallet?.account]);

    useEffect(() => {
        fetchSubscriptions();
    }, [fetchSubscriptions]);

    if (!wallet?.account) {
        return (
            <div className="container mt-4">
                <h2>My Subscriptions</h2>
                <div className="alert alert-info">
                    Connect your wallet to view your subscriptions.
                </div>
            </div>
        );
    }

    if (loading) {
        return (
            <div className="container mt-4">
                <h2>My Subscriptions</h2>
                <p>Loading subscriptions...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="container mt-4">
                <h2>My Subscriptions</h2>
                <div className="alert alert-danger">{error}</div>
                <button
                    className="btn btn-outline-primary"
                    onClick={fetchSubscriptions}
                >
                    Try Again
                </button>
            </div>
        );
    }

    return (
        <div className="container mt-4">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h2>My Subscriptions</h2>
                    <p className="text-muted mb-0">
                        Plans you are currently subscribed to.
                    </p>
                </div>

                <button
                    className="btn btn-outline-primary"
                    onClick={fetchSubscriptions}
                >
                    <i className="bi bi-arrow-clockwise me-2"></i>
                    Refresh
                </button>
            </div>

            {plans.length === 0 ? (
                <div className="text-center py-5">
                    <h5>No active subscriptions</h5>
                    <p className="text-muted">
                        You haven't subscribed to any plans yet.
                    </p>
                </div>
            ) : (
                <>
                    <p className="text-muted mb-3">
                        {plans.length} active subscription
                        {plans.length !== 1 ? "s" : ""}
                    </p>

                    <div className="row g-3">
                        {plans.map(plan => (
                            <div
                                className="col-md-6 col-lg-4"
                                key={plan.id.toString()}
                            >
                                <PlanCard
                                    plan={plan}
                                    subscriptions={subscriptions.filter(
                                        sub =>
                                            sub.planId.toString() ===
                                            plan.id.toString()
                                    )}
                                    onUpdate={fetchSubscriptions}
                                />
                            </div>
                        ))}
                    </div>
                </>
            )}
        </div>
    );
}