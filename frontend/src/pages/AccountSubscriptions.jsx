import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { ethers } from "ethers";
import {
    getContract,
    getReadOnlyProvider,
    subscribeToPlan
} from "../utils/EthersUtils";
import { useWallet } from "../utils/WalletContext";

export default function AccountSubscriptions() {
    const { address } = useParams();
    const { wallet } = useWallet();

    const [refreshKey, setRefreshKey] = useState(0);
    const [subscribingPlanId, setSubscribingPlanId] = useState(null);
    const [actionError, setActionError] = useState("");
    const [actionSuccess, setActionSuccess] = useState("");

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

    const handleSubscribe = async (plan) => {
        if (!wallet?.account || !wallet?.signer) {
            setActionError("Please connect your wallet first.");
            return;
        }

        if (plan.supplier.toLowerCase() === wallet.account.toLowerCase()) {
            setActionError("You cannot subscribe to your own plan.");
            return;
        }

        const confirmed = window.confirm(
            "Are you sure you want to subscribe to this plan?\n\n" +
            "An invoice will be generated immediately after subscribing. " +
            "You will need to pay that invoice separately."
        );

        if (!confirmed) return;

        try {
            setSubscribingPlanId(plan.id.toString());
            setActionError("");
            setActionSuccess("");

            await subscribeToPlan(wallet.signer, plan.id);

            setActionSuccess(
                `Successfully subscribed to Plan #${plan.id.toString()}. An invoice has been generated.`
            );

            setRefreshKey(previous => previous + 1);
        } catch (err) {
            setActionError(
                err.reason || err.shortMessage || err.message ||
                "Subscription failed."
            );
        } finally {
            setSubscribingPlanId(null);
        }
    };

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

                        const alreadySubscribed = subscriptions.some(
                            sub =>
                                sub.planId.toString() === plan.id.toString() &&
                                sub.customer.toLowerCase() === wallet?.account?.toLowerCase() &&
                                sub.active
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


                                        {plan.supplier.toLowerCase() !== wallet?.account?.toLowerCase() && (
                                            <>
                                                <hr />
                                                <button
                                                    className="btn btn-primary w-100"
                                                    disabled={
                                                        !wallet?.account ||
                                                        !plan.active ||
                                                        subscribingPlanId !== null ||
                                                        alreadySubscribed

                                                    }
                                                    onClick={() => handleSubscribe(plan)}
                                                >
                                                    {subscribingPlanId === plan.id.toString()
                                                        ? "Subscribing..."
                                                        : !wallet?.account
                                                            ? "Connect Wallet to Subscribe"
                                                            : !plan.active
                                                                ? "Plan Inactive"
                                                                : "Subscribe"}
                                                </button>
                                            </>
                                        )}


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
