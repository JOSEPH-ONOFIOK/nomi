// On-chain config for the Nyro claim page.
//
// Fill CLAIM_ADDRESS + NFT_ADDRESS after nyrodev deploys. Until CLAIM_ADDRESS
// is a real 0x address the /claim page shows a "mint not open yet" state and
// never tries to call the chain.

import { bsc } from "wagmi/chains";

export const CHAIN = bsc; // BNB Chain (56)

// The deployed NyroClaim distributor (BNB Chain). Live.
export const CLAIM_ADDRESS = (process.env.NEXT_PUBLIC_CLAIM_ADDRESS ?? "0xFF01dcaB6638EdEc5787b3111DEc1179f3DFe7EC") as `0x${string}` | "";
// The Nyro NFT collection contract (BNB Chain, ERC-721, name "Nyro", 1500 supply).
export const NFT_ADDRESS = (process.env.NEXT_PUBLIC_NFT_ADDRESS ?? "0xE60E42D9fECC8B1f87DD448634857D6E08fd5F1a") as `0x${string}`;

// FCFS claim price, charged in BNB by the contract. The UI never shows this;
// the amount only appears in the user's wallet when they confirm the claim.
// Pin it to "$0.20 worth of BNB" right before mint, and pass the SAME value to
// the contract's setConfig. Placeholder below assumes ~$1,460/BNB.
export const FCFS_PRICE_BNB = (process.env.NEXT_PUBLIC_FCFS_PRICE_BNB ?? "0.000137") as string;

export const claimLive = /^0x[0-9a-fA-F]{40}$/.test(CLAIM_ADDRESS);

// Mint is OPEN NOW. The countdown reads this; a past time shows "live" instead
// of a timer. (Was 4PM WAT; opened early.)
export const MINT_AT = process.env.NEXT_PUBLIC_MINT_AT ?? "2026-12-13T00:00:00Z";

// Only the functions the page calls.
export const NYRO_CLAIM_ABI = [
  { type: "function", name: "claimGtd", stateMutability: "nonpayable", inputs: [{ name: "proof", type: "bytes32[]" }], outputs: [] },
  { type: "function", name: "claimFcfs", stateMutability: "payable", inputs: [{ name: "proof", type: "bytes32[]" }], outputs: [] },
  { type: "function", name: "claimed", stateMutability: "view", inputs: [{ name: "", type: "address" }], outputs: [{ type: "bool" }] },
  { type: "function", name: "fcfsPrice", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
  { type: "function", name: "startTime", stateMutability: "view", inputs: [], outputs: [{ type: "uint64" }] },
  { type: "function", name: "remaining", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
  { type: "function", name: "paused", stateMutability: "view", inputs: [], outputs: [{ type: "bool" }] },
  { type: "function", name: "progress", stateMutability: "view", inputs: [], outputs: [
    { name: "gtdClaimed", type: "uint256" }, { name: "gtdCap", type: "uint256" },
    { name: "fcfsClaimed", type: "uint256" }, { name: "fcfsCap", type: "uint256" },
  ] },
  { type: "event", name: "Claimed", inputs: [
    { name: "who", type: "address", indexed: true },
    { name: "tokenId", type: "uint256", indexed: true },
    { name: "gtd", type: "bool", indexed: false },
    { name: "paid", type: "uint256", indexed: false },
  ] },
] as const;
