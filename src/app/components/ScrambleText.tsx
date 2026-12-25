"use client";

import { useEffect, useRef, useState } from "react";

const HEBREW_CHARS = "אבגדהוזחטיכלמנסעפצקרשת01#";
const LATIN_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%";

interface Props {
  text: string;
  className?: string;
  /** Delay in ms before the very first mount scramble starts (syncs with Reveal fade-in) */
  initialDelay?: number;
  /** Number of scramble frames (higher = longer, crisper decode) */
  frames?: number;
  /** Trigger scramble when scrolled into view instead of immediately on mount */
  triggerOnView?: boolean;
}

export default function ScrambleText({
  text,
  className = "",
  initialDelay = 0,
  frames = 22,
  triggerOnView = false,
}: Props) {
  const [display, setDisplay] = useState(text);
  const [hasEnteredView, setHasEnteredView] = useState(!triggerOnView);
  const spanRef = useRef<HTMLSpanElement | null>(null);
  const isFirstRunRef = useRef(true);

  useEffect(() => {
    if (!triggerOnView || hasEnteredView) return;
    const el = spanRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setHasEnteredView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [triggerOnView, hasEnteredView]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!hasEnteredView) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDisplay(text);
      return;
    }

    const delayMs = isFirstRunRef.current ? initialDelay : 0;
    isFirstRunRef.current = false;

    const isHebrew = /[\u0590-\u05FF]/.test(text);
    const pool = isHebrew ? HEBREW_CHARS : LATIN_CHARS;
    const totalFrames = Math.max(10, frames);
    let frame = 0;
    let rafId = 0;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    let lastTick = 0;

    const startScramble = () => {
      lastTick = performance.now();
      const step = (now: number) => {
        if (now - lastTick >= 30) {
          lastTick = now;
          frame++;
          const progress = frame / totalFrames;
          const lockedCount = Math.floor(progress * text.length);

          let next = "";
          for (let i = 0; i < text.length; i++) {
            const ch = text[i];
            if (ch === " " || ch === "-" || ch === "&" || i < lockedCount) {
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
    };

    if (delayMs > 0) {
      timeoutId = setTimeout(startScramble, delayMs);
    } else {
      startScramble();
    }

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [text, hasEnteredView, initialDelay, frames]);

  return (
    <span ref={spanRef} className={className}>
      {display}
    </span>
  );
}
