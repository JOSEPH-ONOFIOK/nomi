# Deploy runbook (nyrodev)

Deploys `NyroClaim` and wires it to the minted Nyros. ~10 minutes.

## 0. Prerequisite: the NFTs must be minted first

`NyroClaim`'s constructor needs the **deployed NFT contract address**. On OpenSea the
drop is lazy-deployed, so the contract only exists on-chain once the **1,500 reserved
Nyros are actually minted to the treasury wallet**. Do that first. Confirm it's live:

```bash
cast code <NFT_ADDRESS> --rpc-url https://bsc-dataseed.binance.org   # must NOT be "0x"
```

## 1. One-time setup

```bash
cd contracts
# install Foundry if needed:  curl -L https://foundry.paradigm.xyz | bash && foundryup
forge install foundry-rs/forge-std OpenZeppelin/openzeppelin-contracts
cp .env.example .env            # then fill NFT_ADDRESS, TREASURY, OWNER, PRIVATE_KEY, BSCSCAN_API_KEY
forge build                     # should compile clean
```

## 2. Deploy

```bash
source .env
forge script script/Deploy.s.sol:Deploy --rpc-url bsc --broadcast --verify
# -> prints "NyroClaim deployed at: 0x...."  — save this as CLAIM_ADDRESS
```

(Test first on BSC testnet: `--rpc-url bsc_testnet`, chain 97.)

## 3. Wire it up (treasury + owner wallets)

```bash
CLAIM=0x<deployed NyroClaim>

# a) Treasury approves the claim contract to move its Nyros (from the TREASURY wallet):
cast send <NFT_ADDRESS> "setApprovalForAll(address,bool)" $CLAIM true \
  --rpc-url bsc --private-key $TREASURY_KEY

# b) Load the pool of tokenIds to hand out (from the OWNER wallet). Batch if large:
cast send $CLAIM "addTokenIds(uint256[])" "[1,2,3, ... ,1500]" \
  --rpc-url bsc --private-key $PRIVATE_KEY

# c) Set the list sizes for the live progress bars:
cast send $CLAIM "setCaps(uint256,uint256)" 500 1000 \
  --rpc-url bsc --private-key $PRIVATE_KEY
```

## 4. Allowlist + price + start (do this with the Nyro team)

The site team runs the Merkle build from the final wallet list:

```bash
# from repo root
node --env-file=.env.local contracts/tools/wallets.mjs --out contracts/build/
node contracts/tools/merkle.mjs --gtd contracts/build/gtd.json \
     --fcfs contracts/build/fcfs.json --out contracts/build/
# -> contracts/build/roots.json  (gtdRoot, fcfsRoot)
```

Then set config on-chain. `fcfsPriceWei` = **$0.20 worth of BNB, pinned at launch**
(e.g. `cast --to-wei 0.000137 ether`). `startTime` = unix seconds for 4PM WAT = 15:00 UTC
(= `1797174000` for 2026-12-13T15:00:00Z), or `0` to open immediately.

```bash
cast send $CLAIM "setConfig(bytes32,bytes32,uint256,uint64)" \
  <gtdRoot> <fcfsRoot> <fcfsPriceWei> 1797174000 \
  --rpc-url bsc --private-key $PRIVATE_KEY
```

## 5. Flip the site live

In Vercel, set and redeploy:

```
NEXT_PUBLIC_CLAIM_ADDRESS = 0x<deployed NyroClaim>
NEXT_PUBLIC_FCFS_PRICE_BNB = 0.000137        # same BNB value used in setConfig
```

The claim button activates automatically. Kill switch: from the treasury,
`setApprovalForAll(claim, false)` halts all claims instantly; or `pause()` from owner.
