import { useEffect, useState } from "react";
import { ethers } from "ethers";
import { useWallet } from "../utils/WalletContext";
import { getContract, withdrawFunds, cancelInvoice } from "../utils/EthersUtils";

const PAGE_SIZE = 10;

export default function Withdrawals() {
    const { wallet } = useWallet();

    const [balance, setBalance] = useState(0n);
    const [invoices, setInvoices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [withdrawing, setWithdrawing] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [invoiceLimit, setInvoiceLimit] = useState(PAGE_SIZE);
    const [lateLimit, setLateLimit] = useState(PAGE_SIZE);

    const [cancellingInvoice, setCancellingInvoice] = useState(null);

    const fetchData = async () => {
        if (!wallet?.account || !wallet?.provider) {
            setBalance(0n);
            setInvoices([]);
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            setError("");

            const pullPayment = getContract("PullPayment", wallet.provider);
            const invoiceRegistry = getContract("InvoiceRegistry", wallet.provider);

            const [pending, events] = await Promise.all([
                pullPayment.pendingPayments(wallet.account),
                invoiceRegistry.queryFilter(
                    invoiceRegistry.filters.InvoiceCreated()
                )
            ]);

            const account = wallet.account.toLowerCase();

            const myInvoiceIds = events
                .filter(event => event.args[1].toLowerCase() === account)
                .map(event => event.args[0]);

            const myInvoices = await Promise.all(
                myInvoiceIds.map(async id => ({
                    id,
                    invoice: await invoiceRegistry.getInvoice(id)
                }))
            );

            myInvoices.sort(
                (a, b) => Number(b.id) - Number(a.id)
            );

            setBalance(pending);
            setInvoices(myInvoices);
            setInvoiceLimit(PAGE_SIZE);
            setLateLimit(PAGE_SIZE);

        } catch (err) {
            console.error(err);
            setError(err.reason || err.message || "Failed to load withdrawal data.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [wallet?.account, wallet?.provider]);

    const handleWithdraw = async () => {
        if (!wallet?.signer || balance <= 0n) return;

        const confirmed = window.confirm(
            `Withdraw ${ethers.formatEther(balance)} ETH?`
        );

        if (!confirmed) return;

        try {
            setWithdrawing(true);
            setError("");
            setSuccess("");

            await withdrawFunds(wallet.signer);

            setSuccess("Withdrawal completed successfully.");

            await fetchData();
        } catch (err) {
            console.error(err);
            setError(err.reason || err.message || "Withdrawal failed.");
        } finally {
            setWithdrawing(false);
        }
    };

    const handleCancelInvoice = async (invoiceId) => {
        const confirmed = window.confirm(
            `Are you sure you want to cancel invoice #${invoiceId}?`
        );

        if (!confirmed) return;

        try {
            setCancellingInvoice(invoiceId.toString());
            setError("");
            setSuccess("");

            await cancelInvoice(wallet.signer, invoiceId);

            setSuccess(`Invoice #${invoiceId} cancelled successfully.`);

            await fetchData();
        } catch (err) {
            console.error(err);
            setError(err.reason || err.message || "Failed to cancel invoice.");
        } finally {
            setCancellingInvoice(null);
        }
    };

    const lateInvoices = invoices.filter(
        ({ invoice }) =>
            Number(invoice.status) === 0 &&
            Number(invoice.dueDate) < Math.floor(Date.now() / 1000)
    );

    const formatDate = timestamp =>
        new Date(Number(timestamp) * 1000).toLocaleDateString();

    const formatAmount = amount =>
        Number(ethers.formatEther(amount)).toFixed(6);

    const renderInvoice = ({ invoice, id }) => (
        <div
            className="card mb-2"
            key={id.toString()}
        >
            <div className="card-body">
                <div className="d-flex justify-content-between align-items-start flex-wrap gap-2">
                    <div>
                        <h6 className="mb-1">
                            Invoice #{id.toString()}
                        </h6>

                        <p className="text-secondary small mb-1">
                            Customer: {invoice.customer}
                        </p>

                        <p className="text-secondary small mb-0">
                            Due date: {formatDate(invoice.dueDate)}
                        </p>
                    </div>

                    <div className="text-end">
                        <strong>
                            {formatAmount(invoice.amount)} ETH
                        </strong>

                        <div>
                            <span className={`badge ${
                                Number(invoice.status) === 0
                                    ? "text-bg-warning"
                                    : Number(invoice.status) === 1
                                        ? "text-bg-success"
                                        : "text-bg-secondary"
                            }`}>
                                {Number(invoice.status) === 0
                                    ? "Unpaid"
                                    : Number(invoice.status) === 1
                                        ? "Paid"
                                        : "Cancelled"}
                            </span>
                        </div>
                        {Number(invoice.status) === 0 && (
                            <button
                                className="btn btn-outline-danger btn-sm mt-2"
                                onClick={() => handleCancelInvoice(id)}
                                disabled={cancellingInvoice === id.toString()}
                            >
                                {cancellingInvoice === id.toString() ? (
                                    <>
                                        <span className="spinner-border spinner-border-sm me-1" />
                                        Cancelling...
                                    </>
                                ) : (
                                    "Cancel Invoice"
                                )}
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );

    if (!wallet?.account) {
        return (
            <div className="container py-5 text-center">
                <h4>Connect your wallet to view withdrawals</h4>
            </div>
        );
    }

    return (
        <div className="container py-4">
            <div className="mb-4">
                <h2 className="mb-1">Withdrawals</h2>
                <p className="text-secondary mb-0">
                    Manage your received payments.
                </p>
            </div>

            {error && (
                <div className="alert alert-danger">
                    {error}
                </div>
            )}

            {success && (
                <div className="alert alert-success">
                    {success}
                </div>
            )}

            <div className="row g-3">
                <div className="col-12 col-md-8 col-lg-6">
                    <div className="card shadow-sm">
                        <div className="card-body p-4">
                            <p className="text-secondary mb-2">
                                Available to withdraw
                            </p>

                            <h2 className="mb-4">
                                {loading
                                    ? <span className="spinner-border spinner-border-sm" />
                                    : `${formatAmount(balance)} ETH`
                                }
                            </h2>

                            <button
                                className="btn btn-primary w-100"
                                onClick={handleWithdraw}
                                disabled={loading || withdrawing || balance === 0n}
                            >
                                {withdrawing ? (
                                    <>
                                        <span className="spinner-border spinner-border-sm me-2" />
                                        Withdrawing...
                                    </>
                                ) : (
                                    "Withdraw ETH"
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <div className="accordion mt-4" id="withdrawalAccordion">
                
                <div className="accordion-item">
                    <h2 className="accordion-header">
                        <button
                            className="accordion-button"
                            type="button"
                            data-bs-toggle="collapse"
                            data-bs-target="#issuedInvoices"
                        >
                            <strong>Invoices Issued</strong>
                            <span className="badge text-bg-secondary ms-2">
                                {invoices.length}
                            </span>
                        </button>
                    </h2>

                    <div
                        id="issuedInvoices"
                        className="accordion-collapse collapse show"
                        data-bs-parent="#withdrawalAccordion"
                    >
                        <div className="accordion-body">

                            {loading ? (
                                <div className="text-center py-3">
                                    <span className="spinner-border" />
                                </div>
                            ) : invoices.length === 0 ? (
                                <p className="text-secondary mb-0">
                                    You haven't issued any invoices yet.
                                </p>
                            ) : (
                                <>
                                    {invoices
                                        .slice(0, invoiceLimit)
                                        .map(renderInvoice)}

                                    {invoiceLimit < invoices.length && (
                                        <button
                                            className="btn btn-outline-primary w-100 mt-2"
                                            onClick={() =>
                                                setInvoiceLimit(prev => prev + PAGE_SIZE)
                                            }
                                        >
                                            Load More
                                        </button>
                                    )}
                                </>
                            )}

                        </div>
                    </div>
                </div>

                {/* Late unpaid invoices */}
                <div className="accordion-item">
                    <h2 className="accordion-header">
                        <button
                            className="accordion-button collapsed"
                            type="button"
                            data-bs-toggle="collapse"
                            data-bs-target="#lateInvoices"
                        >
                            <strong>Late Unpaid Invoices</strong>
                            <span className="badge text-bg-danger ms-2">
                                {lateInvoices.length}
                            </span>
                        </button>
                    </h2>

                    <div
                        id="lateInvoices"
                        className="accordion-collapse collapse"
                        data-bs-parent="#withdrawalAccordion"
                    >
                        <div className="accordion-body">

                            {loading ? (
                                <div className="text-center py-3">
                                    <span className="spinner-border" />
                                </div>
                            ) : lateInvoices.length === 0 ? (
                                <p className="text-secondary mb-0">
                                    No late unpaid invoices.
                                </p>
                            ) : (
                                <>
                                    {lateInvoices
                                        .slice(0, lateLimit)
                                        .map(renderInvoice)}

                                    {lateLimit < lateInvoices.length && (
                                        <button
                                            className="btn btn-outline-primary w-100 mt-2"
                                            onClick={() =>
                                                setLateLimit(prev => prev + PAGE_SIZE)
                                            }
                                        >
                                            Load More
                                        </button>
                                    )}
                                </>
                            )}

                        </div>
                    </div>
                </div>

            </div>
        </div>
    );

}