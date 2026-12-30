import { useState } from "react";
import { ethers } from "ethers";
import { useWallet } from "../utils/WalletContext";
import {
    subscribeToPlan,
    cancelSubscription,
    activatePlan,
    deactivatePlan
} from "../utils/EthersUtils";

export default function PlanCard({
    plan,
    subscriptions = [],
    onUpdate,
    showCustomers = false
}) {
    const { wallet } = useWallet();

    const [processing, setProcessing] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const account = wallet?.account?.toLowerCase();

    const isOwner =
        plan.supplier.toLowerCase() === account;

    const currentSubscription = subscriptions.find(
        sub =>
            sub.planId.toString() === plan.id.toString() &&
            sub.customer.toLowerCase() === account &&
            sub.active
    );

    const activeSubscriptions = subscriptions.filter(
        sub =>
            sub.active
    );

    const handleSubscribe = async () => {
        if (!wallet?.signer) {
            setError("Please connect your wallet first.");
            return;
        }

        const confirmed = window.confirm(
            "Are you sure you want to subscribe to this plan?\n\n" +
            "An invoice will be generated immediately after subscribing. " +
            "You will need to pay that invoice separately."
        );

        if (!confirmed) return;

        try {
            setProcessing(true);
            setError("");
            setSuccess("");

            await subscribeToPlan(wallet.signer, plan.id);

            setSuccess("Successfully subscribed. An invoice has been generated.");

            if (onUpdate) await onUpdate();
        } catch (err) {
            setError(
                err.reason || err.shortMessage || err.message ||
                "Subscription failed."
            );
        } finally {
            setProcessing(false);
        }
    };

    const handleUnsubscribe = async () => {
        if (!wallet?.signer) {
            setError("Please connect your wallet first.");
            return;
        }

        const confirmed = window.confirm(
            "Are you sure you want to unsubscribe from this plan?\n\n" +
            "You will no longer receive future invoices. Existing invoices will remain payable."
        );

        if (!confirmed) return;

        try {
            setProcessing(true);
            setError("");
            setSuccess("");

            await cancelSubscription(wallet.signer, currentSubscription.id);

            setSuccess("Successfully unsubscribed.");

            if (onUpdate) await onUpdate();
        } catch (err) {
            setError(
                err.reason || err.shortMessage || err.message ||
                "Unsubscription failed."
            );
        } finally {
            setProcessing(false);
        }
    };
    const [updatingStatus, setUpdatingStatus] = useState(false);

    const handlePlanStatus = async () => {
        const action = plan.active ? "deactivate" : "reactivate";

        if (!window.confirm(`Are you sure you want to ${action} this plan?`)) {
            return;
        }

        try {
            setUpdatingStatus(true);

            if (plan.active) {
                await deactivatePlan(wallet.signer, plan.id);
            } else {
                await activatePlan(wallet.signer, plan.id);
            }

            await onUpdate();
        } catch (error) {
            console.error(error);
            alert(error.reason || error.message);
        } finally {
            setUpdatingStatus(false);
        }
    };

    const interval = Number(plan.interval) / 86400;
    const ttp = Number(plan.timeToPay) / 86400;

    return (
        <div className="card h-100 shadow-sm">
            <div className="card-body d-flex flex-column">

                <div className="d-flex justify-content-between align-items-center mb-3">
                    <h5 className="card-title mb-0">
                        Plan #{plan.id.toString()}
                    </h5>

                    <span className={`badge ${
                        plan.active ? "bg-success" : "bg-secondary"
                    }`}>
                        {plan.active ? "Active" : "Inactive"}
                    </span>
                </div>

                <p>
                    <strong>Supplier:</strong>
                    <br />
                    <span className="small text-break">
                        {plan.supplier}
                    </span>
                </p>

                <p>
                    <strong>Price:</strong>{" "}
                    {ethers.formatEther(plan.amount)} ETH
                </p>

                <p>
                    <strong>Billing interval:</strong>{" "}
                    {interval} {interval != 1 ? " days" : " day"}
                </p>

                <div>
                    <small className="text-muted">Time to Pay</small>
                    <p>{ttp} {ttp != 1 ? " days" : " day"}</p>
                </div>

                <p>
                    <strong>Late fee:</strong>{" "}
                    {plan.lateFee.toString()}%
                </p>

                {showCustomers && (
                    <>
                        <hr />
        
                        <p>
                            Customers: {
                                activeSubscriptions.length === 0 ? (
                                        " No customers yet."
                                ) : (
                                    ` ${activeSubscriptions.length}`
                                )
                            }
                        </p>
                    </>
                )}

                {error && (
                    <div className="alert alert-danger mt-2">
                        {error}
                    </div>
                )}

                {success && (
                    <div className="alert alert-success mt-2">
                        {success}
                    </div>
                )}

                <div className="mt-auto pt-3">
                    {!isOwner && (
                        currentSubscription ? (
                            <button
                                className="btn btn-outline-danger w-100"
                                disabled={processing}
                                onClick={handleUnsubscribe}
                            >
                                {processing ? "Processing..." : "Unsubscribe"}
                            </button>
                        ) : (
                            <button
                                className="btn btn-primary w-100"
                                disabled={
                                    !wallet?.account ||
                                    !plan.active ||
                                    processing
                                }
                                onClick={handleSubscribe}
                            >
                                {processing ? "Processing..." : "Subscribe"}
                            </button>
                        )
                    )}
                </div>
                {isOwner && (
                    <button
                        className={`btn btn-sm ${plan.active ? "btn-outline-danger" : "btn-outline-success"}`}
                        onClick={handlePlanStatus}
                        disabled={updatingStatus}
                    >
                        {updatingStatus
                            ? "Processing..."
                            : plan.active
                                ? "Deactivate Plan"
                                : "Reactivate Plan"}
                    </button>
                )}
            </div>
        </div>
    );
}