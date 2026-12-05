import { authed, bad, closed, creditReferral, settleSpot, spots } from "@/lib/server/api";
import { ipHash } from "@/lib/server/auth";
import { TASK_ORDER, WALLET, toPublic, type Entry, type TaskId } from "@/lib/entry";
import { PINNED_ID, site } from "@/lib/site";
import { store } from "@/lib/server/store";
import { verifyTagReply } from "@/lib/server/xpost";

// Optional close time for the list: set NEXT_PUBLIC_LIST_END to an ISO time
const END = Date.parse(process.env.NEXT_PUBLIC_LIST_END ?? "");
const listCapText = site.listCap.toLocaleString("en-US");

// POST { task, ... } completes one task for the signed-in account.
//   follow                           clicked the follow button
//   engage  { action: like|repost }  clicked like or repost; done when both are
//   tag     { link }                 reply under the pinned post tagging a friend (verified)
//   wallet  { wallet, ref? }         EVM address, one per account. ref = who invited them
//   post    { confirm: true }        final step: they posted their Explorer card tagging us (not verified; reviewed by the team)
// Remember which links skipped the X check, for the admin panel
function markChecked(entry: Entry, task: "tag", unchecked: boolean) {
  const rest = (entry.unchecked ?? []).filter((t) => t !== task);
  entry.unchecked = unchecked ? [...rest, task] : rest;
  if (!entry.unchecked.length) delete entry.unchecked;
}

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
  // Once the list and the waitlist are both full, anyone without a number
  // can't progress. Explorers who have one can still update their wallet.
  if (!entry.spot && !entry.wait && (await closed())) return bad(`All ${listCapText} spots and the waitlist are full. You're registered as pending.`, 403);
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
      markChecked(entry, "tag", !!r.unchecked);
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
        await creditReferral(entry, body.ref);
      }
      break;
    }

    // Step 5 locks them in: they confirm they posted their card tagging us.
    // No link: the team checks the posts. Only once steps 1-4 are done.
    case "post": {
      if (TASK_ORDER.some((t) => t !== "post" && !entry.done[t])) return bad("Finish steps 1 to 4 first.");
      if (body.confirm !== true) return bad("Tick the box to confirm you posted your card.");
      entry.done.post ??= now;
      break;
    }
  }

  entry.updatedAt = now;
  await store.put(entry);
  await settleSpot(entry);
  return Response.json({ entry: toPublic(entry), spots: await spots(), referrals: await store.referrals(entry.handle).catch(() => 0) });
}
