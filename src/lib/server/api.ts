import { getSession } from "./auth";
import { isComplete, type Entry, type Spots } from "../entry";
import { site } from "../site";
import { hasDatabase, store } from "./store";

export const bad = (error: string, status = 400) => Response.json({ error }, { status });

// Numbered spots need one shared counter, so they're off on the live site
// until the database is connected (locally an in-memory count stands in).
// Without them the list works as before: no cap, no numbers.
export const numbering = hasDatabase || process.env.NODE_ENV !== "production";

export async function spots(): Promise<Spots | null> {
  return numbering ? { taken: await store.spotsTaken(), cap: site.listCap } : null;
}

export const listFull = async () => numbering && (await store.spotsTaken()) >= site.listCap;

// Once every task is done, hand out the next numbered spot (if any are left).
// Saves the entry when it gets one. Safe to call repeatedly.
export async function settleSpot(entry: Entry) {
  if (!numbering || entry.spot || !isComplete(entry)) return entry;
  const n = await store.claimSpot(entry.handle);
  if (n) {
    entry.spot = n;
    entry.spotAt = Date.now();
    await store.put(entry);
    await store.recordLock({ handle: entry.handle, spot: n, at: entry.spotAt }).catch(() => {});
  }
  return entry;
}

// Referrals, as on Mochi: a friend counts for whoever invited them once they
// add their wallet for the first time. No self-invites, the inviter must have
// added a wallet themselves, and a friend on the inviter's own network is
// recorded but not counted. A failure here must never stop the wallet saving.
export async function creditReferral(friend: Entry, ref: unknown) {
  const code = typeof ref === "string" ? ref.trim().toLowerCase() : "";
  if (!/^\w{1,15}$/.test(code) || code === friend.handle.toLowerCase()) return;
  try {
    const inviter = await store.peek(code);
    if (!inviter?.done.wallet) return;
    friend.referredBy = inviter.handle;
    if (inviter.ip && inviter.ip === friend.ip) return;
    await store.addReferral(inviter.handle);
  } catch (e) {
    console.error("referral failed", code, e);
  }
}

// Creates the entry on first sign in, or returns the existing one. Once the
// list is full, people who never signed up can't start; those who did keep
// their entry (and see PENDING if they didn't get a spot).
export async function enroll(handle: string, xid?: string) {
  const existing = await store.get(handle);
  if (existing) {
    if (xid && existing.xid && existing.xid !== xid) throw new Error("handle_taken");
    if (xid && !existing.xid) {
      existing.xid = xid;
      await store.put(existing);
    }
    return existing;
  }
  if (await listFull()) throw new Error("list_full");
  const now = Date.now();
  const entry: Entry = { handle, xid, createdAt: now, updatedAt: now, done: {} };
  await store.put(entry);
  return entry;
}

// Reads the session and JSON body, and applies a per-account rate limit
export async function authed(req: Request) {
  const s = await getSession();
  if (!s) return { error: bad("Connect your X first.", 401) };
  const entry = await store.get(s.h);
  if (!entry) return { error: bad("Account not found. Connect your X again.", 401) };
  if (!(await store.limit(`act:${s.h.toLowerCase()}`, 30, 60))) return { error: bad("Slow down a little. Try again in a minute.", 429) };
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  return { entry, body };
}
