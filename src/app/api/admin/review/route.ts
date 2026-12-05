import { denied, isAdmin } from "@/lib/server/admin";
import { bad } from "@/lib/server/api";
import { store } from "@/lib/server/store";

// POST { handles: string[], review: "approved" | "rejected" | "clear" }
export async function POST(req: Request) {
  if (!(await isAdmin())) return denied();
  const body = (await req.json().catch(() => ({}))) as { handles?: unknown; review?: unknown };
  const handles = Array.isArray(body.handles) ? body.handles.filter((h): h is string => typeof h === "string").slice(0, 500) : [];
  const review = body.review;
  if (!handles.length) return bad("Pick at least one registration.");
  if (review !== "approved" && review !== "rejected" && review !== "clear") return bad("Unknown decision.");

  const now = Date.now();
  let updated = 0;
  for (const h of handles) {
    const e = await store.peek(h);
    if (!e) continue;
    if (review === "clear") {
      delete e.review;
      delete e.reviewedAt;
    } else {
      e.review = review;
      e.reviewedAt = now;
    }
    await store.save(e);
    updated++;
  }
  return Response.json({ updated });
}
