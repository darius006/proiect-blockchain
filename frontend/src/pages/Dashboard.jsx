import { useEffect, useState } from "react";
import { useWallet } from "../utils/WalletContext";
import { getContract } from "../utils/EthersUtils";
import { ethers } from "ethers";

export default function Dashboard() {
    const { wallet, connectWallet, loading: walletLoading, error: walletError, refreshData, refresh } = useWallet();

    const [stats, setStats] = useState({
        plans: 0,
        subscriptions: 0,
        unpaidInvoices: 0,
        withdrawable: "0.0"
    });

    const [balance, setBalance] = useState("0.0");

    const [loadingData, setLoadingData] = useState(false);
    const [dataError, setDataError] = useState(null);

    useEffect(() => {
        if (!wallet?.account || !wallet?.provider) {
            setStats({
                plans: 0,
                subscriptions: 0,
                unpaidInvoices: 0,
                withdrawable: "0.0"
            });
            setBalance("0.0");
            return;
        }

        let cancelled = false;

        const fetchDashboardData = async () => {
            try {
                setLoadingData(true);
                setDataError(null);

                const account = wallet.account.toLowerCase();

                const subscriptionRegistry = getContract(
                    "SubscriptionRegistry",
                    wallet.provider
                );

                const invoiceRegistry = getContract(
                    "InvoiceRegistry",
                    wallet.provider
                );

                const pullPayment = getContract(
                    "PullPayment",
                    wallet.provider
                );

                const [
                    nextPlanId,
                    nextInvoiceId,
                    pendingPayments,
                    subscriptionEvents
                ] = await Promise.all([
                    subscriptionRegistry.nextPlanId(),
                    invoiceRegistry.nextInvoiceId(),
                    pullPayment.pendingPayments(wallet.account),
                    subscriptionRegistry.queryFilter(
                        subscriptionRegistry.filters.SubscriptionAdded()
                    )
                ]);

                const planIds = Array.from(
                    { length: Number(nextPlanId) - 1 },
                    (_, i) => i + 1
                );

                const subIds = [...new Set(subscriptionEvents.map(subEvent => subEvent.args[0]))]

                const invoiceIds = Array.from(
                    { length: Number(nextInvoiceId) - 1 },
                    (_, i) => i + 1
                );

                const [plans, subscriptions, invoices] = await Promise.all([
                    Promise.all(planIds.map(id => subscriptionRegistry.plans(id))),
                    Promise.all(subIds.map(id => subscriptionRegistry.subscriptions(id))),
                    Promise.all(invoiceIds.map(id => invoiceRegistry.getInvoice(id)))
                ]);

                const myPlans = plans.filter(
                    plan => plan.supplier.toLowerCase() === account
                ).length;

                const activeSubscriptions = subscriptions.filter(
                    sub =>
                        sub.customer.toLowerCase() === account &&
                        sub.active
                ).length;

                // InvoiceStatus.Created = 0
                const unpaidInvoices = invoices.filter(
                    invoice =>
                        invoice.customer.toLowerCase() === account &&
                        Number(invoice.status) === 0
                ).length;

                if (!cancelled) {
                    setStats({
                        plans: myPlans,
                        subscriptions: activeSubscriptions,
                        unpaidInvoices,
                        withdrawable: Number(
                            ethers.formatEther(pendingPayments)
                        ).toFixed(6)
                    });
                    setBalance(wallet.balance);
                }
            } catch (err) {
                if (!cancelled) {
                    setDataError(err.message);
                }
            } finally {
                if (!cancelled) {
                    setLoadingData(false);
                }
            }
        };

        fetchDashboardData();

        return () => {
            cancelled = true;
        };
    }, [wallet?.account, wallet?.provider, refreshData]);

    const statCards = [
        {
            title: "My Plans",
            value: stats.plans,
            icon: "bi-box-seam"
        },
        {
            title: "Active Subscriptions",
            value: stats.subscriptions,
            icon: "bi-arrow-repeat"
        },
        {
            title: "Unpaid Invoices",
            value: stats.unpaidInvoices,
            icon: "bi-receipt"
        },
        {
            title: "Available to Withdraw",
            value: `${stats.withdrawable} ETH`,
            icon: "bi-wallet2"
        }
    ];

    if (!wallet) {
        return (
            <div className="container py-5">
                <div className="text-center py-5">
                    <i className="bi bi-wallet2 display-3 text-secondary"></i>

                    <h2 className="mt-3">Welcome to your Dashboard</h2>

                    <p className="text-secondary">
                        Connect your wallet to view your plans,
                        subscriptions and invoices.
                    </p>

                    {walletError && (
                        <div className="alert alert-danger mt-3">
                            {walletError}
                        </div>
                    )}

                    <button
                        className="btn btn-primary mt-2"
                        onClick={connectWallet}
                        disabled={walletLoading}
                    >
                        {walletLoading ? "Connecting..." : "Connect Wallet"}
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="container py-4">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h2 className="mb-1">Dashboard</h2>
                    <p className="text-secondary mb-0">
                        Overview of your activity
                    </p>
                </div>

                <span className="badge text-bg-success">
                    Wallet Connected
                </span>
            </div>

            <div className="mb-4">
                <span className="text-secondary">Connected wallet: </span>
                <span className="font-monospace">
                    {wallet.account}
                </span>
            </div>

            {dataError && (
                <div className="alert alert-danger">
                    Failed to load dashboard data: {dataError}
                </div>
            )}

            <div className="row g-3">
                {statCards.map((card, index) => (
                    <div className="col-12 col-sm-6 col-xl-3" key={index}>
                        <div className="card h-100 shadow-sm">
                            <div className="card-body">
                                <div className="d-flex justify-content-between align-items-center">
                                    <div>
                                        <p className="text-secondary mb-2">
                                            {card.title}
                                        </p>

                                        <h3 className="mb-0">
                                            {loadingData ? (
                                                <span className="spinner-border spinner-border-sm" />
                                            ) : (
                                                card.value
                                            )}
                                        </h3>
                                    </div>

                                    <i className={`bi ${card.icon} fs-2 text-primary`}></i>
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            <div className="card shadow-sm mt-4">
                <div className="card-body">
                    <h5 className="card-title">Wallet Information</h5>

                    <div className="row mt-3">
                        <div className="col-md-4 mb-3">
                            <p className="text-secondary mb-1">Network</p>
                            <strong>
                                Chain ID: {wallet.chainId}
                            </strong>
                        </div>

                        <div className="col-md-4 mb-3">
                            <p className="text-secondary mb-1">Wallet Balance</p>
                            <strong>{balance} ETH</strong>
                        </div>

                        <div className="col-md-4 mb-3">
                            <p className="text-secondary mb-1">Withdrawable</p>
                            <strong>{stats.withdrawable} ETH</strong>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}