import { cookies } from "next/headers";
import { cookieBase, sign, unsign } from "./auth";
import type { Entry } from "../entry";
import { site } from "../site";

// Storage:
//   Upstash Redis   when UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN are set.
//                   Needed for the CSV export and one-wallet-per-account checks.
//   Browser cookie  otherwise: each visitor's progress is kept in a signed cookie

interface Store {
  get(handle: string): Promise<Entry | null>;
  // Any account's entry, for the admin panel (get() only sees the visitor's own in cookie mode)
  peek(handle: string): Promise<Entry | null>;
  // Save someone else's entry (admin). Never writes the current visitor's cookie.
  save(entry: Entry): Promise<void>;
  put(entry: Entry): Promise<void>;
  all(): Promise<Entry[]>;
  // Which handle already uses this wallet, if any
  walletOwner(wallet: string): Promise<string | null>;
  claimWallet(wallet: string, handle: string, previous?: string): Promise<void>;
  // Fixed-window rate limit. Returns true when the call is allowed.
  limit(key: string, max: number, windowSec: number): Promise<boolean>;
  // Give this handle the next numbered spot, or its existing one. null once
  // every spot is taken. Atomic: two people finishing together never share a
  // number and the count never passes the cap.
  claimSpot(handle: string, list?: List): Promise<number | null>;
  spotsTaken(list?: List): Promise<number>;
  // Referrals: +1 for the inviter, their count, and everyone's counts (admin)
  addReferral(inviter: string): Promise<number>;
  referrals(handle: string): Promise<number>;
  allReferrals(): Promise<Map<string, number>>;
  // Most invites first (lowercase handles)
  topReferrers(n: number): Promise<{ handle: string; count: number }[]>;
  // The latest lock-ins, newest first, for the live ticker
  recordLock(lock: Lock): Promise<void>;
  recentLocks(n: number): Promise<Lock[]>;
  // Everything the live widgets show (spots, ticker, top inviters), in one read
  pulse(recent: number, top: number): Promise<PulseData>;
}

export type PulseData = { taken: number; waitTaken: number; recent: Lock[]; leaders: { handle: string; count: number }[] };

// "list": the numbered Explorer List. "wait": the waitlist after it fills.
export type List = "list" | "wait";
export type Lock = { handle: string; spot: number; at: number; wait?: true };
const RECENT_MAX = 20;

const CAP = site.listCap;
const WCAP = site.waitlistCap;
// Redis counter, per-person key prefix and size of each list
const LISTS = { list: { counter: "spots", mine: "spot:", cap: CAP }, wait: { counter: "wait", mine: "wait:", cap: WCAP } } as const;

const key = (h: string) => h.toLowerCase();

// ---------- Upstash ----------
const URL_ = process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;

export async function redis<T = unknown>(...cmd: (string | number)[]): Promise<T> {
  const res = await fetch(URL_!, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}` },
    body: JSON.stringify(cmd),
    cache: "no-store",
  });
  const json = await res.json();
  if (json.error) throw new Error(json.error);
  return json.result as T;
}

const upstash: Store = {
  async get(handle) {
    const v = await redis<string | null>("GET", `e:${key(handle)}`);
    return v ? (JSON.parse(v) as Entry) : null;
  },
  peek(handle) {
    return upstash.get(handle);
  },
  save(entry) {
    return upstash.put(entry);
  },
  async put(entry) {
    await redis("SET", `e:${key(entry.handle)}`, JSON.stringify(entry));
    await redis("SADD", "entries", key(entry.handle));
  },
  async all() {
    const handles = await redis<string[]>("SMEMBERS", "entries");
    if (!handles.length) return [];
    const vals = await redis<(string | null)[]>("MGET", ...handles.map((h) => `e:${h}`));
    return vals.filter(Boolean).map((v) => JSON.parse(v!) as Entry);
  },
  walletOwner: (wallet) => redis<string | null>("GET", `w:${wallet.toLowerCase()}`),
  async claimWallet(wallet, handle, previous) {
    if (previous) await redis("DEL", `w:${previous.toLowerCase()}`);
    await redis("SET", `w:${wallet.toLowerCase()}`, key(handle));
  },
  async limit(k, max, windowSec) {
    const n = await redis<number>("INCR", `rl:${k}`);
    if (n === 1) await redis("EXPIRE", `rl:${k}`, windowSec);
    return n <= max;
  },
  async claimSpot(handle, list = "list") {
    const l = LISTS[list];
    const n = await redis<number>("EVAL", CLAIM_SPOT, 2, l.counter, `${l.mine}${key(handle)}`, l.cap);
    return n > 0 ? n : null;
  },
  async spotsTaken(list = "list") {
    const l = LISTS[list];
    return Math.min(l.cap, Number((await redis<string | null>("GET", l.counter)) ?? 0));
  },
  async addReferral(inviter) {
    return Number(await redis("ZINCRBY", "refs", 1, key(inviter)));
  },
  async referrals(handle) {
    return Number((await redis<string | null>("ZSCORE", "refs", key(handle))) ?? 0);
  },
  async allReferrals() {
    const flat = await redis<string[]>("ZRANGE", "refs", 0, -1, "WITHSCORES");
    const m = new Map<string, number>();
    for (let i = 0; i < flat.length; i += 2) m.set(flat[i], Number(flat[i + 1]));
    return m;
  },
  async topReferrers(n) {
    const flat = await redis<string[]>("ZREVRANGE", "refs", 0, n - 1, "WITHSCORES");
    const out: { handle: string; count: number }[] = [];
    for (let i = 0; i < flat.length; i += 2) out.push({ handle: flat[i], count: Number(flat[i + 1]) });
    return out;
  },
  async recordLock(lock) {
    await redis("LPUSH", "recent", JSON.stringify(lock));
    await redis("LTRIM", "recent", 0, RECENT_MAX - 1);
  },
  async recentLocks(n) {
    return (await redis<string[]>("LRANGE", "recent", 0, n - 1)).map((v) => JSON.parse(v) as Lock);
  },
  // One EVAL instead of 3 + one GET per leader: Upstash bills a script as a single command
  async pulse(nRecent, nTop) {
    const [taken, recent, top, entries, waitTaken] = await redis<[string | null, string[], string[], (string | null)[], string | null]>("EVAL", PULSE, 0, nRecent, nTop);
    const leaders: PulseData["leaders"] = [];
    for (let i = 0; i < top.length; i += 2) {
      let handle = top[i];
      try {
        const e = entries[i / 2];
        if (e) handle = (JSON.parse(e) as Entry).handle;
      } catch {}
      leaders.push({ handle, count: Number(top[i + 1]) });
    }
    return { taken: Math.min(CAP, Number(taken ?? 0)), waitTaken: Math.min(WCAP, Number(waitTaken ?? 0)), recent: recent.map((v) => JSON.parse(v) as Lock), leaders };
  },
};

const PULSE = `
local top = redis.call('ZREVRANGE', 'refs', 0, tonumber(ARGV[2]) - 1, 'WITHSCORES')
local entries = {}
for i = 1, #top, 2 do entries[#entries + 1] = redis.call('GET', 'e:' .. top[i]) or false end
return { redis.call('GET', 'spots') or false, redis.call('LRANGE', 'recent', 0, tonumber(ARGV[1]) - 1), top, entries, redis.call('GET', 'wait') or false }`;

// Runs inside Redis, so it can't interleave with another claim.
const CLAIM_SPOT = `
local mine = redis.call('GET', KEYS[2])
if mine then return tonumber(mine) end
local n = redis.call('INCR', KEYS[1])
if n > tonumber(ARGV[1]) then
  redis.call('DECR', KEYS[1])
  return -1
end
redis.call('SET', KEYS[2], n)
return n`;

// ---------- Browser cookie ----------
// No database: each visitor's entry lives in a signed cookie in their own
// browser. Signing means it can't be edited to fake tasks. There is no shared
// list, so the export is empty and wallets can't be checked across accounts.
const ENTRY_COOKIE = "nomi_entry";
const windows = new Map<string, { n: number; reset: number }>();
// Without a database there is no shared count: this one lives in a single
// server process, which is only good for trying it out locally.
const localSpots = new Map<string, number>();
const localWait = new Map<string, number>();
// Local development only: every entry also goes in memory, so the admin panel
// has a list to show and its decisions reach the visitor. Never in production.
const DEV = process.env.NODE_ENV !== "production";
const devEntries = new Map<string, Entry>();
const localRefs = new Map<string, number>();
const localLocks: Lock[] = [];

const cookie: Store = {
  async get(handle) {
    if (DEV && devEntries.has(key(handle))) return structuredClone(devEntries.get(key(handle))!);
    const e = unsign<Entry>((await cookies()).get(ENTRY_COOKIE)?.value);
    return e && key(e.handle) === key(handle) ? e : null;
  },
  async peek(handle) {
    return DEV ? structuredClone(devEntries.get(key(handle)) ?? null) : null;
  },
  async put(entry) {
    if (DEV) devEntries.set(key(entry.handle), structuredClone(entry));
    (await cookies()).set({ name: ENTRY_COOKIE, value: sign(entry), ...cookieBase, maxAge: 180 * 86400 });
  },
  async save(entry) {
    if (DEV) devEntries.set(key(entry.handle), structuredClone(entry));
  },
  async all() {
    return DEV ? [...devEntries.values()].map((e) => structuredClone(e)) : [];
  },
  async walletOwner() {
    return null;
  },
  async claimWallet() {},
  // Per server instance only, which is the best a cookie setup can do
  async limit(k, max, windowSec) {
    const now = Date.now();
    const w = windows.get(k);
    if (!w || w.reset < now) {
      windows.set(k, { n: 1, reset: now + windowSec * 1000 });
      return true;
    }
    return ++w.n <= max;
  },
  async claimSpot(handle, list = "list") {
    const [m, cap] = list === "wait" ? [localWait, WCAP] : [localSpots, CAP];
    const mine = m.get(key(handle));
    if (mine) return mine;
    if (m.size >= cap) return null;
    const n = m.size + 1;
    m.set(key(handle), n);
    return n;
  },
  async spotsTaken(list = "list") {
    return (list === "wait" ? localWait : localSpots).size;
  },
  async addReferral(inviter) {
    const n = (localRefs.get(key(inviter)) ?? 0) + 1;
    localRefs.set(key(inviter), n);
    return n;
  },
  async referrals(handle) {
    return localRefs.get(key(handle)) ?? 0;
  },
  async allReferrals() {
    return new Map(localRefs);
  },
  async topReferrers(n) {
    return [...localRefs].sort((a, b) => b[1] - a[1]).slice(0, n).map(([handle, count]) => ({ handle, count }));
  },
  async pulse(nRecent, nTop) {
    return { taken: localSpots.size, waitTaken: localWait.size, recent: localLocks.slice(0, nRecent), leaders: await this.topReferrers(nTop) };
  },
  async recordLock(lock) {
    localLocks.unshift(lock);
    localLocks.length = Math.min(localLocks.length, RECENT_MAX);
  },
  async recentLocks(n) {
    return localLocks.slice(0, n);
  },
};

export const hasDatabase = !!(URL_ && TOKEN);
const base = hasDatabase ? upstash : cookie;

// Someone who started while progress lived in their browser keeps it: the first
// time they come back, their signed cookie moves into the database.
async function importCookieEntry(handle: string) {
  const old = await cookie.get(handle);
  if (!old) return null;
  if (old.wallet) {
    const owner = await upstash.walletOwner(old.wallet);
    if (owner && owner !== key(old.handle)) {
      // Another account claimed this wallet first
      delete old.wallet;
      delete old.done.wallet;
    } else await upstash.claimWallet(old.wallet, old.handle);
  }
  await upstash.put(old);
  return old;
}

export const store: Store = {
  ...base,
  async get(handle) {
    const entry = await base.get(handle);
    return entry ?? (hasDatabase ? importCookieEntry(handle) : null);
  },
};
