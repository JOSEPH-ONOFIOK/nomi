# Nyro claim — GTD (free) + FCFS (0.0025 BNB)

The 1,500 reserved Nyros are minted to a **treasury wallet** first, then explorers
claim their own on-chain from `nyroonbnb.xyz/claim`. Claiming moves an NFT from the
treasury into the claimer:

- **GTD** (the 500 verified Explorer List wallets) → **FREE** (claimer pays gas only)
- **FCFS** (the waitlist wallets) → **0.0025 BNB** (≈ $0.20) to the treasury

Eligibility is a **Merkle allowlist**: one root per tier, a per-wallet proof submitted
with the claim. One claim per address.

## Pieces

| File | What it is | Who runs it |
|---|---|---|
| `NyroClaim.sol` | The distributor contract. Holds no NFTs; pulls from treasury via operator approval. | **nyrodev deploys + reviews** |
| `tools/wallets.mjs` | Exports the GTD/FCFS wallet lists from the live DB. Read-only. | us, after mint |
| `tools/merkle.mjs` | Turns those lists into the two roots + per-wallet proofs. | us, after mint |

## Launch sequence

1. **Mint** the 1,500 Nyros to the treasury wallet (this deploys the NFT contract).
2. nyrodev **deploys `NyroClaim`** with `(nftAddress, treasury, owner)`.
3. Treasury calls `nft.setApprovalForAll(nyroClaim, true)` so the contract can move its NFTs.
4. Owner calls `addTokenIds([...])` with the 1,500 tokenIds to hand out (batch if large).
5. We export + build the allowlist from final wallets:
   ```
   node --env-file=.env.local contracts/tools/wallets.mjs --out contracts/build/
   node contracts/tools/merkle.mjs --gtd contracts/build/gtd.json \
        --fcfs contracts/build/fcfs.json --out contracts/build/
   ```
   → `roots.json` (for the contract) + `gtd-proofs.json` / `fcfs-proofs.json` (for the site).
6. Owner calls `setConfig(gtdRoot, fcfsRoot, fcfsPriceWei, startTime)`.
   - `fcfsPriceWei` = $0.20 worth of BNB, pinned at launch (not a fixed 0.0025 BNB).
7. Owner calls `setCaps(500, 1000)` so the site's live progress bars know the list sizes.
8. The `/claim` page ships the proofs; explorers self-claim. The bars read `progress()`.

## Build / test (Foundry)

```
forge install OpenZeppelin/openzeppelin-contracts
forge build
forge test
```

`tools/*.mjs` need `ethers` v6: `npm i -D ethers`.

## Review notes for nyrodev

- Contract never custodies NFTs — revoke the treasury's `setApprovalForAll` to halt all claims instantly.
- `claimed[address]` is shared across both tiers: an address can claim once, GTD **or** FCFS.
- Proof leaf = `keccak256(abi.encodePacked(claimer))`; tree is OZ sorted-pair. `tools/merkle.mjs`
  matches this exactly (verified against OZ `MerkleProof.verify`).
- `nonReentrant` on both claims; `safeTransferFrom` last. `startTime` gate blocks early claims;
  `pause()` is the kill switch; `withdraw()` is owner-only.
- **Fund-handling + 1,500 live claims — please review before it holds approval.**
