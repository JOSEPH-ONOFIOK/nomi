import { authed, bad } from "@/lib/server/api";
import { ipHash } from "@/lib/server/auth";
import { TASK_ORDER, WALLET, toPublic, type TaskId } from "@/lib/entry";
import { PINNED_ID } from "@/lib/site";
import { store } from "@/lib/server/store";
import { verifyTagReply } from "@/lib/server/xpost";

// Optional close time for the list: set NEXT_PUBLIC_LIST_END to an ISO time
const END = Date.parse(process.env.NEXT_PUBLIC_LIST_END ?? "");

// POST { task, ... } completes one task for the signed-in account.
//   follow                           clicked the follow button
//   engage  { action: like|repost }  clicked like or repost; done when both are
//   tag     { link }                 reply under the pinned post tagging a friend (verified)
//   wallet  { wallet }               EVM address, one per account
export async function POST(req: Request) {
  try {
    return await complete(req);
  } catch (e) {
    console.error("task failed", e);
    return bad("Something went wrong. Please try again.", 500);
  }
}

async function complete(req: Request) {
  if (Number.isFinite(END) && Date.now() > END) return bad("The list is closed.", 403);
  const a = await authed(req);
  if ("error" in a) return a.error;
  const { entry, body } = a;
  const task = body.task as TaskId;
  if (!TASK_ORDER.includes(task)) return bad("Unknown task.");
  const now = Date.now();

  switch (task) {
    case "follow":
      entry.done.follow ??= now;
      break;

    case "engage": {
      if (body.action === "like") entry.liked = true;
      else if (body.action === "repost") entry.reposted = true;
      else return bad("Unknown action.");
      if (entry.liked && entry.reposted) entry.done.engage ??= now;
      break;
    }

    case "tag": {
      const r = await verifyTagReply(String(body.link ?? ""), entry.handle, PINNED_ID);
      if (!r.ok) return bad(r.error);
      entry.tagLink = r.link;
      entry.done.tag ??= now;
      break;
    }

    case "wallet": {
      const wallet = String(body.wallet ?? "").trim();
      if (!WALLET.test(wallet)) return bad("That isn't a valid EVM address. It starts with 0x followed by 40 characters.");
      const owner = await store.walletOwner(wallet);
      if (owner && owner !== entry.handle.toLowerCase()) return bad("That wallet is already used by another account.");
      await store.claimWallet(wallet, entry.handle, entry.wallet);
      entry.wallet = wallet;
      if (!entry.done.wallet) {
        entry.done.wallet = now;
        entry.ip = ipHash(req);
      }
      break;
    }
  }

  entry.updatedAt = now;
  await store.put(entry);
  return Response.json({ entry: toPublic(entry) });
}
