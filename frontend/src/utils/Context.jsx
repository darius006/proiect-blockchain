import { useMemo, useState } from "react";
import { WalletContext } from "./WalletContext.js";
import { connectWalletMetamask } from "./EthersUtils";

export const WalletProvider = ({ children }) => {
    const [wallet, setWallet] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const connectWallet = async () => {
        try {
            setLoading(true);
            setError(null);

            const signer = await connectWalletMetamask();
            const account = await signer.getAddress();
            const provider = signer.provider;
            const balance = await provider.getBalance(account);
            const network = await provider.getNetwork();

            setWallet({
                account,
                signer,
                provider,
                balance: Number((Number(balance) / 1e18).toFixed(6)),
                chainId: Number(network.chainId)
            });
        } catch (err) {
            console.error("Wallet connection failed:", err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const disconnectWallet = () => {
        setWallet(null);
        setError(null);
    };
    
    const [refreshData, setRefreshData] = useState(false);

    const refresh = () => {
        setRefreshData(prev => !prev);
    };

    const value = useMemo(() => ({
        wallet,
        loading,
        error,
        connectWallet,
        disconnectWallet,
        refreshData,
        refresh
    }), [wallet, loading, error, refreshData]);

    return (
        <WalletContext.Provider value={value}>
            {children}
        </WalletContext.Provider>
    );

};