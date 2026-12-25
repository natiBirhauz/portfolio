"use client";

import { useEffect, useState } from "react";

const HEBREW_CHARS = "אבגדהוזחטיכלמנסעפצקרשת01";
const LATIN_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$";

interface Props {
  text: string;
  className?: string;
}

export default function ScrambleText({ text, className = "" }: Props) {
  const [display, setDisplay] = useState(text);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDisplay(text);
      return;
    }

    const isHebrew = /[\u0590-\u05FF]/.test(text);
    const pool = isHebrew ? HEBREW_CHARS : LATIN_CHARS;
    const totalFrames = 14;
    let frame = 0;
    let rafId = 0;
    let lastTick = performance.now();

    const step = (now: number) => {
      if (now - lastTick >= 28) {
        lastTick = now;
        frame++;
        const progress = frame / totalFrames;
        const lockedCount = Math.floor(progress * text.length);

        let next = "";
        for (let i = 0; i < text.length; i++) {
          const ch = text[i];
          if (ch === " " || i < lockedCount) {
            next += ch;
          } else {
            next += pool[Math.floor(Math.random() * pool.length)];
          }
        }
        setDisplay(next);

        if (frame >= totalFrames) {
          setDisplay(text);
          return;
        }
      }
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [text]);

  return <span className={className}>{display}</span>;
}
