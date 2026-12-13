// Export the GTD + FCFS wallet lists from the live DB, for the Merkle generator.
//
//   GTD  = approved Explorer List spot-holders with a wallet (the 500 we verified)
//   FCFS = waitlisters with a wallet
//
// Usage (reads UPSTASH_* from .env.local):
//   node --env-file=.env.local contracts/tools/wallets.mjs --out build/
//
// Writes build/gtd.json and build/fcfs.json (arrays of wallet addresses).
// READ-ONLY: only SCAN + MGET, never writes.

import { writeFileSync, mkdirSync } from "node:fs";

const U = process.env.UPSTASH_REDIS_REST_URL;
const T = process.env.UPSTASH_REDIS_REST_TOKEN;
if (!U || !T) { console.error("Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN (use --env-file=.env.local)"); process.exit(1); }

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : d; };
const outDir = arg("out", "build");

const r = async (...cmd) => {
  const res = await fetch(U, { method: "POST", headers: { Authorization: "Bearer " + T, "Content-Type": "application/json" }, body: JSON.stringify(cmd) });
  const j = await res.json();
  if (j.error) throw new Error(j.error);
  return j.result;
};

const TASKS = ["follow", "engage", "tag", "wallet", "post"];
const WALLET = /^0x[0-9a-fA-F]{40}$/;

(async () => {
  let cur = "0", keys = [];
  do { const [n, batch] = await r("SCAN", cur, "MATCH", "e:*", "COUNT", 1000); cur = n; keys.push(...batch); } while (cur !== "0");
  const vals = keys.length ? await r("MGET", ...keys) : [];

  const gtd = [], fcfs = [];
  let gtdNoWallet = 0, fcfsNoWallet = 0;
  for (const v of vals) {
    if (!v) continue;
    let e; try { e = JSON.parse(v); } catch { continue; }
    const w = (e.wallet || "").trim();
    const ok = WALLET.test(w);
    if (e.review === "approved" && e.spot) {          // GTD = verified spot-holders
      if (ok) gtd.push(w); else gtdNoWallet++;
    } else if (e.wait) {                               // FCFS = waitlisters
      if (ok) fcfs.push(w); else fcfsNoWallet++;
    }
  }

  mkdirSync(outDir, { recursive: true });
  writeFileSync(`${outDir}/gtd.json`, JSON.stringify(gtd, null, 2));
  writeFileSync(`${outDir}/fcfs.json`, JSON.stringify(fcfs, null, 2));
  console.log(`GTD  wallets: ${gtd.length}  (approved spot-holders;  ${gtdNoWallet} had no valid wallet)`);
  console.log(`FCFS wallets: ${fcfs.length}  (waitlisters;            ${fcfsNoWallet} had no valid wallet)`);
  console.log(`wrote ${outDir}/gtd.json and ${outDir}/fcfs.json`);
})().catch((e) => { console.error("ERR", e.message); process.exit(1); });
