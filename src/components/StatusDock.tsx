"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "./Session";
import { APP_STATUS, TASK_ORDER, allClosed, appStatus } from "@/lib/entry";
import { LuCircleCheck } from "react-icons/lu";

// A floating badge, on every page, for anyone signed in: how many friends
// joined through their invite link, and where their application stands.
export default function StatusDock() {
  const { ready, entry, referrals, spots } = useSession();
  const pathname = usePathname();
  if (!ready || !entry || pathname.startsWith("/admin")) return null;

  const full = allClosed(spots);
  const status = appStatus(entry, full);
  const s = APP_STATUS[status];
  const doneCount = TASK_ORDER.filter((t) => entry.done[t]).length;

  return (
    <>
    {/* room at the bottom of the page so the bar never covers the footer on phones */}
    <div aria-hidden className="h-16 sm:hidden" />
    <Link
      href="/signal#list"
      aria-label={`${referrals} friends joined. Application: ${s.label}. Open the Explorer List.`}
      className="status-dock pop-in fixed inset-x-2 bottom-2 z-40 flex items-stretch overflow-hidden rounded-2xl border-[3px] border-black bg-[#0b0820]/95 shadow-[0_0_0_2px_#ffffff22,0_8px_30px_#000a] transition hover:-translate-y-0.5 sm:inset-x-auto sm:bottom-5 sm:right-5"
      style={{ ["--r" as string]: "0deg", boxShadow: `0 0 0 2px ${s.color}66, 0 0 26px ${s.color}44, 0 8px 30px #000a` }}
    >
      {/* friends joined */}
      <div className="flex items-center justify-center gap-2 bg-lime px-3 py-1.5 text-black sm:flex-col sm:gap-0 sm:px-4 sm:py-2">
        <span className="font-display text-xl leading-none sm:text-3xl">{referrals}</span>
        <span className="font-mono text-[8px] font-bold leading-tight tracking-[0.15em] sm:mt-0.5 sm:text-[9px]">FRIENDS<br className="sm:hidden" /> JOINED</span>
      </div>
      {/* application */}
      <div className="flex min-w-0 flex-1 flex-col justify-center px-3 py-1.5 sm:py-2 sm:px-4">
        <span className="hidden font-mono text-[9px] tracking-[0.25em] text-white/50 sm:block">APPLICATION</span>
        <span className={`font-display text-base leading-tight sm:text-lg ${status === "pending" ? "status-pulse" : ""}`} style={{ color: s.color, textShadow: `0 0 14px ${s.color}88` }}>
          {s.label}
          {s.icon && <LuCircleCheck className="ml-1 inline-block align-[-0.1em]" />}
        </span>
        {status === "not_done" && <span className="font-mono text-[9px] tracking-[0.15em] text-white/45">{doneCount}/{TASK_ORDER.length} TASKS · FINISH UP →</span>}
        {entry.spot && status !== "not_done" && <span className="font-mono text-[9px] tracking-[0.15em] text-white/45">SPOT #{String(entry.spot).padStart(4, "0")}</span>}
        {entry.wait && !entry.spot && status !== "not_done" && <span className="font-mono text-[9px] tracking-[0.15em] text-white/45">WAITLIST W#{String(entry.wait).padStart(4, "0")}</span>}
        {!entry.spot && !entry.wait && full && <span className="font-mono text-[9px] tracking-[0.15em] text-white/45">LIST FULL · NO SPOT</span>}
      </div>
    </Link>
    </>
  );
}
