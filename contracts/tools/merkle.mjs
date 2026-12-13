// Build the GTD + FCFS Merkle roots and per-wallet proofs for NyroClaim.
//
// Leaves MUST match the contract: keccak256(abi.encodePacked(address)).
// Tree MUST match OpenZeppelin MerkleProof.verify: sorted-pair keccak256.
//
// Usage:
//   node contracts/tools/merkle.mjs --gtd gtd.json --fcfs fcfs.json --out build/
//
// Input files are JSON arrays of wallet addresses, e.g. ["0xabc...", "0xdef..."].
// Pull them straight from the live DB with contracts/tools/wallets.mjs first.
//
// Output (in --out dir):
//   roots.json      { gtdRoot, fcfsRoot, counts }
//   gtd-proofs.json  { "0xabc...": ["0x..","0x.."], ... }   (lowercased keys)
//   fcfs-proofs.json { ... }
//
// Requires: npm i -D ethers  (uses ethers' keccak256 / solidityPacked)

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { keccak256, getBytes, solidityPacked, getAddress } from "ethers";

function arg(name, def) {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : def;
}

const gtdPath = arg("gtd", "gtd.json");
const fcfsPath = arg("fcfs", "fcfs.json");
const outDir = arg("out", "build");

// leaf = keccak256(abi.encodePacked(address)) — bytes, matching the contract's _leaf
const leafOf = (addr) => getBytes(keccak256(solidityPacked(["address"], [getAddress(addr)])));

// sorted-pair hash, matching OpenZeppelin MerkleProof
const hashPair = (a, b) => {
  const [x, y] = Buffer.compare(Buffer.from(a), Buffer.from(b)) <= 0 ? [a, b] : [b, a];
  return getBytes(keccak256(Buffer.concat([Buffer.from(x), Buffer.from(y)])));
};

function buildTree(addresses) {
  // de-dupe + normalize; drop anything that isn't a valid address
  const seen = new Set();
  const leaves = [];
  const addrByLeaf = new Map();
  for (const a of addresses) {
    let norm;
    try { norm = getAddress(a); } catch { continue; } // skip invalid
    const low = norm.toLowerCase();
    if (seen.has(low)) continue;
    seen.add(low);
    const leaf = leafOf(norm);
    leaves.push(leaf);
    addrByLeaf.set(Buffer.from(leaf).toString("hex"), low);
  }
  if (!leaves.length) return { root: "0x" + "00".repeat(32), proofs: {}, count: 0 };

  // layers of the tree, leaves sorted so the tree is deterministic
  leaves.sort(Buffer.compare);
  const layers = [leaves];
  while (layers[layers.length - 1].length > 1) {
    const prev = layers[layers.length - 1];
    const next = [];
    for (let i = 0; i < prev.length; i += 2) {
      next.push(i + 1 < prev.length ? hashPair(prev[i], prev[i + 1]) : prev[i]);
    }
    layers.push(next);
  }
  const root = "0x" + Buffer.from(layers[layers.length - 1][0]).toString("hex");

  // proof for each leaf
  const proofs = {};
  for (const leaf of leaves) {
    const proof = [];
    let idx = layers[0].findIndex((l) => Buffer.compare(l, leaf) === 0);
    for (let lvl = 0; lvl < layers.length - 1; lvl++) {
      const layer = layers[lvl];
      const pairIdx = idx ^ 1;
      if (pairIdx < layer.length) proof.push("0x" + Buffer.from(layer[pairIdx]).toString("hex"));
      idx = Math.floor(idx / 2);
    }
    proofs[addrByLeaf.get(Buffer.from(leaf).toString("hex"))] = proof;
  }
  return { root, proofs, count: leaves.length };
}

const gtd = buildTree(JSON.parse(readFileSync(gtdPath, "utf8")));
const fcfs = buildTree(JSON.parse(readFileSync(fcfsPath, "utf8")));

mkdirSync(outDir, { recursive: true });
writeFileSync(`${outDir}/roots.json`, JSON.stringify({ gtdRoot: gtd.root, fcfsRoot: fcfs.root, counts: { gtd: gtd.count, fcfs: fcfs.count } }, null, 2));
writeFileSync(`${outDir}/gtd-proofs.json`, JSON.stringify(gtd.proofs, null, 2));
writeFileSync(`${outDir}/fcfs-proofs.json`, JSON.stringify(fcfs.proofs, null, 2));

console.log("GTD  root:", gtd.root, "(", gtd.count, "wallets )");
console.log("FCFS root:", fcfs.root, "(", fcfs.count, "wallets )");
console.log("wrote roots.json, gtd-proofs.json, fcfs-proofs.json to", outDir);
