// One allowlist sign-up and its tasks. Shared by the API routes and the UI.

export type TaskId = "follow" | "engage" | "tag" | "wallet" | "post";

export type Entry = {
  handle: string;
  xid?: string;
  createdAt: number;
  updatedAt: number;
  // When each task was completed
  done: Partial<Record<TaskId, number>>;
  wallet?: string;
  // Verified post links: the tag reply (step 3) and their Explorer card post (step 5)
  tagLink?: string;
  postLink?: string;
  // Links accepted while site.checkPostLinks was off: worth a look before approving
  unchecked?: "tag"[];
  // Like and repost are tracked separately; "engage" completes when both are clicked
  liked?: boolean;
  reposted?: boolean;
  // Who invited them (?ref= link), and a hash of the network they added their wallet from
  referredBy?: string;
  ip?: string;
  // Their numbered spot on the list (1 = first to finish all tasks), and when
  spot?: number;
  spotAt?: number;
  // Their waitlist number, for those who finished after the list was full
  wait?: number;
  waitAt?: number;
  // Admin review. Unset = not reviewed yet.
  review?: Review;
  reviewedAt?: number;
};

export type Review = "approved" | "rejected";

// Where someone stands, as the admin panel groups them
export type Stage = "to_review" | "approved" | "rejected" | "in_progress";
export const stageOf = (e: Pick<Entry, "done" | "review">): Stage =>
  e.review ?? (isComplete(e) ? "to_review" : "in_progress");

/** Spots claimed so far and the list size, sent to the browser. */
export type Spots = { taken: number; cap: number; waitTaken?: number; waitCap?: number };

/** Every list spot is gone (the waitlist may still be open). */
export const listIsFull = (s: Spots | null | undefined) => !!s && s.taken >= s.cap;
/** The list and the waitlist are both full: no one new can get a number. */
export const allClosed = (s: Spots | null | undefined) => listIsFull(s) && (!s!.waitCap || (s!.waitTaken ?? 0) >= s!.waitCap);

export const TASK_ORDER: TaskId[] = ["follow", "engage", "tag", "wallet", "post"];

export const isComplete = (e: Pick<Entry, "done">) => TASK_ORDER.every((t) => e.done[t]);

// Where an explorer's application stands, as they see it
export type AppStatus = "not_done" | "pending" | "waitlist" | "found" | "not_approved";
export const APP_STATUS: Record<AppStatus, { label: string; color: string; icon?: boolean }> = {
  not_done: { label: "NOT DONE", color: "#ff3df0" },
  pending: { label: "PENDING", color: "#3ef2ff" },
  waitlist: { label: "WAITLISTED", color: "#f2d43a" },
  found: { label: "WE FOUND YOU", color: "#aaff00", icon: true },
  not_approved: { label: "NOT APPROVED", color: "#ff3df0" },
};
// closed: once the list and the waitlist are both full, anyone without a
// number is PENDING (they can't finish now)
export function appStatus(e: Pick<Entry, "done" | "review" | "spot" | "wait">, closed = false): AppStatus {
  if (e.review === "approved") return "found";
  if (e.review === "rejected") return "not_approved";
  if (!e.spot && e.wait) return "waitlist";
  if (closed && !e.spot) return "pending";
  return isComplete(e) ? "pending" : "not_done";
}

// One sign-up as a flat row for the CSV export
export function signupRow(e: Entry, referrals = 0) {
  const iso = (t?: number) => (t ? new Date(t).toISOString() : "");
  const complete = isComplete(e);
  return {
    spot: e.spot ?? "",
    waitlist: e.wait ?? "",
    handle: e.handle,
    wallet: e.wallet ?? "",
    complete: complete ? "yes" : "no",
    status: e.spot ? "on list" : e.wait ? "waitlist" : complete ? "pending (all full)" : "in progress",
    review: e.review ?? (complete ? "to review" : ""),
    reviewed_at: iso(e.reviewedAt),
    spot_at: iso(e.spotAt),
    followed: iso(e.done.follow),
    liked_reposted: iso(e.done.engage),
    tag_reply: e.tagLink ?? "",
    card_post: e.postLink ?? "",
    links_unchecked: (e.unchecked ?? []).join(" "),
    referred_by: e.referredBy ?? "",
    referrals: String(referrals),
    joined_at: iso(e.createdAt),
    completed_at: complete ? iso(Math.max(...Object.values(e.done).map(Number))) : "",
    updated_at: iso(e.updatedAt),
  };
}

export type PublicEntry = Omit<Entry, "xid" | "ip">;

export function toPublic(e: Entry): PublicEntry {
  const copy = { ...e };
  delete copy.xid;
  delete copy.ip;
  return copy;
}

export const WALLET = /^0x[0-9a-fA-F]{40}$/;
export const HANDLE = /^\w{1,15}$/;
