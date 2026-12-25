import { createContext, useContext, useEffect, useState } from "react";
import {
    connectWalletMetamask,
    setupMetaMaskListeners
} from "../utils/EthersUtils";

const WalletContext = createContext(null);

export function WalletProvider({ children }) {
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
                balance: Number(
                    (Number(balance) / 1e18).toFixed(6)
                ),
                chainId: Number(network.chainId)
            });
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const disconnectWallet = () => {
        setWallet(null);
        setError(null);
    };

    useEffect(() => {
        const unsubscribe = setupMetaMaskListeners(
            async (account) => {
                if (!account) {
                    disconnectWallet();
                } else {
                    await connectWallet();
                }
            },
            () => {
                disconnectWallet();
            }
        );

        return unsubscribe;
    }, []);

    return (
        <WalletContext.Provider
            value={{
                wallet,
                loading,
                error,
                connectWallet,
                disconnectWallet
            }}
        >
            {children}
        </WalletContext.Provider>
    );
}

export function useWallet() {
    return useContext(WalletContext);
}
