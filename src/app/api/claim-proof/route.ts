import { connection } from "next/server";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { store } from "@/lib/server/store";
import { spotLabel, waitLabel } from "@/lib/site";

// GET /api/claim-proof?wallet=0x...
//   → { tier, proof?, spot? }
//     tier:  "gtd" | "fcfs" | "none"  (gtd/fcfs come from the DB even pre-mint)
//     proof: present only once the Merkle files exist; the claim needs it to run.
//     spot:  the explorer's spot label from the site DB ("#0042" / "W#0042").
//
// So a signed-up wallet learns its tier NOW; the on-chain claim unlocks once the
// proofs are generated (post-mint) and the contract address is set.

const BUILD = join(process.cwd(), "contracts", "build");
let cache: { gtd: Record<string, string[]>; fcfs: Record<string, string[]> } | null = null;
let cacheAt = 0;

async function loadProofs() {
  if (cache && Date.now() - cacheAt < 30_000) return cache;
  try {
    const [gtd, fcfs] = await Promise.all([
      readFile(join(BUILD, "gtd-proofs.json"), "utf8").then(JSON.parse).catch(() => ({})),
      readFile(join(BUILD, "fcfs-proofs.json"), "utf8").then(JSON.parse).catch(() => ({})),
    ]);
    cache = { gtd, fcfs };
    cacheAt = Date.now();
    return cache;
  } catch {
    return { gtd: {}, fcfs: {} };
  }
}

// Wallet → the explorer's spot label + tier from the DB, if any.
// A numbered spot (#) = GTD; a waitlist number (W#) = FCFS. This works now,
// before the Merkle proofs exist, so the page can tell people their tier early.
async function dbTierFor(wallet: string): Promise<{ spot?: string; tier?: "gtd" | "fcfs" }> {
  try {
    const handle = await store.walletOwner(wallet);
    if (!handle) return {};
    const e = await store.peek(handle);
    if (!e) return {};
    if (e.spot) return { spot: spotLabel(e.spot), tier: "gtd" };
    if (e.wait) return { spot: waitLabel(e.wait), tier: "fcfs" };
  } catch {
    /* DB not configured (local cookie mode): no spot to show */
  }
  return {};
}

export async function GET(req: Request) {
  await connection();
  const wallet = (new URL(req.url).searchParams.get("wallet") ?? "").toLowerCase();
  if (!/^0x[0-9a-f]{40}$/.test(wallet)) return Response.json({ tier: "none" });

  const [{ gtd, fcfs }, db] = await Promise.all([loadProofs(), dbTierFor(wallet)]);
  const { spot, tier: dbTier } = db;

  // Once the Merkle proofs are generated (post-mint), serve the proof so the
  // claim can actually run on-chain.
  if (gtd[wallet]) return Response.json({ tier: "gtd", proof: gtd[wallet], spot });
  if (fcfs[wallet]) return Response.json({ tier: "fcfs", proof: fcfs[wallet], spot });

  // Before the proofs exist (or for a wallet not in them), fall back to the DB:
  // tell them their tier now, but with no proof the claim stays disabled.
  if (dbTier) return Response.json({ tier: dbTier, spot });
  return Response.json({ tier: "none", spot });
}
