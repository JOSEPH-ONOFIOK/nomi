import { connection } from "next/server";
import { adminEnabled, endAdminSession, isAdmin, keyMatches, startAdminSession } from "@/lib/server/admin";
import { clientIp } from "@/lib/server/auth";
import { store } from "@/lib/server/store";

// GET → am I signed in?   POST { key } → sign in   DELETE → sign out
export async function GET() {
  await connection();
  return Response.json({ admin: await isAdmin(), enabled: adminEnabled });
}

export async function POST(req: Request) {
  if (!adminEnabled) return Response.json({ error: "The admin panel is off. Set ADMIN_KEY to turn it on." }, { status: 404 });
  // 10 tries per 15 minutes per network
  if (!(await store.limit(`admin:${clientIp(req)}`, 10, 900))) return Response.json({ error: "Too many tries. Wait 15 minutes." }, { status: 429 });
  const body = (await req.json().catch(() => ({}))) as { key?: unknown };
  if (!keyMatches(body.key)) return Response.json({ error: "Wrong key." }, { status: 401 });
  await startAdminSession();
  return Response.json({ admin: true });
}

export async function DELETE() {
  await endAdminSession();
  return Response.json({ admin: false });
}
