import { getInvoiceFullPrice, payInvoice, getContract} from "../utils/EthersUtils";
import { useEffect, useState } from "react";

export default function InvoiceCard({ invoice, invoiceId, wallet, onUpdate}) {
    const status = Number(invoice.status);

    const statusInfo = {
        0: { label: "Unpaid", className: "bg-warning text-dark" },
        1: { label: "Paid", className: "bg-success" },
        2: { label: "Cancelled", className: "bg-secondary" }
    };

    const currentStatus = statusInfo[status] || {
        label: "Unknown",
        className: "bg-dark"
    };
    
    const [fullPrice, setFullPrice] = useState(null);
    const [paying, setPaying] = useState([]);

    useEffect(() => {
        const fetchFullPrice = async () => {
            try {
                const price = await getInvoiceFullPrice(invoiceId);
                setFullPrice(price);
            } catch (error) {
                console.error("Failed to fetch invoice full price:", error);
            }
        };

        fetchFullPrice();

    }, [invoiceId]);

    const handlePayInvoice = async () => {
        try {
            setPaying(true);

            const price = await getInvoiceFullPrice(invoiceId);

            const invoiceRegistry = getContract("InvoiceRegistry", wallet.provider);
            const pullPayment = getContract("PullPayment", wallet.provider);
            const payment = getContract("InvoicePayment", wallet.provider);

            console.log("Deployed InvoicePayment:", await payment.getAddress());


            console.log(
                "PullPayment authorized payment:",
                await pullPayment.paymentContract()
            );

            const confirmed = window.confirm(
                `Pay ${Number(price) / 1e18} ETH for this invoice?`
            );

            if (!confirmed) return;

            await payInvoice(wallet.signer, invoiceId, price);

            await onUpdate();
        } catch (error) {
            console.error(error);
            alert(error.reason || error.message);
        } finally {
            setPaying(false);
        }
    };

    const isLate = status === 0 &&
    Number(invoice.dueDate) < Math.floor(Date.now() / 1000);

    return (
        <div className="col-12 col-md-6 col-xl-4">
            <div className="card h-100 shadow-sm">
                <div className="card-body">
                    <div className="d-flex justify-content-between align-items-start mb-3">
                        <div>
                            <small className="text-muted">Invoice</small>
                            <h5>#{invoiceId.toString()}</h5>
                        </div>

                        <span className={`badge ${isLate ? "bg-danger" : currentStatus.className}`}>
                            {isLate ? "Late" : currentStatus.label}
                        </span>
                    </div>

                    <hr />

                    <small className="text-muted">Supplier</small>
                    <p className="text-break">{invoice.supplier}</p>

                    <small className="text-muted">Amount</small>
                    <h4>
                        {Number(fullPrice) / 1e18} ETH
                        {isLate && (
                            <small className="text-muted ms-2">
                                (with late fee)
                            </small>
                        )}
                    </h4>

                    <div className="row mt-3">
                        <div className="col-6">
                            <small className="text-muted">Due date</small>
                            <p>
                                {new Date(
                                    Number(invoice.dueDate) * 1000
                                ).toLocaleDateString()}
                            </p>
                        </div>

                        <div className="col-6">
                            <small className="text-muted">Late fee</small>
                            <p>{invoice.lateFee.toString()}%</p>
                        </div>
                    </div>
                </div>

                {status === 0 && (
                    <div className="card-footer bg-white text-end">
                        <button className="btn btn-outline-primary btn-sm" onClick={handlePayInvoice}>
                            Pay invoice
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}