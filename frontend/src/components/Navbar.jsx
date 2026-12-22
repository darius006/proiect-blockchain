import { NavLink } from "react-router-dom";
import { useWallet } from "../context/WalletContext";

function Navbar() {
    const { wallet, connectWallet, disconnectWallet } = useWallet();

    return (
        <nav className="navbar navbar-expand-lg navbar-light bg-white border-bottom shadow-sm sticky-top">
            <div className="container-fluid px-4 px-lg-5">

                <NavLink className="navbar-brand fw-bold fs-4" to="/">
                    <i className="bi bi-receipt-cutoff text-primary me-2"></i>
                    InvoChain
                </NavLink>

                <button
                    className="navbar-toggler"
                    type="button"
                    data-bs-toggle="collapse"
                    data-bs-target="#mainNavbar"
                    aria-controls="mainNavbar"
                    aria-expanded="false"
                    aria-label="Toggle navigation"
                >
                    <span className="navbar-toggler-icon"></span>
                </button>

                <div className="collapse navbar-collapse" id="mainNavbar">

                    <ul className="navbar-nav mx-auto gap-lg-3 mt-3 mt-lg-0">

                        <li className="nav-item">
                            <NavLink
                                to="/"
                                end
                                className={({ isActive }) =>
                                    `nav-link fw-semibold ${isActive ? "active text-primary" : "text-secondary"}`
                                }
                            >
                                <i className="bi bi-grid me-2"></i>
                                Dashboard
                            </NavLink>
                        </li>

                        <li className="nav-item">
                            <NavLink
                                to="/invoices"
                                className={({ isActive }) =>
                                    `nav-link fw-semibold ${isActive ? "active text-primary" : "text-secondary"}`
                                }
                            >
                                <i className="bi bi-file-earmark-text me-2"></i>
                                My Invoices
                            </NavLink>
                        </li>

                        <li className="nav-item">
                            <NavLink
                                to="/received"
                                className={({ isActive }) =>
                                    `nav-link fw-semibold ${isActive ? "active text-primary" : "text-secondary"}`
                                }
                            >
                                <i className="bi bi-inbox me-2"></i>
                                Received
                            </NavLink>
                        </li>

                        <li className="nav-item">
                            <NavLink
                                to="/withdrawals"
                                className={({ isActive }) =>
                                    `nav-link fw-semibold ${isActive ? "active text-primary" : "text-secondary"}`
                                }
                            >
                                <i className="bi bi-wallet2 me-2"></i>
                                Withdrawals
                            </NavLink>
                        </li>

                    </ul>

                    <div className="d-flex align-items-center gap-2 mt-3 mt-lg-0">
                        {wallet ? (
                            <>
                                <span className="badge bg-success-subtle text-success px-3 py-2">
                                    <i className="bi bi-circle-fill me-2"></i>
                                    {`${wallet.account.slice(0, 6)}...${wallet.account.slice(-4)}`}
                                </span>

                                <button
                                    className="btn btn-outline-danger btn-sm"
                                    onClick={disconnectWallet}
                                >
                                    Disconnect
                                </button>
                            </>
                        ) : (
                            <button
                                className="btn btn-primary px-4"
                                onClick={connectWallet}
                            >
                                <i className="bi bi-wallet2 me-2"></i>
                                Connect Wallet
                            </button>
                        )}
                    </div>

                </div>
            </div>
        </nav>
    );
}

export default Navbar;