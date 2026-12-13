import { connection } from "next/server";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { store } from "@/lib/server/store";
import { spotLabel, waitLabel } from "@/lib/site";

// GET /api/claim-proof?wallet=0x...
//   → { tier, proof?, spot? }
//     tier:  "gtd" | "fcfs" | "none" | "not_live"
//     spot:  the explorer's spot label from the site DB ("#0042" / "W#0042"),
//            looked up by wallet, so it shows even before the mint is live.
//
// The proof comes from contracts/tools/merkle.mjs. Until those files exist
// (post-mint) the tier is "not_live", but the spot still resolves from the DB.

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

// Wallet → the explorer's spot label from the DB, if any.
async function spotFor(wallet: string): Promise<string | undefined> {
  try {
    const handle = await store.walletOwner(wallet);
    if (!handle) return undefined;
    const e = await store.peek(handle);
    if (!e) return undefined;
    if (e.spot) return spotLabel(e.spot);
    if (e.wait) return waitLabel(e.wait);
  } catch {
    /* DB not configured (local cookie mode): no spot to show */
  }
  return undefined;
}

export async function GET(req: Request) {
  await connection();
  const wallet = (new URL(req.url).searchParams.get("wallet") ?? "").toLowerCase();
  if (!/^0x[0-9a-f]{40}$/.test(wallet)) return Response.json({ tier: "none" });

  const [{ gtd, fcfs }, spot] = await Promise.all([loadProofs(), spotFor(wallet)]);
  const haveLists = Object.keys(gtd).length > 0 || Object.keys(fcfs).length > 0;

  if (!haveLists) return Response.json({ tier: "not_live", spot });
  if (gtd[wallet]) return Response.json({ tier: "gtd", proof: gtd[wallet], spot });
  if (fcfs[wallet]) return Response.json({ tier: "fcfs", proof: fcfs[wallet], spot });
  return Response.json({ tier: "none", spot });
}
