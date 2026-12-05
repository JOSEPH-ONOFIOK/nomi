import { connection } from "next/server";
import { numbering } from "@/lib/server/api";
import { store } from "@/lib/server/store";
import { site } from "@/lib/site";

// GET → the public, live side of the list: spots claimed, the latest lock-ins
// for the ticker and the top inviters. Polled by the /signal page.
//
// Every open tab polls this, so it must not cost a database read per visitor:
// the result is shared for FRESH_MS inside this server, and the CDN may also
// serve it for that long. One Redis command per window, however many watch.
const FRESH_MS = 15_000;
const EMPTY = { spots: null, recent: [], leaders: [] };
let cached: { at: number; body: unknown } | null = null;
let inflight: Promise<unknown> | null = null;

async function read() {
  const p = await store.pulse(8, 25);
  return { spots: { taken: p.taken, cap: site.listCap, waitTaken: p.waitTaken, waitCap: site.waitlistCap }, recent: p.recent, leaders: p.leaders };
}

export async function GET() {
  await connection();
  if (!numbering) return Response.json(EMPTY);
  try {
    if (!cached || Date.now() - cached.at > FRESH_MS) {
      // Requests that arrive together share one read
      inflight ??= read().finally(() => (inflight = null));
      cached = { at: Date.now(), body: await inflight };
    }
    return Response.json(cached.body, {
      headers: { "Cache-Control": `public, s-maxage=${FRESH_MS / 1000}, stale-while-revalidate=30` },
    });
  } catch (e) {
    console.error("pulse failed", e);
    return Response.json(EMPTY);
  }
}
