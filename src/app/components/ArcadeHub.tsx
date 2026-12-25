"use client";

import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ActiveArcadeGame, ArcadeUpdateDetail } from "./LowPolyCanvas";
import { useLang } from "../context/LangContext";

interface Props {
  activeGame: ActiveArcadeGame;
  onSelectGame: (game: ActiveArcadeGame) => void;
  onRestart: () => void;
}

const GAMES: {
  id: Exclude<ActiveArcadeGame, "none">;
  icon: string;
  titleHe: string;
  titleEn: string;
  descHe: string;
  descEn: string;
}[] = [
  {
    id: "defender",
    icon: "🎯",
    titleHe: "Polygon Defender",
    titleEn: "Polygon Defender",
    descHe: "פוצץ את כל הפוליגונים והמטרות בלייזר ב-30 שניות · יהלום נדיר = פיצוץ EMP!",
    descEn: "Blast every falling 3D polygon & target in 30s · Rare crystal = EMP clear!",
  },
  {
    id: "stars",
    icon: "✨",
    titleHe: "אדריכל כוכבים (NB + חופשי)",
    titleEn: "Star Architect (NB + Free)",
    descHe: "חבר את כוכבי NB וצייר קונסטלציות חופשיות בין כל כוכב בשמיים!",
    descEn: "Ignite the NB constellation & freely link any stars across the sky!",
  },
];

export default function ArcadeHub({ activeGame, onSelectGame, onRestart }: Props) {
  const { lang } = useLang();
  const isHe = lang === "he";
  const [menuOpen, setMenuOpen] = useState(false);
  const [stats, setStats] = useState<ArcadeUpdateDetail>({
    game: "none",
    score: 0,
    best: 0,
    timeLeft: 30,
    combo: 0,
    wave: 1,
    progress: 0,
    total: 11,
    customLinks: 0,
    finished: false,
  });
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onUpdate = (e: Event) => {
      const detail = (e as CustomEvent<ArcadeUpdateDetail>).detail;
      if (detail) setStats(detail);
    };
    window.addEventListener("canvas-arcade-update", onUpdate);
    return () => window.removeEventListener("canvas-arcade-update", onUpdate);
  }, []);

  useEffect(() => {
    if (!menuOpen && activeGame === "none") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        if (activeGame !== "none") onSelectGame("none");
      }
    };
    const onOutside = (e: PointerEvent) => {
      if (menuOpen && menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onOutside);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onOutside);
    };
  }, [menuOpen, activeGame, onSelectGame]);

  const switchOtherGame = () => {
    onSelectGame(activeGame === "defender" ? "stars" : "defender");
  };

  return (
    <>
      {/* TOP LIVE FULL-SCREEN ARCADE HUD */}
      <AnimatePresence>
        {activeGame !== "none" && (
          <motion.div
            dir={isHe ? "rtl" : "ltr"}
            initial={{ opacity: 0, y: -18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -18, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 400, damping: 28 }}
            className="fixed top-4 sm:top-6 left-1/2 z-[65] -translate-x-1/2 w-[min(700px,calc(100vw-1.5rem))]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border accent-surface bg-zinc-950/92 px-4 py-2.5 shadow-2xl backdrop-blur-md">
              {/* Live Metrics */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {activeGame === "defender" && (
                  <>
                    <span className="font-bold text-white">🎯 Polygon Defender</span>
                    <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-mono font-bold text-white tabular-nums">
                      {isHe ? `ניקוד: ${stats.score}` : `Score: ${stats.score}`}
                    </span>
                    <span className="rounded-full border border-white/12 px-2 py-0.5 font-mono text-zinc-200 tabular-nums">
                      ⏱ {stats.timeLeft}s
                    </span>
                    <span className="hidden sm:inline rounded-full border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-[11px] text-zinc-300">
                      {isHe ? `גל ${stats.wave}` : `Wave ${stats.wave}`}
                    </span>
                    {stats.best > 0 && (
                      <span className="hidden sm:inline font-mono text-[11px] text-amber-300">
                        🏆 {stats.best}
                      </span>
                    )}
                    {stats.combo >= 3 && !stats.finished && (
                      <span className="font-mono text-[11px] font-bold text-amber-300">
                        🔥 x{Math.min(5, 1 + Math.floor(stats.combo / 3))}
                      </span>
                    )}
                  </>
                )}

                {activeGame === "stars" && (
                  <>
                    <span className="font-bold text-white">
                      {isHe ? "✨ אדריכל כוכבים" : "✨ Star Architect"}
                    </span>
                    <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-mono font-bold text-white tabular-nums">
                      NB {stats.progress}/{stats.total}
                    </span>
                    <span className="rounded-full border border-white/12 px-2.5 py-0.5 font-mono text-zinc-300 tabular-nums">
                      {isHe ? `קווים: ${stats.customLinks}` : `Links: ${stats.customLinks}`}
                    </span>
                  </>
                )}
              </div>

              {/* Seamless 1-Click Controls */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onRestart}
                  className="rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/20 transition-colors cursor-pointer"
                >
                  {activeGame === "stars"
                    ? isHe
                      ? "↺ נקה שמיים"
                      : "↺ Clear Sky"
                    : isHe
                    ? "↻ חדש"
                    : "↻ Replay"}
                </button>
                <button
                  type="button"
                  onClick={switchOtherGame}
                  className="rounded-full border accent-surface px-2.5 py-1 text-[11px] font-semibold hover:opacity-90 transition-opacity cursor-pointer"
                >
                  {activeGame === "defender"
                    ? isHe
                      ? "⇄ כוכבים ✨"
                      : "⇄ Stars ✨"
                    : isHe
                    ? "⇄ יריות 🎯"
                    : "⇄ Defender 🎯"}
                </button>
                <button
                  type="button"
                  onClick={() => onSelectGame("none")}
                  className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-zinc-300 hover:bg-red-500/20 hover:border-red-400/40 hover:text-red-200 transition-colors cursor-pointer"
                >
                  {isHe ? "✕ חזור לאתר" : "✕ Back to Site"}
                </button>
              </div>
            </div>

            {/* Subtle contextual helper line under HUD */}
            {activeGame === "stars" && (
              <div className="mt-1.5 text-center text-[11px] text-zinc-300/90 drop-shadow">
                {stats.finished
                  ? isHe
                    ? "🏆 קונסטלציית NB הושלמה! לחץ על כל שני כוכבים ברקע כדי לצייר כוכבים משלך"
                    : "🏆 NB Constellation lit! Click any two background stars to weave your own constellations"
                  : isHe
                  ? "לחץ על הכוכב המהבהב להדלקת NB — או לחץ על כל כוכב אחר בשמיים לחיבור חופשי"
                  : "Click the pulsing star to trace NB — or click any background stars to weave custom lines"}
              </div>
            )}

            {stats.finished && activeGame === "defender" && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-3 rounded-2xl border border-amber-400/35 bg-zinc-950/94 px-5 py-4 text-center shadow-2xl backdrop-blur-md"
              >
                <div className="text-base font-extrabold text-white">
                  {isHe
                    ? `🏆 סיימת עם ${stats.score} נקודות! (שיא אישי: ${stats.best})`
                    : `🏆 Final Score: ${stats.score}! (Personal Best: ${stats.best})`}
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={onRestart}
                    className="rounded-full bg-white px-4 py-1.5 text-xs font-bold text-black hover:bg-zinc-200 cursor-pointer"
                  >
                    {isHe ? "שחק שוב 🎯" : "Play Again 🎯"}
                  </button>
                  <button
                    type="button"
                    onClick={switchOtherGame}
                    className="rounded-full border accent-surface px-4 py-1.5 text-xs font-semibold cursor-pointer"
                  >
                    {isHe ? "עבור לאדריכל כוכבים ✨" : "Switch to Star Architect ✨"}
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectGame("none")}
                    className="rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs text-zinc-300 hover:text-white cursor-pointer"
                  >
                    {isHe ? "חזור לאתר" : "Return to Site"}
                  </button>
                </div>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* SLEEK BOTTOM-LEFT ARCADE LAUNCHER (hidden during full-screen play so arena stays 100% clean) */}
      {activeGame === "none" && (
        <div
          ref={menuRef}
          dir="ltr"
          className="fixed bottom-4 left-4 sm:bottom-5 sm:left-5 z-40 flex flex-col items-start"
        >
          <AnimatePresence>
            {menuOpen && (
              <motion.div
                dir={isHe ? "rtl" : "ltr"}
                initial={{ opacity: 0, y: 12, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 12, scale: 0.96 }}
                transition={{ type: "spring", stiffness: 380, damping: 28 }}
                className="mb-3 w-[min(320px,calc(100vw-2rem))] rounded-2xl border border-white/14 bg-zinc-950/95 p-3 shadow-2xl backdrop-blur-md"
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-2.5">
                  <span className="text-xs font-bold text-white">
                    {isHe ? "🎮 ארקייד מסך מלא" : "🎮 Full-Screen Arcade"}
                  </span>
                </div>

                <div className="flex flex-col gap-1.5">
                  {GAMES.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => {
                        onSelectGame(g.id);
                        setMenuOpen(false);
                      }}
                      className="flex items-start gap-2.5 rounded-xl border border-white/8 bg-white/[0.03] p-2.5 text-start text-zinc-200 transition-all hover:border-white/28 hover:bg-white/[0.07] cursor-pointer"
                    >
                      <span className="text-base leading-none mt-0.5">{g.icon}</span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white">
                          {isHe ? g.titleHe : g.titleEn}
                        </div>
                        <div className="text-[11px] text-zinc-400 leading-snug mt-0.5">
                          {isHe ? g.descHe : g.descEn}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <motion.button
            type="button"
            dir={isHe ? "rtl" : "ltr"}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-label={isHe ? "פתח מיני-משחקים" : "Open Mini-Arcade"}
            className={`flex items-center gap-2 rounded-full border px-3.5 py-2.5 shadow-xl backdrop-blur-md transition-all cursor-pointer ${
              menuOpen
                ? "accent-surface bg-zinc-900/95 text-white"
                : "border-white/15 bg-zinc-950/90 text-zinc-200 accent-hover-border hover:text-white"
            }`}
          >
            <span className="text-sm leading-none">🎮</span>
            <span className="text-xs font-semibold tracking-tight">
              {isHe ? "משחקים" : "Arcade"}
            </span>
          </motion.button>
        </div>
      )}
    </>
  );
}
