"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  CanvasAIMode,
  CanvasDensity,
  CanvasEffects,
  CanvasPalette,
  ClickFxMode,
  RainAmount,
  RainConfig,
  RainShapeKind,
  RainSize,
  RainStyle,
} from "./LowPolyCanvas";
import { PALETTE_LIST, PALETTE_THEMES } from "../lib/themePalettes";
import { useLang } from "../context/LangContext";

type StudioTab = "bg" | "rain" | "fx";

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
  rainConfig: RainConfig;
  onRainChange: (next: Partial<RainConfig>) => void;
  clickFx: ClickFxMode;
  onClickFxChange: (fx: ClickFxMode) => void;
  paused: boolean;
  onTogglePaused: () => void;
  onReset: () => void;
  autoEcoNotice?: boolean;
}

const MODES: {
  id: CanvasAIMode;
  labelEn: string;
  labelHe: string;
  subEn: string;
  subHe: string;
  icon: React.ReactNode;
}[] = [
  {
    id: "core",
    labelEn: "Low-Poly",
    labelHe: "משולשים",
    subEn: "Faceted mesh",
    subHe: "רשת משולשים",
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
    subEn: "Glowing cells",
    subHe: "תאים זוהרים",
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
    subEn: "Floating shards",
    subHe: "שברי קריסטל",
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
    subEn: "Live AI pulses",
    subHe: "פולסים חיים",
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
    subEn: "Flowing ribbons",
    subHe: "גלים זורמים",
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
    subEn: "Spinning galaxy",
    subHe: "מערבולת חיה",
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
        <circle cx="12" cy="12" r="2.2" />
        <circle cx="12" cy="12" r="6" strokeDasharray="4 2" />
        <circle cx="12" cy="12" r="9.5" strokeDasharray="6 3" opacity="0.65" />
      </svg>
    ),
  },
];

const FX_ITEMS: { key: keyof CanvasEffects; labelEn: string; labelHe: string }[] = [
  { key: "glow", labelEn: "Neon Glow", labelHe: "זוהר ניאון" },
  { key: "motionSmear", labelEn: "Motion Trails", labelHe: "שובל תנועה" },
  { key: "pulse", labelEn: "Pulse", labelHe: "פעימה" },
  { key: "pixelate", labelEn: "Pixel", labelHe: "פיקסל" },
];

const DENSITIES: { id: CanvasDensity; labelEn: string; labelHe: string }[] = [
  { id: "low", labelEn: "Eco (Fast)", labelHe: "חסכוני (מהיר)" },
  { id: "medium", labelEn: "Balanced", labelHe: "מאוזן" },
  { id: "high", labelEn: "High", labelHe: "גבוה" },
];

const RAIN_AMOUNTS: { id: RainAmount; labelEn: string; labelHe: string }[] = [
  { id: "low", labelEn: "Few", labelHe: "מעט" },
  { id: "medium", labelEn: "Normal", labelHe: "רגיל" },
  { id: "high", labelEn: "Many", labelHe: "הרבה" },
];

const RAIN_SIZES: { id: RainSize; labelEn: string; labelHe: string }[] = [
  { id: "sm", labelEn: "Small", labelHe: "קטן" },
  { id: "md", labelEn: "Medium", labelHe: "בינוני" },
  { id: "lg", labelEn: "Large", labelHe: "גדול" },
];

const RAIN_SHAPES: { id: RainShapeKind; labelEn: string; labelHe: string }[] = [
  { id: "mix", labelEn: "Mix", labelHe: "מיקס" },
  { id: "tetra", labelEn: "Pyramids", labelHe: "פירמידות" },
  { id: "octa", labelEn: "Diamonds", labelHe: "יהלומים" },
  { id: "cube", labelEn: "Cubes", labelHe: "קוביות" },
];

const RAIN_STYLES: { id: RainStyle; labelEn: string; labelHe: string }[] = [
  { id: "filled", labelEn: "Translucent 3D", labelHe: "ממולא שקוף" },
  { id: "wireframe", labelEn: "Wireframe", labelHe: "קווי מתאר" },
];

const CLICK_FX_OPTS: { id: ClickFxMode; labelEn: string; labelHe: string }[] = [
  { id: "burst", labelEn: "Color Burst", labelHe: "ניצוצות וגל" },
  { id: "shockwave", labelEn: "Shockwave", labelHe: "גל הדף" },
  { id: "off", labelEn: "Off", labelHe: "כבוי" },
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
  rainConfig,
  onRainChange,
  clickFx,
  onClickFxChange,
  paused,
  onTogglePaused,
  onReset,
  autoEcoNotice = false,
}: Props) {
  const { lang } = useLang();
  const isHe = lang === "he";
  const [isOpen, setIsOpen] = useState(false);
  const [tab, setTab] = useState<StudioTab>("bg");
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

  const tabs: { id: StudioTab; labelEn: string; labelHe: string }[] = [
    { id: "bg", labelEn: "Background", labelHe: "רקע וצבעים" },
    { id: "rain", labelEn: "3D Shapes", labelHe: "צורות 3D" },
    { id: "fx", labelEn: "FX & Speed", labelHe: "אפקטים" },
  ];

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
            className="mb-3 w-[min(392px,calc(100vw-2rem))] rounded-2xl border border-white/14 bg-zinc-950/95 p-4 shadow-2xl backdrop-blur-md"
            style={{
              boxShadow: "0 24px 60px -15px rgba(0,0,0,0.88), inset 0 1px 0 rgba(255,255,255,0.08)",
            }}
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-3">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full accent-dot" />
                <span className="text-sm font-bold text-white">
                  {isHe ? "התאמת רקע" : "Background Studio"}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onTogglePaused}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    paused
                      ? "border-amber-400/50 bg-amber-500/15 text-amber-200"
                      : "border-white/12 bg-white/5 text-zinc-300 hover:border-white/25 hover:text-white"
                  }`}
                >
                  {paused ? (isHe ? "▶ הפעל" : "▶ Play") : isHe ? "⏸ השהה" : "⏸ Pause"}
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

            {/* Clean 3-Tab Navigation */}
            <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/10 bg-black/55 p-1 mb-3.5">
              {tabs.map((item) => {
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`rounded-lg py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                      active
                        ? "accent-chip-active shadow-sm"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    {isHe ? item.labelHe : item.labelEn}
                  </button>
                );
              })}
            </div>

            {autoEcoNotice && (
              <div className="mb-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
                {isHe
                  ? "⚡ עברנו אוטומטית למצב חסכוני כדי לשמור על תנועה חלקה."
                  : "⚡ Auto-switched to Eco mode to keep animations smooth."}
              </div>
            )}

            {/* TAB 1: BACKGROUND GEOMETRY + COLOR PALETTES */}
            {tab === "bg" && (
              <div className="space-y-3.5">
                <div>
                  <div className="mb-2 text-xs font-medium text-zinc-400">
                    {isHe ? "סגנון רקע" : "Visual Style"}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {MODES.map((m) => {
                      const active = activeMode === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => onModeChange(m.id)}
                          className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-start transition-all cursor-pointer ${
                            active
                              ? "accent-surface shadow-sm"
                              : "border-white/8 bg-white/[0.03] text-zinc-300 hover:border-white/22 hover:text-white"
                          }`}
                        >
                          <span className="shrink-0 opacity-90">{m.icon}</span>
                          <div className="min-w-0">
                            <div className="truncate text-xs font-semibold">
                              {isHe ? m.labelHe : m.labelEn}
                            </div>
                            <div className="truncate text-[10px] text-zinc-500">
                              {isHe ? m.subHe : m.subEn}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="border-t border-white/10 pt-3">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-zinc-400">
                      {isHe ? "סט צבעים" : "Color Palette"}
                    </span>
                    <button
                      type="button"
                      onClick={onToggleDynamicColors}
                      className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-all cursor-pointer ${
                        dynamicColors
                          ? "accent-surface shadow-sm"
                          : "border-white/12 bg-white/[0.04] text-zinc-400 hover:border-white/25 hover:text-white"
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
                          className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-start text-xs transition-all cursor-pointer ${
                            active
                              ? `border-white/35 bg-white/12 text-white font-semibold ring-1 ${p.ringClass}`
                              : "border-white/8 bg-white/[0.02] text-zinc-300 hover:border-white/20 hover:text-white"
                          }`}
                        >
                          <span
                            className={`h-3 w-3 shrink-0 rounded-full bg-gradient-to-tr ${p.swatchClass}`}
                          />
                          <span className="truncate">{isHe ? p.labelHe : p.labelEn}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: FALLING 3D POLYHEDRA CONTROLS */}
            {tab === "rain" && (
              <div className="space-y-3.5">
                <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5">
                  <div>
                    <div className="text-xs font-semibold text-white">
                      {isHe ? "צורות תלת-ממד נופלות" : "Falling 3D Shapes"}
                    </div>
                    <div className="text-[10px] text-zinc-400">
                      {isHe ? "לחץ על הרקע כדי להעיף ולסובב אותן!" : "Click background to blast & spin them!"}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRainChange({ enabled: !rainConfig.enabled })}
                    className={`rounded-full px-3 py-1 text-xs font-bold transition-all cursor-pointer ${
                      rainConfig.enabled
                        ? "accent-chip-active"
                        : "border border-white/15 bg-white/5 text-zinc-400"
                    }`}
                  >
                    {rainConfig.enabled ? (isHe ? "פעיל" : "ON") : isHe ? "כבוי" : "OFF"}
                  </button>
                </div>

                <div className={`space-y-3 transition-opacity ${rainConfig.enabled ? "opacity-100" : "opacity-45 pointer-events-none"}`}>
                  {/* Shape Type */}
                  <div>
                    <div className="mb-1.5 text-xs font-medium text-zinc-400">
                      {isHe ? "סוג צורה" : "Shape Type"}
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {RAIN_SHAPES.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => onRainChange({ shape: s.id })}
                          className={`rounded-xl border py-1.5 text-xs font-medium transition-all cursor-pointer ${
                            rainConfig.shape === s.id
                              ? "accent-surface font-semibold"
                              : "border-white/8 bg-white/[0.03] text-zinc-400 hover:text-white"
                          }`}
                        >
                          {isHe ? s.labelHe : s.labelEn}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Amount & Size */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <div className="mb-1.5 text-xs font-medium text-zinc-400">
                        {isHe ? "כמות" : "Amount"}
                      </div>
                      <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/10 bg-black/50 p-1">
                        {RAIN_AMOUNTS.map((a) => (
                          <button
                            key={a.id}
                            type="button"
                            onClick={() => onRainChange({ amount: a.id })}
                            className={`rounded-lg py-1 text-[11px] font-medium transition-all cursor-pointer ${
                              rainConfig.amount === a.id
                                ? "accent-chip-active font-bold"
                                : "text-zinc-400 hover:text-white"
                            }`}
                          >
                            {isHe ? a.labelHe : a.labelEn}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="mb-1.5 text-xs font-medium text-zinc-400">
                        {isHe ? "גודל" : "Size"}
                      </div>
                      <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/10 bg-black/50 p-1">
                        {RAIN_SIZES.map((sz) => (
                          <button
                            key={sz.id}
                            type="button"
                            onClick={() => onRainChange({ size: sz.id })}
                            className={`rounded-lg py-1 text-[11px] font-medium transition-all cursor-pointer ${
                              rainConfig.size === sz.id
                                ? "accent-chip-active font-bold"
                                : "text-zinc-400 hover:text-white"
                            }`}
                          >
                            {isHe ? sz.labelHe : sz.labelEn}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Fill Style */}
                  <div>
                    <div className="mb-1.5 text-xs font-medium text-zinc-400">
                      {isHe ? "מילוי וצביעה" : "Surface Style"}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {RAIN_STYLES.map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => onRainChange({ style: st.id })}
                          className={`rounded-xl border py-2 text-xs font-medium transition-all cursor-pointer ${
                            rainConfig.style === st.id
                              ? "accent-surface font-semibold"
                              : "border-white/8 bg-white/[0.03] text-zinc-400 hover:text-white"
                          }`}
                        >
                          {isHe ? st.labelHe : st.labelEn}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: EFFECTS, CLICK INTERACTION & PERFORMANCE */}
            {tab === "fx" && (
              <div className="space-y-3.5">
                <div>
                  <div className="mb-2 text-xs font-medium text-zinc-400">
                    {isHe ? "אפקטים ויזואליים" : "Visual Effects"}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {FX_ITEMS.map((fx) => {
                      const on = effects[fx.key];
                      return (
                        <button
                          key={fx.key}
                          type="button"
                          onClick={() => onToggleEffect(fx.key)}
                          className={`rounded-xl border px-3 py-1.5 text-xs transition-all cursor-pointer ${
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
                      className={`rounded-xl border px-3 py-1.5 text-xs transition-all cursor-pointer ${
                        wireframeMode
                          ? "border-cyan-400/60 bg-cyan-500/20 text-cyan-200 font-semibold"
                          : "border-white/10 bg-white/[0.03] text-zinc-300 hover:border-white/25 hover:text-white"
                      }`}
                    >
                      {isHe ? "מצב רשת (Wireframe)" : "Wireframe Only"}
                    </button>
                  </div>
                </div>

                {/* Click Interaction */}
                <div className="border-t border-white/10 pt-3">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-xs font-medium text-zinc-400">
                      {isHe ? "אפקט בלחיצה על הרקע" : "Background Click FX"}
                    </span>
                    <span className="text-[10px] text-zinc-500">
                      {isHe ? "לחיצה כפולה = פיצוץ חגיגי" : "Double-click = burst"}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/10 bg-black/50 p-1">
                    {CLICK_FX_OPTS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onClickFxChange(opt.id)}
                        className={`rounded-lg py-1.5 text-xs font-medium transition-all cursor-pointer ${
                          clickFx === opt.id
                            ? "accent-chip-active font-bold"
                            : "text-zinc-400 hover:text-white"
                        }`}
                      >
                        {isHe ? opt.labelHe : opt.labelEn}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Quality / Performance */}
                <div className="border-t border-white/10 pt-3">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-xs font-medium text-zinc-400">
                      {isHe ? "איכות וביצועים" : "Quality & Performance"}
                    </span>
                    <span className="font-mono text-[10px] accent-text font-semibold">
                      {density === "low" ? "ECO" : density === "medium" ? "BALANCED" : "HIGH"}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/10 bg-black/50 p-1">
                    {DENSITIES.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => onDensityChange(d.id)}
                        className={`rounded-lg py-1.5 text-center text-xs transition-all cursor-pointer ${
                          density === d.id
                            ? "accent-chip-active font-bold shadow-sm"
                            : "text-zinc-400 hover:text-white"
                        }`}
                      >
                        {isHe ? d.labelHe : d.labelEn}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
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
        className={`group flex items-center gap-2 rounded-full border px-4 py-2.5 shadow-xl backdrop-blur-md transition-all duration-200 cursor-pointer ${
          isOpen
            ? "accent-surface bg-zinc-900/95 text-white"
            : "border-white/15 bg-zinc-950/90 text-zinc-200 accent-hover-border hover:text-white"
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
        <span className="text-xs font-semibold tracking-tight">
          {isHe ? "עיצוב רקע" : "Canvas"}
        </span>
        <span className="hidden sm:inline rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-zinc-400 group-hover:text-zinc-200">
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
