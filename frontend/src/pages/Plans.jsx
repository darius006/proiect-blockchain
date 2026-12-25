import { useEffect, useState } from "react";
import { useWallet } from "../utils/WalletContext";
import { getContract, createPlan } from "../utils/EthersUtils";
import { ethers } from "ethers";

export default function Plans() {
    const { wallet, connectWallet, loading: walletLoading, error: walletError } = useWallet();

    const [plans, setPlans] = useState([]);
    const [loadingData, setLoadingData] = useState(false);
    const [dataError, setDataError] = useState(null);

    const [amount, setAmount] = useState("");
    const [interval, setInterval] = useState("30");
    const [creating, setCreating] = useState(false);
    const [createError, setCreateError] = useState(null);
    const [createSuccess, setCreateSuccess] = useState(false);
    const [lateFee, setLateFee] = useState("0");

    const fetchPlans = async () => {
        if (!wallet?.account || !wallet?.provider) return;

        try {
            setLoadingData(true);
            setDataError(null);

            const account = wallet.account.toLowerCase();

            const subscriptionRegistry = getContract(
                "SubscriptionRegistry",
                wallet.provider
            );

            const nextPlanId = await subscriptionRegistry.nextPlanId();

            const planIds = Array.from(
                { length: Number(nextPlanId) - 1 },
                (_, i) => i + 1
            );

            const allPlans = await Promise.all(
                planIds.map(id => subscriptionRegistry.plans(id))
            );

            const myPlans = allPlans.filter(
                plan => plan.supplier.toLowerCase() === account
            );

            setPlans(myPlans);
        } catch (err) {
            setDataError(err.message);
        } finally {
            setLoadingData(false);
        }
    };

    useEffect(() => {
        fetchPlans();
    }, [wallet?.account, wallet?.provider]);

    const handleCreatePlan = async (e) => {
        e.preventDefault();

        try {
            setCreating(true);
            setCreateError(null);
            setCreateSuccess(false);

            if (!amount || Number(amount) <= 0) {
                throw new Error("Enter a valid amount.");
            }

            if (!interval || Number(interval) <= 0) {
                throw new Error("Enter a valid billing interval.");
            }

            const tx = await createPlan(
                wallet.signer,
                ethers.parseEther(amount),
                Number(interval),
                Number(lateFee)
            );

            await tx;

            setAmount("");
            setInterval("30");
            setCreateSuccess(true);

            await fetchPlans();
        } catch (err) {
            setCreateError(err.reason || err.message);
        } finally {
            setCreating(false);
        }
    };

    if (!wallet) {
        return (
            <div className="container py-5 text-center">
                <i className="bi bi-wallet2 display-3 text-secondary"></i>
                <h2 className="mt-3">My Plans</h2>
                <p className="text-secondary">
                    Connect your wallet to view and manage your plans.
                </p>

                {walletError && (
                    <div className="alert alert-danger">{walletError}</div>
                )}

                <button
                    className="btn btn-primary"
                    onClick={connectWallet}
                    disabled={walletLoading}
                >
                    {walletLoading ? "Connecting..." : "Connect Wallet"}
                </button>
            </div>
        );
    }

    return (
        <div className="container py-4">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h2 className="mb-1">My Plans</h2>
                    <p className="text-secondary mb-0">
                        Manage your subscription plans.
                    </p>
                </div>

                {createError && (
                    <div className="alert alert-danger">
                        {createError}
                    </div>
                )}

                {createSuccess && (
                    <div className="alert alert-success">
                        Plan created successfully.
                    </div>
                )}

                <span className="badge text-bg-primary">
                    {plans.length} Plan{plans.length !== 1 && "s"}
                </span>
            </div>

            {dataError && (
                <div className="alert alert-danger">
                    {dataError}
                </div>
            )}

            {loadingData ? (
                <div className="text-center py-5">
                    <div className="spinner-border text-primary"></div>
                    <p className="text-secondary mt-2">Loading plans...</p>
                </div>
            ) : (
                <div className="row g-4">

                    {plans.map(plan => (
                        <div className="col-12 col-md-6 col-lg-4" key={plan.id.toString()}>
                            <div className="card h-100 shadow-sm">
                                <div className="card-body d-flex flex-column">
                                    <div className="d-flex justify-content-between align-items-center mb-3">
                                        <h5 className="card-title mb-0">
                                            Plan #{plan.id.toString()}
                                        </h5>

                                        <span className={`badge ${
                                            plan.active
                                                ? "text-bg-success"
                                                : "text-bg-secondary"
                                        }`}>
                                            {plan.active ? "Active" : "Inactive"}
                                        </span>
                                    </div>

                                    <h3 className="mb-1">
                                        {ethers.formatEther(plan.amount)} ETH
                                    </h3>

                                    <p className="text-secondary">
                                        Every {Number(plan.interval) / 86400} days
                                    </p>

                                    <p className="text-secondary">
                                        Late fee: {plan.lateFee}%
                                    </p>

                                    <div className="mt-auto">
                                        <hr />
                                        <p className="small text-secondary mb-0">
                                            Supplier
                                        </p>
                                        <p className="small text-break mb-0">
                                            {plan.supplier}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}

                    <div className="col-12 col-md-6 col-lg-4">
                        <div className="card h-100 shadow-sm border-primary">
                            <div className="card-body">
                                <div className="d-flex align-items-center mb-3">
                                    <i className="bi bi-plus-circle fs-3 text-primary me-2"></i>
                                    <h5 className="card-title mb-0">
                                        Create New Plan
                                    </h5>
                                </div>

                                <form onSubmit={handleCreatePlan}>
                                    <div className="mb-3">
                                        <label className="form-label">
                                            Subscription Price (ETH)
                                        </label>

                                        <input
                                            type="number"
                                            className="form-control"
                                            placeholder="e.g. 0.05"
                                            min="0.000000000000000001"
                                            step="any"
                                            value={amount}
                                            onChange={e => setAmount(e.target.value)}
                                            required
                                        />
                                    </div>

                                    <div className="mb-3">
                                        <label className="form-label">
                                            Billing Interval
                                        </label>

                                        <select
                                            className="form-select"
                                            value={interval}
                                            onChange={e => setInterval(e.target.value)}
                                        >
                                            <option value="1">Every day</option>
                                            <option value="7">Every week</option>
                                            <option value="30">Every 30 days</option>
                                            <option value="90">Every 90 days</option>
                                            <option value="180">Every 180 days</option>
                                            <option value="365">Every year</option>
                                        </select>
                                    </div>

                                    <div className="mb-3">
                                        <label className="form-label">
                                            Late Fee (%)
                                        </label>

                                        <input
                                            type="number"
                                            className="form-control"
                                            placeholder="e.g. 5"
                                            min="0"
                                            max="100"
                                            step="1"
                                            value={lateFee}
                                            onChange={e => setLateFee(e.target.value)}
                                            required
                                        />

                                        <div className="form-text">
                                            Percentage added to the invoice amount if it is paid after the due date.
                                        </div>
                                    </div>


                                    <button
                                        type="submit"
                                        className="btn btn-primary w-100"
                                        disabled={creating}
                                    >
                                        {creating ? (
                                            <>
                                                <span className="spinner-border spinner-border-sm me-2"></span>
                                                Creating...
                                            </>
                                        ) : (
                                            "Create Plan"
                                        )}
                                    </button>
                                </form>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {!loadingData && plans.length === 0 && (
                <p className="text-secondary mt-3">
                    You haven't created any plans yet. Use the card above to create your first one.
                </p>
            )}
        </div>
    );
}