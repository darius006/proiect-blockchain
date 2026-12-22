import { BrowserRouter, Routes, Route } from "react-router-dom";

import Layout from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import MyInvoices from "./pages/MyInvoices";
import ReceivedInvoices from "./pages/ReceivedInvoices";
import Withdrawals from "./pages/Withdrawals";

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route element={<Layout />}>
                    <Route path="/" element={<Dashboard />} />
                    <Route path="/invoices" element={<MyInvoices />} />
                    <Route path="/received" element={<ReceivedInvoices />} />
                    <Route path="/withdrawals" element={<Withdrawals />} />
                </Route>
            </Routes>
        </BrowserRouter>
    );
}

export default App;