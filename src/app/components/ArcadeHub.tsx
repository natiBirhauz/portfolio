"use client";

import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ActiveArcadeGame,
  ArcadeUpdateDetail,
  RoguelikeUpgradeId,
} from "./LowPolyCanvas";
import { ROGUELIKE_UPGRADES } from "../lib/canvas/types";
import { useLang } from "../context/LangContext";

interface Props {
  activeGame: ActiveArcadeGame;
  onSelectGame: (game: ActiveArcadeGame) => void;
  onRestart: () => void;
  isDesktop: boolean;
}

const ALL_GAMES: {
  id: Exclude<ActiveArcadeGame, "none">;
  icon: string;
  desktopOnly?: boolean;
  titleHe: string;
  titleEn: string;
  descHe: string;
  descEn: string;
}[] = [
  {
    id: "defender",
    icon: "🎯",
    titleHe: "Polygon Defender · Roguelike",
    titleEn: "Polygon Defender · Roguelike",
    descHe: "גלים, בוס 3D ענק ובחירת שיפורים בין שלבים (ירי משולש, ברקים, רחפן ועוד!)",
    descEn: "Waves, giant 3D Boss & Roguelike upgrades between waves!",
  },
  {
    id: "stars",
    icon: "✨",
    desktopOnly: true,
    titleHe: "Star Combo",
    titleEn: "Star Combo",
    descHe: "חבר כמה שיותר כוכבים ברצף מהיר וסגור לולאות Nova לקומבו ענק!",
    descEn: "Chain rapid star combos & close Constellation Loops for Nova bursts!",
  },
  {
    id: "neural",
    icon: "🧠",
    titleHe: "Neural Path",
    titleEn: "Neural Path",
    descHe: "זהה ושחזר נתיבי פולסים ברשת הנוירונים — הולך ומתחזק בכל שלב!",
    descEn: "Trace firing neural pathways across the synaptic grid — escalates every level!",
  },
];

export default function ArcadeHub({
  activeGame,
  onSelectGame,
  onRestart,
  isDesktop,
}: Props) {
  const { lang } = useLang();
  const isHe = lang === "he";
  const [menuOpen, setMenuOpen] = useState(false);
  const [stats, setStats] = useState<ArcadeUpdateDetail>({
    game: "none",
    score: 0,
    best: 0,
    wave: 1,
    shields: 3,
    maxShields: 3,
    combo: 0,
    bestCombo: 0,
    bossHpPct: null,
    draftChoices: null,
    activeUpgrades: [],
    neuralPhase: "watch",
    neuralLevel: 1,
    finished: false,
  });
  const menuRef = useRef<HTMLDivElement>(null);

  const visibleGames = ALL_GAMES.filter((g) => (g.desktopOnly ? isDesktop : true));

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
    const ids = visibleGames.map((g) => g.id);
    const idx = ids.indexOf(activeGame as Exclude<ActiveArcadeGame, "none">);
    onSelectGame(ids[(idx + 1) % ids.length]);
  };

  const pickUpgrade = (id: RoguelikeUpgradeId) => {
    window.dispatchEvent(new CustomEvent<RoguelikeUpgradeId>("canvas-pick-upgrade", { detail: id }));
  };

  const upgradeIconMap = new Map(ROGUELIKE_UPGRADES.map((u) => [u.id, u.icon]));

  return (
    <>
      {/* TOP FULL-SCREEN ARCADE HUD */}
      <AnimatePresence>
        {activeGame !== "none" && (
          <motion.div
            dir={isHe ? "rtl" : "ltr"}
            initial={{ opacity: 0, y: -18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -18, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 400, damping: 28 }}
            className="fixed top-4 sm:top-6 left-1/2 z-[65] -translate-x-1/2 w-[min(740px,calc(100vw-1.5rem))]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border accent-surface bg-zinc-950/94 px-3.5 py-2.5 shadow-2xl backdrop-blur-md">
              {/* Live Metrics */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {activeGame === "defender" && (
                  <>
                    <span className="font-bold text-white">🎯 Wave {stats.wave}</span>
                    <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-mono font-bold text-white tabular-nums">
                      {stats.score}
                    </span>
                    <span className="tracking-tight" aria-label="Shields">
                      {"❤️".repeat(Math.max(0, stats.shields))}
                      {"🖤".repeat(Math.max(0, stats.maxShields - stats.shields))}
                    </span>
                    {stats.combo >= 3 && !stats.finished && (
                      <span className="font-mono text-[11px] font-bold text-amber-300">
                        🔥 x{Math.min(5, 1 + Math.floor(stats.combo / 4))}
                      </span>
                    )}
                    {stats.activeUpgrades.length > 0 && (
                      <span className="hidden sm:inline-flex items-center gap-0.5 rounded-full border border-white/12 bg-white/5 px-2 py-0.5 text-[11px]">
                        {stats.activeUpgrades.slice(-6).map((u, i) => (
                          <span key={`${u}-${i}`}>{upgradeIconMap.get(u)}</span>
                        ))}
                      </span>
                    )}
                    {stats.bossHpPct !== null && (
                      <span className="rounded-full border border-red-400/50 bg-red-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-red-200">
                        BOSS {stats.bossHpPct}%
                      </span>
                    )}
                  </>
                )}

                {activeGame === "stars" && (
                  <>
                    <span className="font-bold text-white">✨ Star Combo</span>
                    <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-mono font-bold text-white tabular-nums">
                      {stats.score}
                    </span>
                    {stats.combo > 1 && (
                      <span className="rounded-full border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 font-mono font-bold text-amber-300">
                        🔥 x{stats.combo}
                      </span>
                    )}
                    {stats.best > 0 && (
                      <span className="font-mono text-[11px] text-zinc-400">
                        🏆 {stats.best}
                      </span>
                    )}
                  </>
                )}

                {activeGame === "neural" && (
                  <>
                    <span className="font-bold text-white">
                      🧠 {isHe ? `שלב ${stats.neuralLevel ?? 1}` : `Lv.${stats.neuralLevel ?? 1}`}
                    </span>
                    <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-mono font-bold text-white tabular-nums">
                      {stats.score}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
                        stats.neuralPhase === "recall"
                          ? "accent-surface"
                          : stats.neuralPhase === "fail"
                          ? "border-red-400/50 bg-red-500/15 text-red-200"
                          : "border-white/12 bg-white/5 text-zinc-300"
                      }`}
                    >
                      {stats.neuralPhase === "watch"
                        ? isHe
                          ? "👁️ צפה"
                          : "👁️ Watch"
                        : stats.neuralPhase === "recall"
                        ? isHe
                          ? "⚡ חזור על הנתיב"
                          : "⚡ Repeat Path"
                        : stats.neuralPhase === "success"
                        ? "✓"
                        : isHe
                        ? "✕ טעות"
                        : "✕ Missed"}
                    </span>
                  </>
                )}
              </div>

              {/* Clean Controls */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onRestart}
                  className="rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/20 transition-colors cursor-pointer"
                >
                  {isHe ? "↻ חדש" : "↻ Reset"}
                </button>
                <button
                  type="button"
                  onClick={cycleNextGame}
                  className="rounded-full border accent-surface px-2.5 py-1 text-[11px] font-semibold hover:opacity-90 transition-opacity cursor-pointer"
                >
                  {isHe ? "⇄ החלף משחק" : "⇄ Next Game"}
                </button>
                <button
                  type="button"
                  onClick={() => onSelectGame("none")}
                  className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-zinc-300 hover:bg-red-500/20 hover:border-red-400/40 hover:text-red-200 transition-colors cursor-pointer"
                >
                  {isHe ? "✕ חזור לאתר" : "✕ Exit"}
                </button>
              </div>
            </div>

            {/* ROGUELIKE UPGRADE DRAFT OVERLAY (Pick 1 of 3 Neon Cards between waves!) */}
            {activeGame === "defender" && stats.draftChoices && stats.draftChoices.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 14, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                className="mt-4 rounded-3xl border accent-surface bg-zinc-950/96 p-5 shadow-2xl backdrop-blur-md"
              >
                <div className="text-center mb-4">
                  <div className="font-mono text-[11px] uppercase tracking-widest accent-text">
                    {isHe ? `גל ${stats.wave} הושלם!` : `Wave ${stats.wave} Cleared!`}
                  </div>
                  <h3 className="mt-1 text-lg font-extrabold text-white">
                    {isHe ? "בחר שיפור לנשק שלך" : "Choose a Roguelike Upgrade"}
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {stats.draftChoices.map((up) => (
                    <button
                      key={up.id}
                      type="button"
                      onClick={() => pickUpgrade(up.id)}
                      className="group flex flex-col items-center text-center gap-2 rounded-2xl border border-white/12 bg-white/[0.04] p-4 transition-all hover:scale-[1.03] accent-hover-border hover:bg-white/[0.09] cursor-pointer"
                    >
                      <span className="text-3xl">{up.icon}</span>
                      <span className="text-sm font-bold text-white">
                        {isHe ? up.titleHe : up.titleEn}
                      </span>
                      <span className="text-xs text-zinc-400 leading-snug">
                        {isHe ? up.descHe : up.descEn}
                      </span>
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Game Over Summary */}
            {stats.finished && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-3 rounded-2xl border border-amber-400/35 bg-zinc-950/95 px-5 py-4 text-center shadow-2xl backdrop-blur-md"
              >
                <div className="text-base font-extrabold text-white">
                  {isHe
                    ? `🏆 ניקוד סופי: ${stats.score} · שיא אישי: ${stats.best}`
                    : `🏆 Final Score: ${stats.score} · Best: ${stats.best}`}
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={onRestart}
                    className="rounded-full bg-white px-4 py-1.5 text-xs font-bold text-black hover:bg-zinc-200 cursor-pointer"
                  >
                    {isHe ? "שחק שוב" : "Play Again"}
                  </button>
                  <button
                    type="button"
                    onClick={cycleNextGame}
                    className="rounded-full border accent-surface px-4 py-1.5 text-xs font-semibold cursor-pointer"
                  >
                    {isHe ? "נסה משחק אחר ⇄" : "Try Another Game ⇄"}
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectGame("none")}
                    className="rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs text-zinc-300 hover:text-white cursor-pointer"
                  >
                    {isHe ? "חזור לאתר" : "Back to Site"}
                  </button>
                </div>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* BOTTOM-LEFT ARCADE LAUNCHER (hidden during play) */}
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
                className="mb-3 w-[min(328px,calc(100vw-2rem))] rounded-2xl border border-white/14 bg-zinc-950/95 p-3 shadow-2xl backdrop-blur-md"
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-2.5">
                  <span className="text-xs font-bold text-white">
                    {isHe ? "🎮 ארקייד מסך מלא" : "🎮 Full-Screen Arcade"}
                  </span>
                </div>

                <div className="flex flex-col gap-1.5">
                  {visibleGames.map((g) => (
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
            whileHover={{ scale: 1.05, y: -2 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-label={isHe ? "פתח משחקים" : "Open Arcade"}
            style={{
              boxShadow: menuOpen
                ? "0 0 28px -4px var(--accent-glow, rgba(16,185,129,0.65)), 0 14px 32px rgba(0,0,0,0.85)"
                : "0 0 22px -6px var(--accent-glow, rgba(16,185,129,0.5)), 0 10px 28px rgba(0,0,0,0.8), inset 0 1px 0 rgba(255,255,255,0.22)",
            }}
            className={`group flex items-center gap-2.5 rounded-full border px-4 py-2.5 sm:px-5 sm:py-3 backdrop-blur-xl transition-all duration-200 cursor-pointer ${
              menuOpen
                ? "accent-surface bg-zinc-900/95 text-white"
                : "border-white/30 bg-zinc-900/92 text-white hover:border-white/55 hover:bg-zinc-800/95"
            }`}
          >
            <span className="text-base leading-none">🎮</span>
            <span className="text-xs sm:text-[13px] font-bold tracking-tight text-white">
              {isHe ? "משחקים" : "Arcade"}
            </span>
            <span className="hidden sm:inline rounded-full border border-white/20 bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-zinc-100">
              {visibleGames.length}
            </span>
          </motion.button>
        </div>
      )}
    </>
  );
}
