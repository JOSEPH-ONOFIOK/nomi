// Reads a public X post through X's public embed data (the source X's own embeds use).
// No API key needed, but it only sees public posts.

import { X_HANDLE, site } from "../site";

const US = X_HANDLE.replace("@", "").toLowerCase();
const POST_LINK = /(?:https?:\/\/)?(?:www\.|mobile\.)?(?:x|twitter)\.com\/(\w{1,15})\/status(?:es)?\/(\d+)/i;

type PublicPost = { author: string; text: string; replyTo?: string; hasImage: boolean };
// unchecked: the link only passed the format check (site.checkPostLinks is off)
type Result = { ok: true; link: string; unchecked?: boolean } | { ok: false; error: string };

// With checking switched off: accept any X post link, tidied, without asking X
function formatOnly(url: string): Result {
  const m = POST_LINK.exec(url.trim());
  if (!m) return { ok: false, error: "Paste the link to your post. It looks like x.com/you/status/123…" };
  return { ok: true, link: `https://x.com/${m[1]}/status/${m[2]}`, unchecked: true };
}

// The embed endpoint expects a token derived from the post id
const tokenFor = (id: string) => ((Number(id) / 1e15) * Math.PI).toString(36).replace(/(0+|\.)/g, "");

async function fetchPost(id: string): Promise<PublicPost | null> {
  const res = await fetch(`https://cdn.syndication.twimg.com/tweet-result?id=${id}&lang=en&token=${tokenFor(id)}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return null;
  const j = await res.json().catch(() => null);
  if (!j?.user?.screen_name || typeof j.text !== "string") return null; // deleted, private or withheld
  const media = [...(j.mediaDetails ?? []), ...(j.photos ?? [])];
  return {
    author: String(j.user.screen_name),
    text: j.text,
    replyTo: j.in_reply_to_status_id_str ?? undefined,
    hasImage: media.length > 0,
  };
}

// Shared first steps: parse the link, load the post, check it's theirs
async function load(link: string, handle: string): Promise<{ post: PublicPost; id: string } | { ok: false; error: string }> {
  const m = POST_LINK.exec(link.trim());
  if (!m) return { ok: false, error: "Paste the link to your post. It looks like x.com/you/status/123…" };
  let post: PublicPost | null;
  try {
    post = await fetchPost(m[2]);
  } catch {
    return { ok: false, error: "We couldn't reach X just now. Try again in a minute." };
  }
  if (!post) return { ok: false, error: "We couldn't find that post. Make sure your account is public and the link is right." };
  if (post.author.toLowerCase() !== handle.toLowerCase()) {
    return { ok: false, error: `That post is from @${post.author}. Post from your own account, @${handle}.` };
  }
  return { post, id: m[2] };
}

const tagsAFriend = (text: string, handle: string) => {
  const skip = new Set([US, handle.toLowerCase()]);
  return [...text.matchAll(/@(\w{1,15})/g)].some((t) => !skip.has(t[1].toLowerCase()));
};

const tagsUs = (text: string) => !!US && new RegExp(`@${US}\\b`, "i").test(text);
const link = (p: PublicPost, id: string) => `https://x.com/${p.author}/status/${id}`;

// Step 5: a post of their own, tagging us, with their Explorer card attached.
export async function verifyCardPost(url: string, handle: string): Promise<Result> {
  if (!site.checkPostLinks) return formatOnly(url);
  const r = await load(url, handle);
  if ("ok" in r) return r;
  if (!tagsUs(r.post.text)) return { ok: false, error: `Your post needs to tag ${X_HANDLE}.` };
  if (!r.post.hasImage) return { ok: false, error: "Attach your Explorer card image to the post." };
  return { ok: true, link: link(r.post, r.id) };
}

// A reply directly under the pinned post that tags at least one friend.
// With no pinned post yet, any post of theirs tagging us and a friend counts.
export async function verifyTagReply(url: string, handle: string, pinnedId: string): Promise<Result> {
  if (!site.checkPostLinks) return formatOnly(url);
  const r = await load(url, handle);
  if ("ok" in r) return r;
  if (pinnedId) {
    if (r.post.replyTo !== pinnedId) return { ok: false, error: "That isn't a reply to our pinned post. Reply directly under it." };
  } else if (!tagsUs(r.post.text)) {
    return { ok: false, error: `Your post needs to tag ${X_HANDLE}.` };
  }
  if (!tagsAFriend(r.post.text, handle)) return { ok: false, error: "Tag at least one friend in your reply." };
  return { ok: true, link: link(r.post, r.id) };
}
