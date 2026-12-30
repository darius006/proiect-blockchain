import deployedAddresses from "../contracts/addresses.json";
import InvoiceRegistryArtifact from "../contracts/InvoiceRegistry.json";

import InvoicePaymentArtifact from "../contracts/InvoicePayment.json";
import PullPaymentArtifact from "../contracts/PullPayment.json";
import SubscriptionRegistryArtifact from "../contracts/SubscriptionRegistry.json";
import {ethers} from 'ethers';

const CONTRACTS = {
    InvoiceRegistry: {
        address: deployedAddresses.InvoiceRegistry,
        abi: InvoiceRegistryArtifact.abi
    },
    InvoicePayment: {
        address: deployedAddresses.InvoicePayment,
        abi: InvoicePaymentArtifact.abi
    },
    PullPayment: {
        address: deployedAddresses.PullPayment,
        abi: PullPaymentArtifact.abi
    },
    SubscriptionRegistry: {
        address: deployedAddresses.SubscriptionRegistry,
        abi: SubscriptionRegistryArtifact.abi
    }
};

const EXPECTED_CHAIN_ID = BigInt(deployedAddresses.chainId);

const KNOWN_NETWORKS = {
    31337: {
        chainId: '0x7a69',
        chainName: 'Anvil',
        rpcUrls: ['http://127.0.0.1:8545'],
        nativeCurrency: {name: 'Ether', symbol: 'ETH', decimals: 18}
    }
};


let browserProvider = null;

const getProvider = () => {
    // verificam daca user-ul are MetaMask
    if (!window.ethereum) {
        throw new Error("MetaMask is not installed. Please install MetaMask to use this application.");
    }

    // setam provider-ul ca MetaMask
    if (!browserProvider) {
        browserProvider = new ethers.BrowserProvider(window.ethereum);
    }
    return browserProvider;
};

let readOnlyProvider = null;

const getReadOnlyProvider = () => {
    if (!readOnlyProvider) {
        const rpcUrl =
            deployedAddresses.rpcUrl ||
            (Number(deployedAddresses.chainId) === 31337
                ? "http://127.0.0.1:8545"
                : null);

        if (!rpcUrl) {
            throw new Error("No read-only RPC URL configured.");
        }

        readOnlyProvider = new ethers.JsonRpcProvider(rpcUrl);
    }

    return readOnlyProvider;
};

// Without a signer, the contract can only be read (view functions, events).
// With a signer, it can also send transactions.
const getContract = (name, runner = getProvider()) => {
    const contract = CONTRACTS[name];
    return new ethers.Contract(contract.address, contract.abi, runner);
}

const ensureCorrectNetwork = async () => {
    const currentChainId = BigInt(await window.ethereum.request({method: 'eth_chainId'}));
    if (currentChainId === EXPECTED_CHAIN_ID) {
        return;
    }

    const chainIdHex = ethers.toQuantity(EXPECTED_CHAIN_ID);
    try {
        await window.ethereum.request({
            method: 'wallet_switchEthereumChain',
            params: [{chainId: chainIdHex}]
        });
    } catch (error) {
        const code = error?.code ?? error?.data?.originalError?.code;
        const network = KNOWN_NETWORKS[Number(EXPECTED_CHAIN_ID)];
        if (code === 4902 && network) {
            await window.ethereum.request({method: 'wallet_addEthereumChain', params: [network]});
        // chain ID gresit
        } else if (code === 4001) {
            throw new Error(`Please switch MetaMask to the network with chain ID ${EXPECTED_CHAIN_ID}.`);
        } else {
            throw error;
        }
    }
    browserProvider = null;
};

const assertContractDeployed = async (name) => {
    const contract = CONTRACTS[name];
    const code = await getProvider().getCode(contract.address);
    if (code === '0x') {
        throw new Error(
            `No ${name} contract found at ${contract.address} on chain ${EXPECTED_CHAIN_ID}. ` +
            `Deploy the contract and reload the page.`
        );
    }
};

const connectWalletMetamask = async () => {
    if (!window.ethereum) {
        throw new Error("MetaMask is not installed. Please install MetaMask to use this application.");
    }
    await window.ethereum.request({method: 'eth_requestAccounts'});
    await ensureCorrectNetwork();

    await assertContractDeployed("InvoicePayment");
    await assertContractDeployed("InvoiceRegistry");
    await assertContractDeployed("PullPayment");
    await assertContractDeployed("SubscriptionRegistry");
    
    return getProvider().getSigner();
};

const getSignerFor = (address) => getProvider().getSigner(address);

const setupMetaMaskListeners = (onAccountChanged, onNetworkChanged) => {
    if (!window.ethereum) {
        return () => {};
    }

    const handleAccountsChanged = (accounts) => {
        onAccountChanged(accounts.length === 0 ? null : accounts[0]);
    };

    const handleChainChanged = (chainId) => {
        browserProvider = null;
        onNetworkChanged(chainId);
    };

    window.ethereum.on('accountsChanged', handleAccountsChanged);
    window.ethereum.on('chainChanged', handleChainChanged);

    return () => {
        window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
        window.ethereum.removeListener('chainChanged', handleChainChanged);
    };
};

// functii pentru a interactiona cu contractul SubscriptionRegistry

const createPlan = async (signer, amount, interval, timeToPay, lateFee) => {
    const contract = getContract("SubscriptionRegistry", signer);

    const intervalSec = interval * 24 * 3600;
    const timeToPaySec = timeToPay * 24 * 3600;

    const tx = await contract.createPlan(amount, intervalSec, timeToPaySec, lateFee);
    return tx.wait();
};

const subscribeToPlan = async (signer, planId) => {
    const contract = getContract("SubscriptionRegistry", signer);

    const tx = await contract.subscribe(planId);
    return tx.wait();
};

const cancelSubscription = async (signer, subId) => {
    const contract = getContract("SubscriptionRegistry", signer);

    const tx = await contract.cancelSub(subId);
    return tx.wait();
};

// activare si dezactivare planuri
export const deactivatePlan = async (signer, planId) => {
    const contract = getContract("SubscriptionRegistry", signer);
    const tx = await contract.deactivatePlan(planId);
    return tx.wait();
};

export const activatePlan = async (signer, planId) => {
    const contract = getContract("SubscriptionRegistry", signer);
    const tx = await contract.activatePlan(planId);
    return tx.wait();
};

// functii pentru InvoiceRegistry

export const getInvoiceFullPrice = async (invoiceId, provider = getProvider()) => {
    const contract = getContract("InvoiceRegistry", provider);
    return await contract.fullPrice(invoiceId);
};

// plata facturilor 

export const payInvoice = async (signer, invoiceId, amount) => {
    const contract = getContract("InvoicePayment", signer);

    const tx = await contract.payInvoice(invoiceId, {
        value: amount
    });

    return tx.wait();
};

// obtinerea banilor din plata facturilor

export const withdrawFunds = async (signer) => {
    const contract = getContract("PullPayment", signer);

    const tx = await contract.withdraw();
    return tx.wait();
};

// anularea facturilor

export const cancelInvoice = async (signer, invoiceId) => {
    const contract = getContract("InvoiceRegistry", signer);

    const tx = await contract.cancelInvoice(invoiceId);
    return tx.wait();
};

// exportam

const INVOICE_REGISTRY_ADDRESS = CONTRACTS.InvoiceRegistry.address;
const INVOICE_PAYMENT_ADDRESS = CONTRACTS.InvoicePayment.address;
const PULL_PAYMENT_ADDRESS = CONTRACTS.PullPayment.address;
const SUBSCRIPTION_REGISTRY_ADDRESS = CONTRACTS.SubscriptionRegistry.address;

export {
    INVOICE_REGISTRY_ADDRESS,
    INVOICE_PAYMENT_ADDRESS,
    PULL_PAYMENT_ADDRESS,
    SUBSCRIPTION_REGISTRY_ADDRESS,
    getContract,
    getProvider,
    connectWalletMetamask,
    getSignerFor,
    setupMetaMaskListeners,
    createPlan,
    subscribeToPlan,
    getReadOnlyProvider,
    cancelSubscription
};

