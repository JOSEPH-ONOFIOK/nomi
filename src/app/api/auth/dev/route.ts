import { cookies } from "next/headers";
import { authMode, sessionCookie } from "@/lib/server/auth";
import { bad, enroll } from "@/lib/server/api";
import { HANDLE, toPublic } from "@/lib/entry";

// Local testing only: sign in by typing a handle. Off whenever X keys are set,
// and never available in production.
export async function POST(req: Request) {
  if (authMode !== "dev") return bad("Not available.", 404);
  const body = await req.json().catch(() => ({}));
  const handle = String(body.handle ?? "").trim().replace(/^@/, "");
  if (!HANDLE.test(handle)) return bad("That isn't a valid X handle.");
  const entry = await enroll(handle).catch((e: Error) => e);
  if (entry instanceof Error) return bad(entry.message === "list_full" ? "The list and the waitlist are full." : "Couldn't sign in.", 403);
  (await cookies()).set(sessionCookie(entry.handle));
  return Response.json({ entry: toPublic(entry) });
}
