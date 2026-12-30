# Blockchain Invoice & Subscription Platform

A decentralised invoice and subscription management platform built with Solidity, Foundry, React, and ethers.js. The platform allows users to create subscription plans, subscribe to services, generate invoices, make payments, and withdraw received funds using Ethereum-compatible wallets.

## Features

- **Subscription plans:** Create, activate, and deactivate subscription plans.
- **Subscriptions:** Customers can subscribe to plans and cancel their subscriptions.
- **Invoice generation:** Automatically generate an initial invoice when a customer subscribes, followed by scheduled invoices at the configured billing interval.
- **Invoice payments:** Customers can pay invoices using ETH through MetaMask.
- **Late fees:** Apply configurable late fees to overdue invoices.
- **Pull payments:** Suppliers can withdraw their available funds when they choose.
- **Invoice management:** View received invoices, issued invoices, unpaid invoices, and payment statuses.
- **Wallet integration:** Connect to the platform using MetaMask.

## Technology Stack

| Component | Technology |
|---|---|
| Smart contracts | Solidity |
| Smart contract development | Foundry |
| Frontend | React, Vite, JavaScript |
| Blockchain interaction | ethers.js v6 |
| Wallet | MetaMask |
| Automation | Node.js, node-cron |
| Blockchain development network | Anvil |
| Styling | Bootstrap |

## Project Structure

```text
project/
├── contracts/
│   ├── src/
│   │   ├── SubscriptionRegistry.sol
│   │   ├── InvoiceRegistry.sol
│   │   ├── InvoicePayment.sol
│   │   └── PullPayment.sol
│   ├── script/
│   ├── test/
│   ├── lib/
│   └── foundry.toml
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── contracts/
│   │   └── utils/
│   └── package.json
│
├── automation/
│   ├── index.js
│   ├── package.json
│   └── .env
│
├── .gitignore
└── README.md
```

## Smart Contract Architecture

The platform consists of four main smart contracts:

### SubscriptionRegistry

Responsible for managing subscription plans and customer subscriptions.

- Creates subscription plans.
- Allows customers to subscribe to plans.
- Tracks subscription status and next billing dates.
- Allows customers to cancel subscriptions.
- Allows suppliers to activate or deactivate plans.
- Generates invoices when subscriptions become due.

### InvoiceRegistry

Responsible for storing and managing invoices.

- Creates invoices requested by the SubscriptionRegistry.
- Stores invoice information, including supplier, customer, amount, due date, and late fee.
- Allows suppliers to cancel invoices.
- Tracks invoice payment status.
- Calculates the total amount due, including late fees.

### InvoicePayment

Responsible for processing invoice payments.

- Verifies that the caller is the invoice customer.
- Checks that the invoice has not already been paid or cancelled.
- Validates the payment amount.
- Marks invoices as paid.
- Transfers received ETH into the PullPayment contract.

### PullPayment

Responsible for holding supplier funds.

- Tracks pending payments for each supplier.
- Allows suppliers to withdraw their available balance.
- Uses a pull-payment mechanism to separate invoice payment processing from supplier withdrawals.

## Subscription and Invoice Workflow

1. A supplier creates a subscription plan.
2. A customer subscribes to the plan.
3. The subscription becomes active and its next billing date is calculated.
4. An initial invoice is generated immediately.
5. The customer pays the invoice.
6. The payment is credited to the supplier in PullPayment.
7. The automation service periodically checks active subscriptions.
8. When a subscription reaches its next billing date, a new invoice is generated.
9. The process continues until the customer cancels the subscription or the plan is deactivated.

**Note:** Deactivating a plan prevents new subscriptions and, with the current `generateInvoice()` implementation, also prevents future invoices for existing subscriptions. Reactivating the plan allows invoice generation to resume. Existing subscriptions are not automatically cancelled.

## Prerequisites

Install the following tools:

- [Node.js](https://nodejs.org/)
- [npm](https://www.npmjs.com/)
- [Foundry](https://getfoundry.sh/)
- [MetaMask](https://metamask.io/)

## Installation and Setup

### 1. Clone the repository

```bash
git clone <repository-url>
cd <project-folder>
```

### 2. Install smart contract dependencies

```bash
cd contracts
forge install
forge build
```

### 3. Start the local blockchain

In a separate terminal:

```bash
anvil
```

The default local RPC endpoint is:

```text
http://127.0.0.1:8545
```

The default Anvil chain ID is `31337`.

### 4. Deploy the smart contracts

From the `contracts` directory:

```bash
forge script script/DeployAll.s.sol:DeployAll \
    --rpc-url http://127.0.0.1:8545 \
    --broadcast
```

The deployment script should configure the contract addresses and permissions between the four contracts.

It should also export the deployed contract addresses and ABIs for the frontend.

### 5. Start the frontend

```bash
cd frontend
npm install
npm run dev
```

Open the local Vite URL displayed in the terminal.

Connect MetaMask to the local Anvil network.

### 6. Start the invoice automation service

Navigate to the automation directory:

```bash
cd automation
npm install
```

Create a `.env` file:

```env
RPC_URL=http://127.0.0.1:8545
PRIVATE_KEY=<automation-wallet-private-key>
START_BLOCK=2
```

Start the service:

```bash
npm start
```

The automation service checks subscriptions every five minutes and generates invoices when their next billing dates are reached.

**Security:** Never commit your `.env` file or expose the automation wallet's private key in the frontend.

## Development Commands

### Smart contracts

Run the following command from `contracts/`:

```bash
forge build
```

### Frontend

Run the following commands from `frontend/`:

```bash
npm install
npm run dev
npm run build
```

### Automation

Run the following commands from `automation/`:

```bash
npm install
npm start
```

## Network Configuration

The project can be configured to use different Ethereum-compatible networks.

| Network | Chain ID | RPC |
|---|---:|---|
| Anvil | 31337 | `http://127.0.0.1:8545` |
| Sepolia | 11155111 | Sepolia RPC provider |

When switching networks, deploy the contracts again and update the frontend deployment configuration.

## Security Considerations

- Smart contract functions validate permissions and invoice payment conditions.
- Supplier funds are withdrawn separately through PullPayment.
- The automation wallet is used only to submit scheduled invoice-generation transactions.
- The automation private key must remain outside the frontend and source control.
- On-chain invoice information is publicly accessible.
- Sensitive invoice documents or personal information should not be stored directly on-chain.

## AI use in creating the project

- AI used: ChatGPT

Where it was used:
- Assisted in deciding the project structure (which contracts to use)
- Contracts were mostly written without AI
- Assisted in creating the pages and components for the frontend
- Generated README

## License

This project is licensed under the MIT License.

