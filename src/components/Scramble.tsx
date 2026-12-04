"use client";

import Link from "next/link";
import { useRef, useState } from "react";

const CHARS = "▓▒░#%&@$/<>01ΛΞΣ";

// A link whose label scrambles and re-forms on hover.
export default function Scramble({ href, text, className = "" }: { href: string; text: string; className?: string }) {
  const [label, setLabel] = useState(text);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const run = () => {
    if (timer.current) clearInterval(timer.current);
    let frame = 0;
    timer.current = setInterval(() => {
      frame++;
      const done = Math.floor(frame / 2);
      setLabel(text.split("").map((ch, i) => (i < done || ch === " " ? ch : CHARS[(i * 3 + frame) % CHARS.length])).join(""));
      if (done >= text.length && timer.current) {
        clearInterval(timer.current);
        timer.current = null;
      }
    }, 28);
  };

  return (
    <Link href={href} onMouseEnter={run} onFocus={run} className={className} aria-label={text}>
      <span aria-hidden>{label}</span>
    </Link>
  );
}
