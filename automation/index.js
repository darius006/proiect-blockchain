import "dotenv/config";
import cron from "node-cron";
import { ethers } from "ethers";
import { readFileSync } from "node:fs";

const addresses = JSON.parse(
    readFileSync(
        new URL("../frontend/src/contracts/addresses.json", import.meta.url),
        "utf8"
    )
);

const artifact = JSON.parse(
    readFileSync(
        new URL(
            "../contracts/out/SubscriptionRegistry.sol/SubscriptionRegistry.json",
            import.meta.url
        ),
        "utf8"
    )
);

const provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
const wallet = new ethers.Wallet(process.env.PRIVATE_KEY, provider);

const registry = new ethers.Contract(
    addresses.SubscriptionRegistry,
    artifact.abi,
    wallet
);

const START_BLOCK = Number(process.env.START_BLOCK || 0);

let isRunning = false;

async function checkSubscriptions() {
    if (isRunning) {
        console.log("Previous check is still running. Skipping.");
        return;
    }

    isRunning = true;

    try {
        console.log("Checking subscriptions...");

        const latestBlock = await provider.getBlockNumber();

        const events = await registry.queryFilter(
            registry.filters.SubscriptionAdded(),
            START_BLOCK,
            latestBlock
        );

        const subscriptionIds = [
            ...new Set(events.map(event => event.args.subId))
        ];

        console.log(`Found ${subscriptionIds.length} subscriptions.`);

        for (const subId of subscriptionIds) {
            try {
                const sub = await registry.subscriptions(subId);

                if (!sub.active) {
                    console.log(`Subscription ${subId} is inactive. Skipping.`);
                    continue;
                }

                const plan = await registry.plans(sub.planId);

                if (!plan.active) {
                    console.log(`Plan ${sub.planId} is inactive. Skipping.`);
                    continue;
                }
                
                const now = Math.floor(Date.now() / 1000);

                if (Number(sub.nextBillingDate) > now) continue;

                console.log(`Generating invoice for ${subId}...`);

                const tx = await registry.generateInvoice(subId);
                const receipt = await tx.wait();

                console.log(
                    `Invoice generated for ${subId}. Transaction: ${receipt.hash}`
                );
            } catch (error) {
                console.error(
                    `Failed to process subscription ${subId}:`,
                    error.shortMessage || error.message
                );
            }
        }
    } catch (error) {
        console.error("Subscription check failed:", error.message);
    } finally {
        isRunning = false;
    }
}

// Check once when the service starts.
await checkSubscriptions();

// Then check every five minutes.
cron.schedule("*/5 * * * *", checkSubscriptions);

console.log("Invoice automation service is running.");