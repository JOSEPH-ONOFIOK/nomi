"use client";

import { useEffect, useRef, useState } from "react";

const GLYPHS = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789/\\<>*#";

// Resolves text out of random glyphs, left to right — a "decoding" effect.
// Re-runs whenever `text` changes.
export default function Decode({ text, className, style }: { text: string; className?: string; style?: React.CSSProperties }) {
  const [out, setOut] = useState(text);
  const raf = useRef(0);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    const perChar = 2; // frames to lock each char
    const run = () => {
      if (reduce) { setOut(text); return; }
      frame += 1;
      const locked = Math.floor(frame / perChar);
      let s = "";
      for (let i = 0; i < text.length; i++) {
        if (i < locked || text[i] === " ") s += text[i];
        else s += GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      setOut(s);
      if (locked < text.length) raf.current = requestAnimationFrame(run);
      else setOut(text);
    };
    raf.current = requestAnimationFrame(run);
    return () => cancelAnimationFrame(raf.current);
  }, [text]);

  return <span className={className} style={style}>{out}</span>;
}
