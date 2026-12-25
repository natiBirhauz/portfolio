"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  CanvasAIMode,
  CanvasDensity,
  CanvasEffects,
  CanvasPalette,
} from "./LowPolyCanvas";
import { PALETTE_LIST, PALETTE_THEMES } from "../lib/themePalettes";
import { useLang } from "../context/LangContext";
import {
  CanvasTelemetrySnapshot,
  getCanvasTelemetry,
  subscribeCanvasTelemetry,
} from "../lib/canvasTelemetry";

interface Props {
  activeMode: CanvasAIMode;
  onModeChange: (mode: CanvasAIMode) => void;
  palette: CanvasPalette;
  onPaletteChange: (palette: CanvasPalette) => void;
  dynamicColors: boolean;
  onToggleDynamicColors: () => void;
  density: CanvasDensity;
  onDensityChange: (density: CanvasDensity) => void;
  effects: CanvasEffects;
  onToggleEffect: (effectKey: keyof CanvasEffects) => void;
  wireframeMode: boolean;
  onToggleWireframe: () => void;
  show3DRain: boolean;
  onToggle3DRain: () => void;
  paused: boolean;
  onTogglePaused: () => void;
  onReset: () => void;
  autoEcoNotice?: boolean;
}

const MODES: { id: CanvasAIMode; labelEn: string; labelHe: string; icon: string }[] = [
  { id: "core", labelEn: "Low-Poly", labelHe: "משולשים", icon: "◆" },
  { id: "hexagons", labelEn: "Honeycomb", labelHe: "חלת דבש", icon: "⬡" },
  { id: "shards", labelEn: "Crystals", labelHe: "קריסטלים", icon: "◇" },
  { id: "neural", labelEn: "Neural", labelHe: "נוירונים", icon: "✦" },
  { id: "quantum", labelEn: "Waves", labelHe: "גלים", icon: "≈" },
  { id: "vortex", labelEn: "Vortex", labelHe: "ספירלה", icon: "◎" },
];

const FX_ITEMS: { key: keyof CanvasEffects; labelEn: string; labelHe: string }[] = [
  { key: "glow", labelEn: "Glow", labelHe: "זוהר" },
  { key: "motionSmear", labelEn: "Trails", labelHe: "שובל" },
  { key: "pulse", labelEn: "Pulse", labelHe: "פעימה" },
  { key: "pixelate", labelEn: "Pixel", labelHe: "פיקסל" },
];

const DENSITIES: { id: CanvasDensity; labelEn: string; labelHe: string }[] = [
  { id: "low", labelEn: "Eco (Fast)", labelHe: "חסכוני (מהיר)" },
  { id: "medium", labelEn: "Balanced", labelHe: "מאוזן" },
  { id: "high", labelEn: "High", labelHe: "גבוה" },
];

export default function CanvasAIDock({
  activeMode,
  onModeChange,
  palette,
  onPaletteChange,
  dynamicColors,
  onToggleDynamicColors,
  density,
  onDensityChange,
  effects,
  onToggleEffect,
  wireframeMode,
  onToggleWireframe,
  show3DRain,
  onToggle3DRain,
  paused,
  onTogglePaused,
  onReset,
  autoEcoNotice = false,
}: Props) {
  const { lang } = useLang();
  const isHe = lang === "he";
  const [isOpen, setIsOpen] = useState(false);
  const [telemetry, setTelemetry] = useState<CanvasTelemetrySnapshot>(() => getCanvasTelemetry());
  const dockRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    return subscribeCanvasTelemetry(setTelemetry);
  }, [isOpen]);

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
            className="mb-3 w-[min(378px,calc(100vw-2rem))] rounded-2xl border border-white/12 bg-zinc-950/94 p-4 shadow-2xl backdrop-blur-md"
            style={{
              boxShadow: "0 24px 60px -15px rgba(0,0,0,0.85), inset 0 1px 0 rgba(255,255,255,0.08)",
            }}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full accent-dot" />
                <span className="font-mono text-xs font-semibold tracking-wide text-zinc-100">
                  {isHe ? "סטודיו רקע" : "Canvas Studio"}
                </span>
                <span className="font-mono text-[10px] text-zinc-500">
                  {telemetry.polygonCount} {isHe ? "פוליגונים" : "polys"}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onTogglePaused}
                  title={
                    paused
                      ? isHe
                        ? "הפעל תנועה"
                        : "Resume motion"
                      : isHe
                      ? "השהה תנועה"
                      : "Pause motion"
                  }
                  className={`rounded-full border px-2.5 py-1 font-mono text-[10px] transition-colors cursor-pointer ${
                    paused
                      ? "border-amber-400/40 bg-amber-500/15 text-amber-300"
                      : "border-white/10 bg-white/5 text-zinc-300 hover:border-white/25 hover:text-white"
                  }`}
                >
                  {paused ? (isHe ? "▶ הפעל" : "▶ Play") : isHe ? "⏸ השהה" : "⏸ Pause"}
                </button>
                <button
                  type="button"
                  onClick={onReset}
                  title={isHe ? "איפוס לברירת מחדל" : "Reset defaults"}
                  className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 font-mono text-[10px] text-zinc-400 transition-colors hover:border-white/25 hover:text-white cursor-pointer"
                >
                  {isHe ? "איפוס" : "Reset"}
                </button>
              </div>
            </div>

            {autoEcoNotice && (
              <div className="mt-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 font-mono text-[10px] text-amber-200">
                {isHe
                  ? "⚡ עברנו אוטומטית למצב חסכוני לשמירה על ביצועים חלקים."
                  : "⚡ Auto-switched to Eco mode to keep animations smooth."}
              </div>
            )}

            {/* 1. Shapes — 6 modes, zero inner scrolling */}
            <div className="mt-3">
              <div className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                {isHe ? "צורה" : "Geometry"}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {MODES.map((m) => {
                  const active = activeMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onModeChange(m.id)}
                      className={`flex items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-xs font-medium transition-all cursor-pointer ${
                        active
                          ? "accent-surface shadow-sm"
                          : "border-white/8 bg-white/[0.03] text-zinc-400 hover:border-white/20 hover:text-zinc-100"
                      }`}
                    >
                      <span className="text-xs opacity-90">{m.icon}</span>
                      <span className="truncate">{isHe ? m.labelHe : m.labelEn}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Color Palettes + Dynamic Live Color Flow Toggle */}
            <div className="mt-3 border-t border-white/8 pt-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                  {isHe ? "סט צבעים" : "Color Palette"}
                </span>
                <button
                  type="button"
                  onClick={onToggleDynamicColors}
                  className={`flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold transition-all cursor-pointer ${
                    dynamicColors
                      ? "accent-surface shadow-sm"
                      : "border-white/12 bg-white/[0.04] text-zinc-400 hover:border-white/25 hover:text-zinc-100"
                  }`}
                >
                  <span>🌈</span>
                  <span>{isHe ? "מעבר צבעים דינאמי" : "Dynamic Flow"}</span>
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {PALETTE_LIST.map((p) => {
                  const active = !dynamicColors && palette === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onPaletteChange(p.id)}
                      className={`flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-start text-xs transition-all cursor-pointer ${
                        active
                          ? `border-white/30 bg-white/10 text-white font-semibold ring-1 ${p.ringClass}`
                          : "border-white/8 bg-white/[0.02] text-zinc-400 hover:border-white/20 hover:text-zinc-200"
                      }`}
                    >
                      <span
                        className={`h-3 w-3 shrink-0 rounded-full bg-gradient-to-tr ${p.swatchClass} shadow-sm`}
                      />
                      <span className="truncate">{isHe ? p.labelHe : p.labelEn}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Fast Visual FX */}
            <div className="mt-3 border-t border-white/8 pt-3">
              <div className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-zinc-400">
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
                      className={`rounded-lg border px-2.5 py-1 text-xs transition-all cursor-pointer ${
                        on
                          ? "accent-surface font-medium"
                          : "border-white/10 bg-white/[0.03] text-zinc-400 hover:border-white/20 hover:text-zinc-200"
                      }`}
                    >
                      {isHe ? fx.labelHe : fx.labelEn}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={onToggleWireframe}
                  className={`rounded-lg border px-2.5 py-1 text-xs transition-all cursor-pointer ${
                    wireframeMode
                      ? "border-cyan-400/60 bg-cyan-500/20 text-cyan-200 font-medium"
                      : "border-white/10 bg-white/[0.03] text-zinc-400 hover:border-white/20 hover:text-zinc-200"
                  }`}
                >
                  {isHe ? "רשת" : "Wireframe"}
                </button>
                <button
                  type="button"
                  onClick={onToggle3DRain}
                  className={`rounded-lg border px-2.5 py-1 text-xs transition-all cursor-pointer ${
                    show3DRain
                      ? "border-violet-400/60 bg-violet-500/20 text-violet-200 font-medium"
                      : "border-white/10 bg-white/[0.03] text-zinc-400 hover:border-white/20 hover:text-zinc-200"
                  }`}
                >
                  {isHe ? "גשם 3D" : "3D Rain"}
                </button>
              </div>
            </div>

            {/* 4. Quality / Performance */}
            <div className="mt-3 border-t border-white/8 pt-3">
              <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                <span>{isHe ? "איכות וביצועים" : "Quality & Performance"}</span>
                <span className="accent-text font-semibold">
                  {density === "low" ? "ECO" : density === "medium" ? "BALANCED" : "HIGH"}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/10 bg-black/50 p-1">
                {DENSITIES.map((d) => {
                  const selected = density === d.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => onDensityChange(d.id)}
                      className={`rounded-lg py-1.5 text-center font-mono text-[11px] transition-all cursor-pointer ${
                        selected
                          ? "accent-chip-active font-bold shadow-sm"
                          : "text-zinc-400 hover:text-white"
                      }`}
                    >
                      {isHe ? d.labelHe : d.labelEn}
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Compact Trigger Pill */}
      <motion.button
        type="button"
        dir={isHe ? "rtl" : "ltr"}
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label={isHe ? "פתח הגדרות רקע" : "Toggle background studio"}
        className={`group flex items-center gap-2 rounded-full border px-3.5 py-2 shadow-xl backdrop-blur-md transition-all duration-200 cursor-pointer ${
          isOpen
            ? "accent-surface bg-zinc-900/95 text-white"
            : "border-white/15 bg-zinc-950/88 text-zinc-200 accent-hover-border hover:text-white"
        }`}
      >
        <span
          className={`h-2.5 w-2.5 rounded-full ${
            dynamicColors
              ? "bg-gradient-to-tr from-emerald-400 via-cyan-400 to-violet-500 animate-spin"
              : `bg-gradient-to-tr ${activePaletteObj.swatchClass}`
          }`}
          style={dynamicColors ? { animationDuration: "4s" } : undefined}
        />
        <span className="font-mono text-xs font-medium tracking-tight">
          {isHe ? "רקע" : "Canvas"}
        </span>
        <span className="hidden sm:inline rounded-full border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-[10px] text-zinc-400 group-hover:text-zinc-200">
          {dynamicColors
            ? isHe
              ? "דינאמי"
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
