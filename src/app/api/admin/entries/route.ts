import { connection } from "next/server";
import { denied, isAdmin } from "@/lib/server/admin";
import { spots } from "@/lib/server/api";
import { hasDatabase, store } from "@/lib/server/store";
import type { Entry } from "@/lib/entry";

export type AdminEntry = Omit<Entry, "xid" | "ip"> & {
  // Other accounts that added their wallet from the same network
  sameNetwork: string[];
  // Friends they invited who counted
  referrals: number;
};

// GET → every registration, plus the spot count
export async function GET() {
  await connection();
  if (!(await isAdmin())) return denied();
  const [all, refs] = await Promise.all([store.all(), store.allReferrals()]);

  const byNetwork = new Map<string, string[]>();
  for (const e of all) if (e.ip) byNetwork.set(e.ip, [...(byNetwork.get(e.ip) ?? []), e.handle]);

  const entries: AdminEntry[] = all.map((full) => {
    const { ip, ...e } = full;
    delete e.xid;
    return { ...e, sameNetwork: ip ? (byNetwork.get(ip) ?? []).filter((h) => h !== e.handle) : [], referrals: refs.get(e.handle.toLowerCase()) ?? 0 };
  });
  entries.sort((a, b) => (a.spot ?? Infinity) - (b.spot ?? Infinity) || (a.wait ?? Infinity) - (b.wait ?? Infinity) || b.createdAt - a.createdAt);

  return Response.json({
    entries,
    spots: await spots(),
    // Without the database only local testing has a list to show
    database: hasDatabase,
    production: process.env.NODE_ENV === "production",
  });
}
