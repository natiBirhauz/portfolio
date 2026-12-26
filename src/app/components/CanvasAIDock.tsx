"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CanvasAIMode, CanvasEffects, CanvasPalette } from "./LowPolyCanvas";
import { PALETTE_LIST, PALETTE_THEMES } from "../lib/themePalettes";
import { useLang } from "../context/LangContext";

interface Props {
  activeMode: CanvasAIMode;
  onModeChange: (mode: CanvasAIMode) => void;
  palette: CanvasPalette;
  onPaletteChange: (palette: CanvasPalette) => void;
  dynamicColors: boolean;
  onToggleDynamicColors: () => void;
  effects: CanvasEffects;
  onToggleEffect: (effectKey: keyof CanvasEffects) => void;
  wireframeMode: boolean;
  onToggleWireframe: () => void;
  paused: boolean;
  onTogglePaused: () => void;
  onReset: () => void;
  onSurprise: () => void;
}

const MODES: {
  id: CanvasAIMode;
  labelEn: string;
  labelHe: string;
  icon: React.ReactNode;
}[] = [
  {
    id: "core",
    labelEn: "Triangles",
    labelHe: "משולשים",
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
        <polygon points="12 3 21 19 3 19" />
        <line x1="12" y1="3" x2="12" y2="19" />
      </svg>
    ),
  },
  {
    id: "hexagons",
    labelEn: "Honeycomb",
    labelHe: "חלת דבש",
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
        <polygon points="12 2 20 7 20 17 12 22 4 17 4 7" />
        <polygon points="12 7 16 9.5 16 14.5 12 17 8 14.5 8 9.5" opacity="0.6" />
      </svg>
    ),
  },
  {
    id: "shards",
    labelEn: "Crystals",
    labelHe: "קריסטלים",
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
        <polygon points="10 3 15 11 5 12" />
        <polygon points="18 7 22 17 13 15" />
        <polygon points="8 15 14 21 3 20" />
      </svg>
    ),
  },
  {
    id: "neural",
    labelEn: "Neural Net",
    labelHe: "נוירונים",
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
        <circle cx="5" cy="7" r="2" />
        <circle cx="19" cy="6" r="2" />
        <circle cx="12" cy="18" r="2" />
        <line x1="6.8" y1="7" x2="17" y2="6.2" />
        <line x1="6" y1="8.7" x2="11" y2="16.3" />
        <line x1="18" y1="7.8" x2="13" y2="16.3" />
      </svg>
    ),
  },
  {
    id: "quantum",
    labelEn: "Waves",
    labelHe: "גלי אנרגיה",
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M2 8c3-4 6-4 9 0s6 4 11 0" />
        <path d="M2 14c3-4 6-4 9 0s6 4 11 0" opacity="0.7" />
        <path d="M2 19c3-3 6-3 9 0s6 3 11 0" opacity="0.45" />
      </svg>
    ),
  },
  {
    id: "vortex",
    labelEn: "Vortex",
    labelHe: "ספירלה",
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
        <circle cx="12" cy="12" r="2.2" />
        <circle cx="12" cy="12" r="6" strokeDasharray="4 2" />
        <circle cx="12" cy="12" r="9.5" strokeDasharray="6 3" opacity="0.65" />
      </svg>
    ),
  },
  {
    id: "matrix",
    labelEn: "Code Rain",
    labelHe: "גשם קוד",
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path strokeLinecap="round" d="M6 4v7m0 4v5M12 3v11m0 4v3M18 5v6m0 4v5" />
      </svg>
    ),
  },
  {
    id: "stars",
    labelEn: "Stars",
    labelHe: "כוכבים",
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M12 3l1.8 4.6L18.5 9l-4.7 1.4L12 15l-1.8-4.6L5.5 9l4.7-1.4L12 3z" />
        <circle cx="5" cy="18" r="1.2" fill="currentColor" />
        <circle cx="19" cy="17" r="1.2" fill="currentColor" />
      </svg>
    ),
  },
];

const FX_ITEMS: { key: keyof CanvasEffects; labelEn: string; labelHe: string }[] = [
  { key: "glow", labelEn: "Neon Glow", labelHe: "זוהר" },
  { key: "cursorTrail", labelEn: "Cursor Sparks", labelHe: "ניצוצות עכבר" },
  { key: "motionSmear", labelEn: "Trails", labelHe: "שובל" },
  { key: "pulse", labelEn: "Pulse", labelHe: "פעימה" },
  { key: "pixelate", labelEn: "Pixel", labelHe: "פיקסל" },
];

export default function CanvasAIDock({
  activeMode,
  onModeChange,
  palette,
  onPaletteChange,
  dynamicColors,
  onToggleDynamicColors,
  effects,
  onToggleEffect,
  wireframeMode,
  onToggleWireframe,
  paused,
  onTogglePaused,
  onReset,
  onSurprise,
}: Props) {
  const { lang } = useLang();
  const isHe = lang === "he";
  const [isOpen, setIsOpen] = useState(false);
  const dockRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (dockRef.current && !dockRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, [isOpen]);

  const activePaletteObj = PALETTE_THEMES[palette] ?? PALETTE_THEMES.emerald;
  const activeModeObj = MODES.find((m) => m.id === activeMode) ?? MODES[0];

  return (
    <div
      ref={dockRef}
      dir="ltr"
      className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-40 flex flex-col items-end"
    >
      <AnimatePresence>
        {isOpen && (
          <motion.div
            dir={isHe ? "rtl" : "ltr"}
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 380, damping: 28 }}
            className="mb-3 w-[min(372px,calc(100vw-2rem))] rounded-2xl border border-white/14 bg-zinc-950/95 p-4 shadow-2xl backdrop-blur-md"
            style={{
              boxShadow: "0 24px 60px -15px rgba(0,0,0,0.88), inset 0 1px 0 rgba(255,255,255,0.08)",
            }}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full accent-dot" />
                <span className="text-sm font-bold text-white">
                  {isHe ? "עיצוב רקע" : "Background"}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onSurprise}
                  title={isHe ? "הגרל שילוב מפתיע!" : "Roll a surprise theme!"}
                  className="rounded-full border accent-surface px-2.5 py-1 text-[11px] font-semibold transition-all hover:opacity-90 active:scale-95 cursor-pointer"
                >
                  {isHe ? "🎲 הפתע אותי" : "🎲 Surprise"}
                </button>
                <button
                  type="button"
                  onClick={onTogglePaused}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    paused
                      ? "border-amber-400/50 bg-amber-500/15 text-amber-200"
                      : "border-white/12 bg-white/5 text-zinc-300 hover:border-white/25 hover:text-white"
                  }`}
                >
                  {paused ? "▶" : "⏸"}
                </button>
                <button
                  type="button"
                  onClick={onReset}
                  className="rounded-full border border-white/12 bg-white/5 px-2.5 py-1 text-[11px] text-zinc-400 transition-colors hover:border-white/25 hover:text-white cursor-pointer"
                >
                  {isHe ? "איפוס" : "Reset"}
                </button>
              </div>
            </div>

            {/* 1. Background Styles */}
            <div className="mt-3">
              <div className="mb-2 text-xs font-medium text-zinc-400">
                {isHe ? "סגנון רקע" : "Style"}
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {MODES.map((m) => {
                  const active = activeMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onModeChange(m.id)}
                      className={`flex flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-center transition-all cursor-pointer ${
                        active
                          ? "accent-surface shadow-sm"
                          : "border-white/8 bg-white/[0.03] text-zinc-300 hover:border-white/22 hover:text-white"
                      }`}
                    >
                      <span className="opacity-90">{m.icon}</span>
                      <span className="text-[11px] font-semibold truncate w-full">
                        {isHe ? m.labelHe : m.labelEn}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Colors (7 palettes + Color Flow in clean balanced 4x2 grid!) */}
            <div className="mt-3.5 border-t border-white/10 pt-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-zinc-400">
                  {isHe ? "צבעים" : "Colors"}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {PALETTE_LIST.map((p) => {
                  const active = !dynamicColors && palette === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onPaletteChange(p.id)}
                      className={`flex items-center gap-1.5 rounded-xl border px-2 py-2 text-start text-[11px] transition-all cursor-pointer ${
                        active
                          ? `border-white/35 bg-white/12 text-white font-semibold ring-1 ${p.ringClass}`
                          : "border-white/8 bg-white/[0.02] text-zinc-300 hover:border-white/20 hover:text-white"
                      }`}
                    >
                      <span
                        className={`h-2.5 w-2.5 shrink-0 rounded-full bg-gradient-to-tr ${p.swatchClass}`}
                      />
                      <span className="truncate">{isHe ? p.labelHe : p.labelEn}</span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={onToggleDynamicColors}
                  className={`flex items-center justify-center gap-1 rounded-xl border px-2 py-2 text-[11px] font-semibold transition-all cursor-pointer ${
                    dynamicColors
                      ? "accent-surface shadow-sm"
                      : "border-white/10 bg-white/[0.04] text-zinc-300 hover:border-white/25 hover:text-white"
                  }`}
                >
                  <span>🌈</span>
                  <span className="truncate">{isHe ? "חי" : "Flow"}</span>
                </button>
              </div>
            </div>

            {/* 3. Integrated Visual Effects */}
            <div className="mt-3.5 border-t border-white/10 pt-3">
              <div className="mb-2 text-xs font-medium text-zinc-400">
                {isHe ? "אפקטים" : "Effects"}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {FX_ITEMS.map((fx) => {
                  const on = effects[fx.key];
                  return (
                    <button
                      key={fx.key}
                      type="button"
                      onClick={() => onToggleEffect(fx.key)}
                      className={`rounded-xl border px-2.5 py-1.5 text-xs transition-all cursor-pointer ${
                        on
                          ? "accent-surface font-semibold"
                          : "border-white/10 bg-white/[0.03] text-zinc-300 hover:border-white/25 hover:text-white"
                      }`}
                    >
                      {isHe ? fx.labelHe : fx.labelEn}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={onToggleWireframe}
                  className={`rounded-xl border px-2.5 py-1.5 text-xs transition-all cursor-pointer ${
                    wireframeMode
                      ? "border-cyan-400/60 bg-cyan-500/20 text-cyan-200 font-semibold"
                      : "border-white/10 bg-white/[0.03] text-zinc-300 hover:border-white/25 hover:text-white"
                  }`}
                >
                  {isHe ? "קווי רשת" : "Wireframe"}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Compact Floating Trigger */}
      <motion.button
        type="button"
        dir={isHe ? "rtl" : "ltr"}
        whileHover={{ scale: 1.05, y: -2 }}
        whileTap={{ scale: 0.96 }}
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label={isHe ? "פתח הגדרות רקע" : "Toggle background panel"}
        style={{
          boxShadow: isOpen
            ? "0 0 28px -4px var(--accent-glow, rgba(16,185,129,0.65)), 0 14px 32px rgba(0,0,0,0.85)"
            : "0 0 22px -6px var(--accent-glow, rgba(16,185,129,0.5)), 0 10px 28px rgba(0,0,0,0.8), inset 0 1px 0 rgba(255,255,255,0.22)",
        }}
        className={`group flex items-center gap-2.5 rounded-full border px-4 py-2.5 sm:px-5 sm:py-3 backdrop-blur-xl transition-all duration-200 cursor-pointer ${
          isOpen
            ? "accent-surface bg-zinc-900/95 text-white"
            : "border-white/30 bg-zinc-900/92 text-white hover:border-white/55 hover:bg-zinc-800/95"
        }`}
      >
        <span className="relative flex h-3 w-3 items-center justify-center">
          <span
            className={`absolute inline-flex h-full w-full rounded-full opacity-60 animate-ping ${
              dynamicColors
                ? "bg-gradient-to-tr from-emerald-400 via-sky-400 to-violet-500"
                : `bg-gradient-to-tr ${activePaletteObj.swatchClass}`
            }`}
            style={{ animationDuration: "2.8s" }}
          />
          <span
            className={`relative h-2.5 w-2.5 rounded-full ${
              dynamicColors
                ? "bg-gradient-to-tr from-emerald-400 via-sky-400 to-violet-500 animate-spin"
                : `bg-gradient-to-tr ${activePaletteObj.swatchClass}`
            }`}
            style={dynamicColors ? { animationDuration: "4s" } : undefined}
          />
        </span>
        <span className="text-xs sm:text-[13px] font-bold tracking-tight text-white">
          {isHe ? "עיצוב רקע" : "Background"}
        </span>
        <span className="hidden sm:inline rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-zinc-100">
          {dynamicColors
            ? isHe
              ? "חי"
              : "Flow"
            : isHe
            ? activeModeObj.labelHe
            : activeModeObj.labelEn}
        </span>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="13"
          height="13"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`transition-transform duration-200 ${
            isOpen ? "rotate-180 accent-text" : "text-zinc-400"
          }`}
        >
          <path d="m18 15-6-6-6 6" />
        </svg>
      </motion.button>
    </div>
  );
}
