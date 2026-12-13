// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.36;

import {Script, console} from "../lib/forge-std/src/Script.sol";
import {VmSafe} from "../lib/forge-std/src/Vm.sol";
import {InvoiceRegistry} from "../src/InvoiceRegistry.sol";
import {PullPayment} from "../src/PullPayment.sol";
import {InvoicePayment} from "../src/InvoicePayment.sol";

contract DeployAll is Script {
    string internal constant FRONTEND_DIR = "../frontend/src/contracts/";

    function run() external {
        vm.startBroadcast();

        (, address deployer,) = vm.readCallers();

        InvoiceRegistry ir = new InvoiceRegistry();
        PullPayment pp = new PullPayment();
        InvoicePayment ip = new InvoicePayment(
            address(ir),
            address(pp)
        );

        pp.setPaymentContract(address(ip));

        vm.stopBroadcast();

        console.log("Admin (deployer):", deployer);
        console.log("InvoiceRegistry deployed to:", address(ir));
        console.log("PullPayment deployed to:", address(pp));
        console.log("InvoicePayment deployed to:", address(ip));

        if (vm.isContext(VmSafe.ForgeContext.ScriptBroadcast)) {
            _exportToFrontend(ir, pp, ip, deployer);
        } else {
            console.log("Dry run: frontend files not updated (add --broadcast).");
        }
    }

    function _exportToFrontend(InvoiceRegistry ir, PullPayment pp, InvoicePayment ip, address deployer) internal {
        string memory obj = "deployment";
        vm.serializeAddress(obj, "InvoiceRegistry", address(ir));
        vm.serializeAddress(obj, "PullPayment", address(pp));
        vm.serializeAddress(obj, "InvoicePayment", address(ip));
        vm.serializeAddress(obj, "admin", deployer);
        vm.serializeUint(obj, "chainId", block.chainid);
        string memory json = vm.serializeUint(obj, "fromBlock", block.number);

        vm.writeJson(json, string.concat(FRONTEND_DIR, "addresses.json"));
        vm.writeFile(
            string.concat(FRONTEND_DIR, "InvoiceRegistry.json"),
            vm.readFile("out/InvoiceRegistry.sol/InvoiceRegistry.json")
        );

        vm.writeFile(
            string.concat(FRONTEND_DIR, "PullPayment.json"),
            vm.readFile("out/PullPayment.sol/PullPayment.json")
        );

        vm.writeFile(
            string.concat(FRONTEND_DIR, "InvoicePayment.json"),
            vm.readFile("out/InvoicePayment.sol/InvoicePayment.json")
        );

        console.log("ABI and address exported to", FRONTEND_DIR);
    }
}