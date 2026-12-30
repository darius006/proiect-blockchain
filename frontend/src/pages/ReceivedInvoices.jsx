import { useState, useEffect } from "react"
import { useWallet } from "../utils/WalletContext";
import { getContract } from "../utils/EthersUtils";
import InvoiceCard from "../components/InvoiceCard";

function ReceivedInvoices() {
    const { wallet, refreshData, refresh } = useWallet();

    const [allInvoices, setAllInvoices] = useState([]);
    const [unpaidInvoices, setUnpaidInvoices] = useState([]);
    const [completedInvoices, setCompletedInvoices] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        let cancelled = false;

        const fetchInvoices = async () => {
            if (!wallet?.account) {
                setLoading(false);
                setAllInvoices([]);
                setUnpaidInvoices([]);
                setCompletedInvoices([]);
                return;
            }

            try {
                setLoading(true);
                setError("");

                const account = wallet.account.toLowerCase();

                const invoiceRegistry = getContract(
                    "InvoiceRegistry",
                    wallet.provider
                )

                const events = await invoiceRegistry.queryFilter(
                    invoiceRegistry.filters.InvoiceCreated()
                );

                const myInvoiceIds = events
                    .filter(event => event.args[2].toLowerCase() === account)
                    .map(event => event.args[0]);

                const allInvoices = await Promise.all(
                    myInvoiceIds.map(id => invoiceRegistry.getInvoice(id))
                )

                const unpInvoices = allInvoices
                    .map((invoice, index) => ({
                        invoice,
                        id: myInvoiceIds[index]
                    }))
                    .filter(item => Number(item.invoice.status) === 0)
                    .sort((a, b) => Number(a.invoice.dueDate) - Number(b.invoice.dueDate));

                const compInvoices = allInvoices
                    .map((invoice, index) => ({
                        invoice,
                        id: myInvoiceIds[index]
                    }))
                    .filter(item => Number(item.invoice.status) === 1 || Number(item.invoice.status) === 2)
                    .sort((a, b) => Number(a.invoice.dueDate) - Number(b.invoice.dueDate));

                if (!cancelled) {
                    setCompletedInvoices(compInvoices);
                    setUnpaidInvoices(unpInvoices);
                    setAllInvoices(allInvoices);
                }
            }
            catch (err) {
                if (!cancelled) {
                    setError(err.message || "Failed to load invoices.");
                }
            }
            finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }
        fetchInvoices();

        return () => {
            cancelled = true;
        }
    }, [wallet?.account, wallet?.provider, refreshData]);

    if (!wallet?.account) {
        return (
            <div className="container mt-4">
                <h2>Received Invoices</h2>
                <div className="alert alert-info">
                    Connect your wallet to view your invoices.
                </div>
            </div>
        );
    }

    if (loading) {
        return (
            <div className="container mt-4">
                <p>Loading invoices...</p>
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
            <h2>Received Invoices</h2>
            <p className="text-muted">
                Manage invoices issued to your wallet.
            </p>

            {allInvoices.length === 0 ? (
                <div className="alert alert-light border text-center py-5">
                    <h5>No invoices yet</h5>
                    <p className="text-muted mb-0">
                        This account has not received any invoices yet.
                    </p>
                </div>
            ) : (
                <div className="accordion mt-4" id="invoiceAccordion">

                    <div className="accordion-item">
                        <h2 className="accordion-header">
                            <button
                                className="accordion-button"
                                type="button"
                                data-bs-toggle="collapse"
                                data-bs-target="#unpaidInvoices"
                            >
                                <strong>Unpaid Invoices</strong>
                                <span className="badge bg-warning text-dark ms-2">
                                    {unpaidInvoices.length}
                                </span>
                            </button>
                        </h2>

                        <div
                            id="unpaidInvoices"
                            className="accordion-collapse collapse show"
                            data-bs-parent="#invoiceAccordion"
                        >
                            <div className="accordion-body">
                                {unpaidInvoices.length === 0 ? (
                                    <p className="text-muted mb-0">
                                        No unpaid invoices.
                                    </p>
                                ) : (
                                    <div className="row g-3">
                                        {unpaidInvoices.map(({ invoice, id }) => (
                                            <InvoiceCard
                                                key={id.toString()}
                                                invoice={invoice}
                                                invoiceId={id}
                                                wallet={wallet}
                                                onUpdate={refresh}
                                            />
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="accordion-item">
                        <h2 className="accordion-header">
                            <button
                                className="accordion-button collapsed"
                                type="button"
                                data-bs-toggle="collapse"
                                data-bs-target="#completedInvoices"
                            >
                                <strong>Paid / Cancelled Invoices</strong>
                                <span className="badge bg-secondary ms-2">
                                    {completedInvoices.length}
                                </span>
                            </button>
                        </h2>

                        <div
                            id="completedInvoices"
                            className="accordion-collapse collapse"
                            data-bs-parent="#invoiceAccordion"
                        >
                            <div className="accordion-body">
                                {completedInvoices.length === 0 ? (
                                    <p className="text-muted mb-0">
                                        No paid or cancelled invoices.
                                    </p>
                                ) : (
                                    <div className="row g-3">
                                        {completedInvoices.map(({ invoice, id }) => (
                                            <InvoiceCard
                                                key={id.toString()}
                                                invoice={invoice}
                                                invoiceId={id}
                                                onUpdate={refresh}
                                            />
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                </div>
            )}
        </div>
    );
}

export default ReceivedInvoices;