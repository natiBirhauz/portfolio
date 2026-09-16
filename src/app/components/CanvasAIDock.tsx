"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CanvasAIMode, CanvasDensity, CanvasEffects, CanvasTelemetry } from "./LowPolyCanvas";
import { useLang } from "../context/LangContext";

interface Props {
  activeMode: CanvasAIMode;
  onModeChange: (mode: CanvasAIMode) => void;
  density: CanvasDensity;
  onDensityChange: (density: CanvasDensity) => void;
  effects: CanvasEffects;
  onToggleEffect: (effectKey: keyof CanvasEffects) => void;
  wireframeMode: boolean;
  onToggleWireframe: () => void;
  onReset: () => void;
  telemetry: CanvasTelemetry | null;
}

export default function CanvasAIDock({
  activeMode,
  onModeChange,
  density,
  onDensityChange,
  effects,
  onToggleEffect,
  wireframeMode,
  onToggleWireframe,
  onReset,
  telemetry,
}: Props) {
  const { lang } = useLang();
  const isHe = lang === "he";
  const [isOpen, setIsOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const showFeedback = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 2400);
  };

  const handleResetClick = () => {
    onReset();
    showFeedback(isHe ? "הקנבס אופס בהצלחה" : "Canvas reset to defaults");
  };

  const presets: { id: CanvasAIMode; labelEn: string; labelHe: string; icon: string; descEn: string; descHe: string }[] = [
    { id: "core", labelEn: "Tri-Facets", labelHe: "משולשי Facets", icon: "💎", descEn: "Low-poly 2D triangulated facets", descHe: "משטחי Low-Poly קלאסיים" },
    { id: "hexagons", labelEn: "Hex Honeycomb", labelHe: "חלת דבש", icon: "⬡", descEn: "Futuristic hexagonal cell grid", descHe: "רשת משושים עתידנית" },
    { id: "vortex", labelEn: "Spiral Vortex", labelHe: "מערבולת ספירלית", icon: "🌀", descEn: "Centrifugal rotating vortex", descHe: "ספירלה גרביטציונית מסתובבת" },
    { id: "shards", labelEn: "Crystal Shards", labelHe: "רסיסי קריסטל", icon: "🔮", descEn: "Sharp crystalline prism facets", descHe: "פריזמות חדות עם שבירת אור" },
    { id: "neural", labelEn: "Neural Nodes", labelHe: "צמתים נוירוניים", icon: "🧠", descEn: "Synaptic laser linkages", descHe: "רשת סינפטית עם קווי לייזר" },
    { id: "quantum", labelEn: "Fluid Waves", labelHe: "גלי קוונטום", icon: "🌊", descEn: "Liquid multi-frequency wave harmonics", descHe: "תנודות הרמוניות של גלים" },
    { id: "exploded", labelEn: "Zero-G Scatter", labelHe: "פיזור בחלל", icon: "✨", descEn: "Kinetic particle scatter physics", descHe: "פיזיקת חלקיקים ללא כבידה" },
  ];

  const effectList: { key: keyof CanvasEffects; labelEn: string; labelHe: string; icon: string }[] = [
    { key: "motionSmear", labelEn: "Motion Smear", labelHe: "מריחה ושובל", icon: "💫" },
    { key: "glow", labelEn: "Neon Glow", labelHe: "זוהר ניאון", icon: "🌟" },
    { key: "pixelate", labelEn: "Retro Pixel", labelHe: "פיקסול רטרו", icon: "👾" },
    { key: "glitch", labelEn: "Cyber Glitch", labelHe: "גליץ' סייבר", icon: "⚡" },
    { key: "pulse", labelEn: "Pulse Wave", labelHe: "גל פעימה", icon: "💓" },
  ];

  const densityOptions: { id: CanvasDensity; labelEn: string; labelHe: string }[] = [
    { id: "low", labelEn: "Low", labelHe: "מינימלית" },
    { id: "medium", labelEn: "Med", labelHe: "רגילה" },
    { id: "high", labelEn: "High", labelHe: "צפופה" },
    { id: "ultra", labelEn: "Ultra", labelHe: "אולטרה" },
  ];

  return (
    <div className={`fixed bottom-5 ${isHe ? "left-5" : "right-5"} z-40 flex flex-col ${isHe ? "items-start" : "items-end"}`} dir={isHe ? "rtl" : "ltr"}>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 15, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 15, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 350, damping: 26 }}
            className="mb-3 w-[340px] sm:w-[420px] max-h-[85vh] overflow-y-auto rounded-2xl border border-white/10 bg-[#0d0d12]/95 p-4 shadow-2xl backdrop-blur-2xl custom-scrollbar"
            style={{
              boxShadow: "0 25px 60px -15px rgba(0,0,0,0.85), inset 0 1px 0 rgba(255,255,255,0.1)",
            }}
          >
            {/* Header with Title & Reset Button */}
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <span className="font-mono text-xs font-semibold uppercase tracking-widest text-zinc-300">
                  {isHe ? "סטודיו Canvas AI" : "Canvas AI Studio"}
                </span>
              </div>
              <button
                onClick={handleResetClick}
                className="flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[10px] font-mono text-zinc-300 transition-all hover:border-red-400/40 hover:bg-red-500/10 hover:text-red-300 active:scale-95"
              >
                <span>🔄</span>
                <span>{isHe ? "איפוס קנבס" : "Reset Canvas"}</span>
              </button>
            </div>

            {/* Live Telemetry Bar */}
            {telemetry && (
              <div className="my-3 grid grid-cols-3 gap-1.5 rounded-xl border border-white/5 bg-white/[0.03] p-2 text-center font-mono text-[10px]">
                <div>
                  <div className="text-zinc-500 uppercase tracking-wider">{isHe ? "קודקודים" : "Verts"}</div>
                  <div className="font-semibold text-zinc-200">{telemetry.vertexCount}</div>
                </div>
                <div>
                  <div className="text-zinc-500 uppercase tracking-wider">{isHe ? "פוליגונים" : "Polys"}</div>
                  <div className="font-semibold text-zinc-200">{telemetry.polygonCount}</div>
                </div>
                <div>
                  <div className="text-zinc-500 uppercase tracking-wider">FPS</div>
                  <div className="font-semibold text-emerald-400">{telemetry.fps}</div>
                </div>
              </div>
            )}

            {/* Section 1: Geometric Shapes & Oscillations */}
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-zinc-400 mb-1">
                <span>{isHe ? "צורות גיאומטריות" : "Geometric Shapes"}</span>
                <button
                  onClick={onToggleWireframe}
                  className={`rounded-full border px-2 py-0.5 text-[9px] font-mono transition-colors ${
                    wireframeMode
                      ? "border-cyan-400 bg-cyan-500/20 text-cyan-300"
                      : "border-white/10 bg-white/5 text-zinc-400 hover:text-white"
                  }`}
                >
                  {isHe
                    ? wireframeMode ? "רשת: פועל" : "רשת: כבוי"
                    : wireframeMode ? "Wireframe: ON" : "Wireframe: OFF"}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5 max-h-[160px] overflow-y-auto pr-1">
                {presets.map((preset) => {
                  const active = activeMode === preset.id;
                  return (
                    <button
                      key={preset.id}
                      onClick={() => onModeChange(preset.id)}
                      className={`flex items-center gap-2 rounded-xl border p-2 text-left transition-all ${
                        active
                          ? "border-emerald-500/60 bg-emerald-500/15 text-emerald-300 shadow-sm"
                          : "border-white/5 bg-white/[0.02] text-zinc-400 hover:border-white/15 hover:bg-white/[0.05] hover:text-zinc-200"
                      }`}
                    >
                      <span className="text-base">{preset.icon}</span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-medium">{isHe ? preset.labelHe : preset.labelEn}</div>
                        <div className="truncate font-mono text-[9px] text-zinc-500">{isHe ? preset.descHe : preset.descEn}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Section 2: Visual Effects & Motion Animations */}
            <div className="mt-3.5 space-y-1.5 border-t border-white/10 pt-3">
              <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                {isHe ? "אפקטים ואנימציות תנועה" : "Motion FX & Shaders"}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {effectList.map((eff) => {
                  const isActive = effects[eff.key];
                  return (
                    <button
                      key={eff.key}
                      onClick={() => onToggleEffect(eff.key)}
                      className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition-all ${
                        isActive
                          ? "border-emerald-400/60 bg-emerald-500/20 text-emerald-200 font-medium shadow-sm"
                          : "border-white/10 bg-white/[0.03] text-zinc-400 hover:border-white/20 hover:text-zinc-200"
                      }`}
                    >
                      <span>{eff.icon}</span>
                      <span>{isHe ? eff.labelHe : eff.labelEn}</span>
                      <span className={`h-1.5 w-1.5 rounded-full ${isActive ? "bg-emerald-400" : "bg-zinc-600"}`} />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Section 3: Vertices / Polygons Density Control */}
            <div className="mt-3.5 space-y-1.5 border-t border-white/10 pt-3">
              <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                <span>{isHe ? "צפיפות פוליגונים (VERTS)" : "Polygon & Verts Density"}</span>
                <span className="text-emerald-400 font-semibold">{density.toUpperCase()}</span>
              </div>
              <div className="grid grid-cols-4 gap-1 rounded-xl border border-white/10 bg-black/40 p-1">
                {densityOptions.map((opt) => {
                  const isSelected = density === opt.id;
                  return (
                    <button
                      key={opt.id}
                      onClick={() => onDensityChange(opt.id)}
                      className={`rounded-lg py-1 text-center font-mono text-[11px] transition-all ${
                        isSelected
                          ? "bg-emerald-500 text-zinc-950 font-bold shadow-md"
                          : "text-zinc-400 hover:text-white"
                      }`}
                    >
                      {isHe ? opt.labelHe : opt.labelEn}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Feedback Message */}
            {feedback && (
              <motion.div
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-2.5 text-center font-mono text-[11px] text-emerald-400"
              >
                {feedback}
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Trigger Pill Button */}
      <motion.button
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.96 }}
        onClick={() => setIsOpen(!isOpen)}
        className={`group flex items-center gap-2.5 rounded-full border px-4 py-2.5 shadow-xl backdrop-blur-xl transition-all duration-200 ${
          isOpen
            ? "border-emerald-500/40 bg-zinc-900 text-white shadow-emerald-500/10"
            : "border-white/15 bg-zinc-950/80 text-zinc-300 hover:border-emerald-500/40 hover:text-white"
        }`}
        style={{
          boxShadow: "0 10px 30px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.1)",
        }}
      >
        <span className="flex h-2 w-2 rounded-full bg-emerald-400"></span>
        <span className="font-mono text-xs font-medium tracking-tight">
          {isHe ? "סטודיו Canvas" : "Canvas AI"}
        </span>
        <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-[10px] text-zinc-400 group-hover:text-emerald-300">
          {presets.find((p) => p.id === activeMode)?.[isHe ? "labelHe" : "labelEn"] || activeMode.toUpperCase()}
        </span>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`transition-transform duration-200 ${isOpen ? "rotate-180 text-emerald-400" : "text-zinc-400"}`}
        >
          <path d="m18 15-6-6-6 6" />
        </svg>
      </motion.button>
    </div>
  );
}
