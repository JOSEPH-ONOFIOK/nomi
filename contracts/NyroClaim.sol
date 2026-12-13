// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC721} from "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import {MerkleProof} from "@openzeppelin/contracts/utils/cryptography/MerkleProof.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";

/**
 * @title NyroClaim
 * @notice Distributes already-minted Nyro NFTs held in a treasury wallet.
 *         - GTD list (Merkle root): claim is FREE (claimer pays only gas).
 *         - FCFS list (Merkle root): claim costs `fcfsPrice` (e.g. 0.0025 BNB).
 *
 *  Flow:
 *   1. Treasury mints the 1,500 NFTs to `treasury`.
 *   2. Treasury calls nft.setApprovalForAll(address(this), true).
 *   3. Owner calls setConfig(gtdRoot, fcfsRoot, fcfsPrice, startTime).
 *   4. Explorers call claimGtd(proof) or claimFcfs(proof){value: fcfsPrice}.
 *      The contract pulls the next tokenId from `tokenIds` out of treasury
 *      into the claimer. One claim per address, enforced across both tiers.
 *
 *  SECURITY NOTES FOR REVIEW (nyrodev):
 *   - The contract never holds NFTs; it moves them from `treasury` on demand
 *     via the ERC-721 operator approval. Revoke approval to stop all claims.
 *   - `tokenIds` is the ordered pool the contract hands out. Load it with the
 *     exact 1,500 ids the treasury owns and approved. Each claim pops the next.
 *   - Reentrancy-guarded; funds withdrawable only by owner.
 *   - Proofs are keccak256(abi.encodePacked(claimer)). Leaves must match the
 *     generator (see tools/merkle.mjs) EXACTLY, including address checksum/case.
 */
contract NyroClaim is Ownable, Pausable, ReentrancyGuard {
    IERC721 public immutable nft;
    address public treasury;

    bytes32 public gtdRoot;
    bytes32 public fcfsRoot;
    uint256 public fcfsPrice;
    uint64 public startTime;

    // The ordered pool of tokenIds this contract hands out, newest-popped from the end.
    uint256[] public tokenIds;
    uint256 public nextIndex;

    // Per-tier claim counts + caps, for the live progress bars.
    uint256 public gtdClaimed;
    uint256 public fcfsClaimed;
    uint256 public gtdCap;
    uint256 public fcfsCap;

    mapping(address => bool) public claimed;

    event Claimed(address indexed who, uint256 indexed tokenId, bool gtd, uint256 paid);
    event Config(bytes32 gtdRoot, bytes32 fcfsRoot, uint256 fcfsPrice, uint64 startTime);
    event TreasurySet(address treasury);
    event Withdraw(address to, uint256 amount);

    error NotStarted();
    error AlreadyClaimed();
    error BadProof();
    error WrongPayment();
    error SoldOut();
    error ZeroAddress();

    constructor(address nft_, address treasury_, address owner_) Ownable(owner_) {
        if (nft_ == address(0) || treasury_ == address(0) || owner_ == address(0)) revert ZeroAddress();
        nft = IERC721(nft_);
        treasury = treasury_;
    }

    // ---- admin ----

    function setConfig(bytes32 gtdRoot_, bytes32 fcfsRoot_, uint256 fcfsPrice_, uint64 startTime_) external onlyOwner {
        gtdRoot = gtdRoot_;
        fcfsRoot = fcfsRoot_;
        fcfsPrice = fcfsPrice_;
        startTime = startTime_;
        emit Config(gtdRoot_, fcfsRoot_, fcfsPrice_, startTime_);
    }

    /// @notice The list sizes, so the site can show live claim progress (e.g. 500 / 1000).
    function setCaps(uint256 gtdCap_, uint256 fcfsCap_) external onlyOwner {
        gtdCap = gtdCap_;
        fcfsCap = fcfsCap_;
    }

    /// @notice One read for the UI: [gtdClaimed, gtdCap, fcfsClaimed, fcfsCap].
    function progress() external view returns (uint256, uint256, uint256, uint256) {
        return (gtdClaimed, gtdCap, fcfsClaimed, fcfsCap);
    }

    function setTreasury(address treasury_) external onlyOwner {
        if (treasury_ == address(0)) revert ZeroAddress();
        treasury = treasury_;
        emit TreasurySet(treasury_);
    }

    /// @notice Load the ordered pool of tokenIds to distribute. Call in batches if needed.
    function addTokenIds(uint256[] calldata ids) external onlyOwner {
        for (uint256 i; i < ids.length; ++i) tokenIds.push(ids[i]);
    }

    function pause() external onlyOwner { _pause(); }
    function unpause() external onlyOwner { _unpause(); }

    function withdraw(address payable to) external onlyOwner {
        uint256 bal = address(this).balance;
        (bool ok, ) = to.call{value: bal}("");
        require(ok, "withdraw failed");
        emit Withdraw(to, bal);
    }

    // ---- views ----

    function remaining() external view returns (uint256) {
        return tokenIds.length - nextIndex;
    }

    function isGtd(address who, bytes32[] calldata proof) public view returns (bool) {
        return MerkleProof.verify(proof, gtdRoot, _leaf(who));
    }

    function isFcfs(address who, bytes32[] calldata proof) public view returns (bool) {
        return MerkleProof.verify(proof, fcfsRoot, _leaf(who));
    }

    // ---- claims ----

    function claimGtd(bytes32[] calldata proof) external nonReentrant whenNotPaused {
        _gate();
        if (claimed[msg.sender]) revert AlreadyClaimed();
        if (!MerkleProof.verify(proof, gtdRoot, _leaf(msg.sender))) revert BadProof();
        claimed[msg.sender] = true;
        unchecked { ++gtdClaimed; }
        uint256 tokenId = _nextToken();
        emit Claimed(msg.sender, tokenId, true, 0);
        nft.safeTransferFrom(treasury, msg.sender, tokenId);
    }

    function claimFcfs(bytes32[] calldata proof) external payable nonReentrant whenNotPaused {
        _gate();
        if (claimed[msg.sender]) revert AlreadyClaimed();
        if (msg.value != fcfsPrice) revert WrongPayment();
        if (!MerkleProof.verify(proof, fcfsRoot, _leaf(msg.sender))) revert BadProof();
        claimed[msg.sender] = true;
        unchecked { ++fcfsClaimed; }
        uint256 tokenId = _nextToken();
        emit Claimed(msg.sender, tokenId, false, msg.value);
        nft.safeTransferFrom(treasury, msg.sender, tokenId);
    }

    // ---- internals ----

    function _gate() internal view {
        if (startTime != 0 && block.timestamp < startTime) revert NotStarted();
    }

    function _nextToken() internal returns (uint256) {
        if (nextIndex >= tokenIds.length) revert SoldOut();
        return tokenIds[nextIndex++];
    }

    function _leaf(address who) internal pure returns (bytes32) {
        return keccak256(abi.encodePacked(who));
    }
}
