"use client";

import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ActiveArcadeGame, ArcadeUpdateDetail } from "./LowPolyCanvas";
import { useLang } from "../context/LangContext";

interface Props {
  activeGame: ActiveArcadeGame;
  onSelectGame: (game: ActiveArcadeGame) => void;
  onRestart: () => void;
  crystalCount: number;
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
    descHe: "פוצץ מטרות בלייזר ב-30 שניות ושבור שיא!",
    descEn: "Blast neon targets with lasers in 30s!",
  },
  {
    id: "stars",
    icon: "✨",
    titleHe: "כוכבי NB",
    titleEn: "Connect Stars (NB)",
    descHe: "חבר 11 כוכבים זוהרים ליצירת קונסטלציית NB",
    descEn: "Connect 11 glowing stars to ignite NB",
  },
  {
    id: "crystals",
    icon: "💎",
    titleHe: "ציד היהלומים",
    titleEn: "Rare Crystal Hunt",
    descHe: "תפוס 3 יהלומים צבעוניים נדירים ברקע!",
    descEn: "Catch 3 rare rainbow crystals on screen!",
  },
];

export default function ArcadeHub({
  activeGame,
  onSelectGame,
  onRestart,
  crystalCount,
}: Props) {
  const { lang } = useLang();
  const isHe = lang === "he";
  const [menuOpen, setMenuOpen] = useState(false);
  const [stats, setStats] = useState<ArcadeUpdateDetail>({
    game: "none",
    score: 0,
    best: 0,
    timeLeft: 30,
    combo: 0,
    progress: 0,
    total: 11,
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

  const cycleNextGame = () => {
    const ids = GAMES.map((g) => g.id);
    const curIdx = ids.indexOf(activeGame as Exclude<ActiveArcadeGame, "none">);
    const next = ids[(curIdx + 1) % ids.length];
    onSelectGame(next);
  };

  return (
    <>
      {/* TOP LIVE ARCADE HUD (only visible while playing — lets you seamlessly juggle between games!) */}
      <AnimatePresence>
        {activeGame !== "none" && (
          <motion.div
            dir={isHe ? "rtl" : "ltr"}
            initial={{ opacity: 0, y: -18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -18, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 400, damping: 28 }}
            className="fixed top-16 sm:top-20 left-1/2 z-[60] -translate-x-1/2 w-[min(640px,calc(100vw-1.5rem))]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border accent-surface bg-zinc-950/94 px-3.5 py-2.5 shadow-2xl backdrop-blur-md">
              {/* Game Name + Live Metrics */}
              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                {activeGame === "defender" && (
                  <>
                    <span className="font-bold text-white">🎯 Polygon Defender</span>
                    <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-mono font-bold text-white tabular-nums">
                      {isHe ? `ניקוד: ${stats.score}` : `Score: ${stats.score}`}
                    </span>
                    <span className="rounded-full border border-white/12 px-2 py-0.5 font-mono text-zinc-300 tabular-nums">
                      ⏱ {stats.timeLeft}s
                    </span>
                    {stats.best > 0 && (
                      <span className="hidden sm:inline font-mono text-[11px] text-amber-300">
                        🏆 {stats.best}
                      </span>
                    )}
                    {stats.combo >= 3 && !stats.finished && (
                      <span className="font-mono text-[11px] font-bold text-amber-300">
                        🔥 x{Math.min(4, 1 + Math.floor(stats.combo / 4))}
                      </span>
                    )}
                  </>
                )}

                {activeGame === "stars" && (
                  <>
                    <span className="font-bold text-white">
                      {isHe ? "✨ חבר את הכוכבים: NB" : "✨ Connect the Stars: NB"}
                    </span>
                    <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-mono font-bold text-white tabular-nums">
                      {stats.progress} / {stats.total}
                    </span>
                    {stats.finished && (
                      <span className="font-semibold text-amber-300">
                        {isHe ? "🏆 הושלם!" : "🏆 Complete!"}
                      </span>
                    )}
                  </>
                )}

                {activeGame === "crystals" && (
                  <>
                    <span className="font-bold text-white">
                      {isHe ? "💎 תפוס 3 יהלומים צבעוניים" : "💎 Catch 3 Rainbow Crystals"}
                    </span>
                    <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-mono font-bold text-white tabular-nums">
                      {crystalCount} / 3
                    </span>
                  </>
                )}
              </div>

              {/* Seamless 1-Click Game Juggler + Restart + Exit */}
              <div className="flex items-center gap-1.5">
                {(stats.finished || activeGame === "defender") && (
                  <button
                    type="button"
                    onClick={onRestart}
                    className="rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/20 transition-colors cursor-pointer"
                  >
                    {isHe ? "↻ חדש" : "↻ Replay"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={cycleNextGame}
                  className="rounded-full border accent-surface px-2.5 py-1 text-[11px] font-semibold hover:opacity-90 transition-opacity cursor-pointer"
                >
                  {isHe ? "⇄ החלף משחק" : "⇄ Switch Game"}
                </button>
                <button
                  type="button"
                  onClick={() => onSelectGame("none")}
                  className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-zinc-300 hover:bg-red-500/20 hover:border-red-400/40 hover:text-red-200 transition-colors cursor-pointer"
                >
                  {isHe ? "✕ יציאה" : "✕ Exit"}
                </button>
              </div>
            </div>

            {stats.finished && activeGame === "defender" && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-2 rounded-2xl border border-amber-400/35 bg-zinc-950/94 px-4 py-3 text-center shadow-2xl backdrop-blur-md"
              >
                <div className="text-sm font-bold text-white">
                  {isHe
                    ? `🏆 סיימת עם ${stats.score} נקודות! (שיא אישי: ${stats.best})`
                    : `🏆 Final Score: ${stats.score}! (Personal Best: ${stats.best})`}
                </div>
                <div className="mt-2 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={onRestart}
                    className="rounded-full bg-white px-4 py-1 text-xs font-bold text-black hover:bg-zinc-200 cursor-pointer"
                  >
                    {isHe ? "שחק שוב 🎯" : "Play Again 🎯"}
                  </button>
                  <button
                    type="button"
                    onClick={cycleNextGame}
                    className="rounded-full border accent-surface px-4 py-1 text-xs font-semibold cursor-pointer"
                  >
                    {isHe ? "נסה את כוכבי NB ✨" : "Try Star NB ✨"}
                  </button>
                </div>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* SLEEK BOTTOM-LEFT ARCADE LAUNCHER PILL (zero typing codes — pairs cleanly with bottom-right Background pill!) */}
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
              className="mb-3 w-[min(300px,calc(100vw-2rem))] rounded-2xl border border-white/14 bg-zinc-950/95 p-3 shadow-2xl backdrop-blur-md"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-2.5">
                <span className="text-xs font-bold text-white">
                  {isHe ? "🎮 מיני-משחקים על הרקע" : "🎮 Mini-Arcade"}
                </span>
                {activeGame !== "none" && (
                  <button
                    type="button"
                    onClick={() => {
                      onSelectGame("none");
                      setMenuOpen(false);
                    }}
                    className="text-[11px] text-zinc-400 hover:text-white cursor-pointer"
                  >
                    {isHe ? "עצור" : "Stop"}
                  </button>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                {GAMES.map((g) => {
                  const isCurrent = activeGame === g.id;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => {
                        onSelectGame(g.id);
                        setMenuOpen(false);
                      }}
                      className={`flex items-start gap-2.5 rounded-xl border p-2.5 text-start transition-all cursor-pointer ${
                        isCurrent
                          ? "accent-surface shadow-sm"
                          : "border-white/8 bg-white/[0.03] text-zinc-200 hover:border-white/25 hover:bg-white/[0.06]"
                      }`}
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
                  );
                })}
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
            activeGame !== "none" || menuOpen
              ? "accent-surface bg-zinc-900/95 text-white"
              : "border-white/15 bg-zinc-950/90 text-zinc-200 accent-hover-border hover:text-white"
          }`}
        >
          <span className="text-sm leading-none">🎮</span>
          <span className="text-xs font-semibold tracking-tight">
            {activeGame !== "none"
              ? isHe
                ? "במשחק"
                : "Playing"
              : isHe
              ? "משחקים"
              : "Arcade"}
          </span>
        </motion.button>
      </div>
    </>
  );
}
