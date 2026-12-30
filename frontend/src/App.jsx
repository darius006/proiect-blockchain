import { Routes, Route } from "react-router-dom";

import Layout from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import Plans from "./pages/Plans";
import ReceivedInvoices from "./pages/ReceivedInvoices";
import Withdrawals from "./pages/Withdrawals";
import AccountSubscriptions from "./pages/AccountSubscriptions";
import Subscriptions from "./pages/Subscriptions";

function App() {
    return (
        <Routes>
            <Route element={<Layout />}>
                <Route path="/" element={<Dashboard />} />
                <Route path="/my-plans" element={<Plans />} />
                <Route path="/received" element={<ReceivedInvoices />} />
                <Route path="/withdrawals" element={<Withdrawals />} />
                <Route path="/subscriptions" element={<Subscriptions />} />
                <Route path="/account/:address" element={<AccountSubscriptions />} />
            </Route>
        </Routes>
    );
}

export default App;