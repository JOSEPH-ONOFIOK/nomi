// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console} from "forge-std/Script.sol";
import {NyroClaim} from "../NyroClaim.sol";

/**
 * Deploys NyroClaim.
 *
 * Reads from env:
 *   NFT_ADDRESS   the deployed Nyro ERC-721 (must already exist on-chain)
 *   TREASURY      the wallet holding the 1,500 minted Nyros
 *   OWNER         admin of the claim contract (can be the deployer)
 *   PRIVATE_KEY   deployer key (nyrodev)
 *
 * Run:
 *   forge script script/Deploy.s.sol:Deploy --rpc-url bsc --broadcast --verify
 */
contract Deploy is Script {
    function run() external {
        address nft = vm.envAddress("NFT_ADDRESS");
        address treasury = vm.envAddress("TREASURY");
        address owner = vm.envAddress("OWNER");

        require(nft.code.length > 0, "NFT contract not deployed yet (mint first)");

        // Signer comes from the CLI (--interactive / --private-key / --ledger),
        // so the key never has to live in .env.
        vm.startBroadcast();
        NyroClaim claim = new NyroClaim(nft, treasury, owner);
        vm.stopBroadcast();

        console.log("NyroClaim deployed at:", address(claim));
        console.log("  nft      :", nft);
        console.log("  treasury :", treasury);
        console.log("  owner    :", owner);
        console.log("Next: treasury setApprovalForAll(claim, true); then addTokenIds / setCaps / setConfig.");
    }
}
