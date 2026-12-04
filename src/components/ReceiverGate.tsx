"use client";

import { useState } from "react";
import { useSession } from "./Session";
import { isComplete } from "@/lib/entry";
import { useMemories } from "@/lib/memories";
import { downloadSignalCard } from "@/lib/card";
import { X_HANDLE, listOpen, transmission } from "@/lib/site";

// The receiver stays locked until the explorer is on the list. Once they've
// decoded the transmission they can download its card and share it.
export default function ReceiverGate({ children }: { children: React.ReactNode }) {
  const { ready, auth, entry } = useSession();
  const decoded = useMemories().includes(transmission.id);
  const [downloaded, setDownloaded] = useState(false);
  // While the list is shut (no X account yet) the receiver is free to use
  const locked = !ready || (listOpen(auth) && !(entry && isComplete(entry)));

  const share = () => {
    const text = `I decoded Transmission ${transmission.id} from past the Veil 📡${X_HANDLE ? `\n\n${X_HANDLE}` : ""}`;
    window.open(`https://x.com/intent/post?${new URLSearchParams({ text })}`, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="relative">
      <div className={locked ? "pointer-events-none select-none opacity-40 blur-[3px] grayscale-[.6] transition" : "transition"} aria-hidden={locked} inert={locked}>
        {children}
      </div>

      {locked && (
        <div className="absolute inset-0 z-10 flex items-center justify-center p-4">
          <div className="pop-in max-w-xs rounded-2xl border-2 border-magenta/60 bg-[#0b0820]/90 p-6 text-center shadow-[0_0_40px_#ff3df055] backdrop-blur-md">
            <p className="flicker font-mono text-[11px] tracking-[0.3em] text-magenta">{ready ? "● RECEIVER LOCKED" : "SCANNING…"}</p>
            {ready && (
              <>
                <p className="mt-3 font-display text-2xl leading-tight">Join the Explorer List to unlock it.</p>
                <a href="#list" className="fx-btn ink mt-5 inline-flex items-center gap-2 rounded-full bg-magenta px-5 py-2 font-display text-black shadow-[0_0_20px_#ff3df066] transition hover:shadow-[0_0_32px_#ff3df0]">
                  Join the list ↑
                </a>
              </>
            )}
          </div>
        </div>
      )}

      {!locked && decoded && (
        <div className="pop-in mt-6 flex flex-wrap items-center justify-center gap-2">
          <button
            onClick={async () => setDownloaded(await downloadSignalCard(entry?.handle ?? "explorer"))}
            className={`fx-btn inline-flex items-center gap-2 rounded-full border-2 px-4 py-2 font-mono text-xs tracking-[0.15em] transition ${downloaded ? "border-lime text-lime" : "border-white/20 bg-white/5 text-white hover:border-cyan hover:text-cyan"}`}
          >
            ⤓ {downloaded ? "CARD DOWNLOADED" : "DOWNLOAD YOUR CARD"}
          </button>
          <button onClick={share} className="fx-btn ink inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 font-display text-sm text-black transition hover:shadow-[0_0_20px_#3ef2ff]">
            𝕏 Share it
          </button>
        </div>
      )}
    </div>
  );
}
