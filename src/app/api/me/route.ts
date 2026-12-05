import { connection } from "next/server";
import { authMode, getSession } from "@/lib/server/auth";
import { settleSpot, spots } from "@/lib/server/api";
import { toPublic } from "@/lib/entry";
import { store } from "@/lib/server/store";

export async function GET() {
  // Answer at request time: sign-in mode and storage come from runtime settings
  await connection();
  const s = await getSession();
  let entry = s ? await store.get(s.h).catch(() => null) : null;
  // Someone who finished before numbering existed (or lost a race) gets a spot now if any are left
  if (entry) entry = await settleSpot(entry).catch(() => entry);
  const referrals = entry ? await store.referrals(entry.handle).catch(() => 0) : 0;
  return Response.json({ entry: entry ? toPublic(entry) : null, auth: authMode, spots: await spots().catch(() => null), referrals });
}
