"use client";

import { usePulse } from "@/lib/pulse";
import { useSession } from "./Session";
import { LuRadioTower } from "react-icons/lu";

const MEDALS = ["#f2d43a", "#d8e2ff", "#ff9a5c"];

// Top inviters: who brought the most friends onto the list
export default function Leaderboard() {
  const pulse = usePulse();
  const { entry } = useSession();
  // Nothing to rank without the database (or before the first poll lands)
  if (!pulse?.spots) return null;
  const leaders = pulse.leaders;
  const me = entry?.handle.toLowerCase();

  return (
    <section aria-labelledby="top-inviters" className="mx-auto w-full max-w-[480px] rounded-2xl border-[3px] border-black bg-[#0b0820]/80 p-4 shadow-[0_0_0_2px_#ffffff14] sm:p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="top-inviters" className="font-display text-xl text-white">
          Top inviters <LuRadioTower className="inline-block align-[-0.15em] text-lime" aria-hidden />
        </h2>
        <span className="font-mono text-[10px] tracking-[0.2em] text-white/40">LIVE</span>
      </div>
      {leaders.length ? (
        <ol className="board-scroll mt-3 max-h-[13.5rem] space-y-1.5 overflow-y-auto overscroll-contain pb-4 pr-1" tabIndex={0} aria-label="Top inviters, scrollable">
          {leaders.map((l, i) => {
            const mine = l.handle.toLowerCase() === me;
            return (
              <li
                key={l.handle}
                className={`flex items-center gap-3 rounded-lg px-3 py-1.5 font-mono text-xs ${mine ? "border border-lime/60 bg-lime/10" : "bg-white/[.04]"}`}
              >
                <span className="w-6 text-right font-bold" style={{ color: MEDALS[i] ?? "#ffffff66" }}>
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1 truncate text-white/85">
                  @{l.handle}
                  {mine && <span className="ml-2 text-lime">YOU</span>}
                </span>
                <span className="font-bold text-lime">{l.count}</span>
                <span className="text-white/35">{l.count === 1 ? "friend" : "friends"}</span>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="mt-3 text-sm text-white/55">No invites yet. Lock in, share your link, and your name goes here first.</p>
      )}
    </section>
  );
}
