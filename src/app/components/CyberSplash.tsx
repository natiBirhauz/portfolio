"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

const SPLASH_KEY = "nati_cyber_splash_v1";

interface Props {
  /** Increment to replay the 0.8s Cyber Boot Splash (e.g. on background Reset) */
  triggerKey?: number;
}

export default function CyberSplash({ triggerKey = 0 }: Props) {
  const [visible, setVisible] = useState(false);
  const [runId, setRunId] = useState(0);

  // Initial once-per-session boot splash
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    try {
      if (window.sessionStorage.getItem(SPLASH_KEY)) return;
      window.sessionStorage.setItem(SPLASH_KEY, "1");
    } catch {
      return;
    }

    setRunId((r) => r + 1);
    setVisible(true);
    const timer = setTimeout(() => setVisible(false), 820);
    return () => clearTimeout(timer);
  }, []);

  // Explicit replay on Reset button click
  useEffect(() => {
    if (triggerKey <= 0 || typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    setRunId((r) => r + 1);
    setVisible(true);
    const timer = setTimeout(() => setVisible(false), 820);
    return () => clearTimeout(timer);
  }, [triggerKey]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key={runId}
          aria-hidden="true"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.04 }}
          transition={{ duration: 0.28, ease: "easeOut" }}
          className="pointer-events-none fixed inset-0 z-[80] flex items-center justify-center bg-[#07070a]"
        >
          {/* Razor-sharp expanding horizontal laser slit */}
          <motion.div
            initial={{ scaleX: 0, opacity: 0.4 }}
            animate={{ scaleX: 1, opacity: [0.6, 1, 0] }}
            transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-x-0 h-[2px] accent-halo"
            style={{
              boxShadow: "0 0 24px 4px var(--accent), 0 0 48px 8px var(--accent-light)",
            }}
          />

          {/* Crisp central NB boot monogram */}
          <motion.div
            initial={{ scale: 0.82, opacity: 0 }}
            animate={{ scale: [0.82, 1.04, 1], opacity: [0, 1, 1] }}
            transition={{ duration: 0.48, ease: "easeOut" }}
            className="relative flex h-16 w-16 items-center justify-center rounded-2xl border accent-surface bg-zinc-950 font-mono text-xl font-black tracking-tighter shadow-2xl"
          >
            NB
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
