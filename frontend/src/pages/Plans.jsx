import { useEffect, useState } from "react";
import { useWallet } from "../utils/WalletContext";
import { getContract, createPlan, getReadOnlyProvider } from "../utils/EthersUtils";
import { ethers } from "ethers";
import PlanCard from "../components/PlanCard"

export default function Plans() {
    const { wallet, connectWallet, loading: walletLoading, error: walletError } = useWallet();

    const [plans, setPlans] = useState([]);
    const [loadingData, setLoadingData] = useState(false);
    const [dataError, setDataError] = useState("");
    const [subs, setSubs] = useState([]);

    const [timeToPay, setTimeToPay] = useState("7");
    const [amount, setAmount] = useState("");
    const [interval, setInterval] = useState("30");
    const [creating, setCreating] = useState(false);
    const [createError, setCreateError] = useState(null);
    const [createSuccess, setCreateSuccess] = useState(false);
    const [lateFee, setLateFee] = useState("0");


    const fetchPlans = async () => {
        if (!wallet?.account || !wallet?.provider) return;
        let cancelled = false;

        try {
            setLoadingData(true);
            setDataError("");

            const account = wallet.account.toLowerCase();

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
                setSubs(accountSubscriptions);
            }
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
                Number(timeToPay),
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
            const modalElements = document.getElementsByClassName("modal-backdrop");
            
            while (modalElements.length > 0) {
                modalElements[0].remove();
            }

            document.body.style.removeProperty("overflow");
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
                        <h2>My Plans</h2>
                        <p className="text-muted mb-0">
                            Manage your subscription plans.
                        </p>
                        <span className="badge text-bg-primary mt-2 ml-auto">
                            {plans.length} Plan{plans.length !== 1 && "s"}
                        </span>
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

                    <button
                        className="btn btn-primary"
                        data-bs-toggle="modal"
                        data-bs-target="#createPlanModal"
                    >
                        <i className="bi bi-plus-lg me-2"></i>
                        Create New Plan
                    </button>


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
                            <PlanCard 
                                
                                plan={plan}
                                subscriptions={subs.filter(
                                    sub =>
                                        sub.planId.toString() ===
                                        plan.id.toString()
                                )}
                                showCustomers={true}
                                onUpdate={fetchPlans}
                            />
                        </div>
                    ))}
                    <div
                        className="modal fade"
                        id="createPlanModal"
                        tabIndex="-1"
                        aria-labelledby="createPlanModalLabel"
                        aria-hidden="true"
                    >
                        <div className="modal-dialog modal-dialog-centered">
                            <div className="modal-content">

                                <div className="modal-header">
                                    <h5 className="modal-title" id="createPlanModalLabel">
                                        Create New Plan
                                    </h5>

                                    <button
                                        type="button"
                                        className="btn-close"
                                        data-bs-dismiss="modal"
                                        aria-label="Close"
                                    ></button>
                                </div>

                                <div className="modal-body">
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
                                                Time to Pay
                                            </label>

                                            <select
                                                className="form-select"
                                                value={timeToPay}
                                                onChange={e => setTimeToPay(e.target.value)}
                                            >
                                                <option value="1">1 day</option>
                                                <option value="3">3 days</option>
                                                <option value="7">7 days</option>
                                                <option value="14">14 days</option>
                                                <option value="30">30 days</option>
                                            </select>

                                            <div className="form-text">
                                                How long customers have to pay an invoice after it is issued.
                                            </div>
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
                </div>
            )}

            {!loadingData && plans.length === 0 && (
                <p className="text-secondary mt-3">
                    You haven't created any plans yet. Use the button above to create your first one.
                </p>
            )}
        </div>
    );
}