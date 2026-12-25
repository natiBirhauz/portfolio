"use client";

import { useEffect, useRef, useState } from "react";
import { motion, PanInfo } from "framer-motion";
import ScrambleText from "./ScrambleText";
import { useLang } from "../context/LangContext";

const CARD_COLORS = [
  { from: "#10b981", to: "#14b8a6", glow: "rgba(16,185,129,0.24)" },
  { from: "#8b5cf6", to: "#3b82f6", glow: "rgba(139,92,246,0.24)" },
  { from: "#06b6d4", to: "#10b981", glow: "rgba(6,182,212,0.24)" },
  { from: "#f59e0b", to: "#ef4444", glow: "rgba(245,158,11,0.24)" },
];

export default function SkillSpotlight() {
  const { t } = useLang();
  const items = t.skillsSection.items;
  const n = items.length;

  const [activeIdx, setActiveIdx] = useState(0);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [stepPx, setStepPx] = useState(470);
  const wasDraggedRef = useRef(false);

  useEffect(() => {
    const computeStep = () => {
      const vw = window.innerWidth;
      const cardW = Math.min(560, vw * 0.86);
      setStepPx(Math.round(cardW * (vw < 640 ? 0.92 : 0.82)));
    };
    computeStep();
    window.addEventListener("resize", computeStep, { passive: true });
    return () => window.removeEventListener("resize", computeStep);
  }, []);

  const goTo = (nextIdx: number) => {
    setActiveIdx(Math.max(0, Math.min(n - 1, nextIdx)));
  };

  const handlePanStart = () => {
    wasDraggedRef.current = false;
    setIsDragging(true);
  };

  const handlePan = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (Math.abs(info.offset.x) > 8) {
      wasDraggedRef.current = true;
    }
    let offset = info.offset.x;
    // Soft rubber-band resistance past first or last card
    if ((activeIdx === 0 && offset > 0) || (activeIdx === n - 1 && offset < 0)) {
      offset *= 0.3;
    }
    setDragOffset(Math.max(-stepPx * 0.9, Math.min(stepPx * 0.9, offset)));
  };

  const handlePanEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    setIsDragging(false);
    setDragOffset(0);

    const movedEnough = Math.abs(info.offset.x) >= 52;
    const flickedFast = Math.abs(info.velocity.x) >= 280 && Math.abs(info.offset.x) >= 18;

    if (movedEnough || flickedFast) {
      if (info.offset.x < 0 && activeIdx < n - 1) {
        setActiveIdx((i) => i + 1);
      } else if (info.offset.x > 0 && activeIdx > 0) {
        setActiveIdx((i) => i - 1);
      }
    }

    setTimeout(() => {
      wasDraggedRef.current = false;
    }, 60);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      goTo(activeIdx - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      goTo(activeIdx + 1);
    }
  };

  return (
    <section
      id="skills-section"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className="relative z-10 canvas-section-divider py-20 sm:py-28 overflow-x-clip focus:outline-none"
    >
      <span className="canvas-crosshair -top-[6px] left-4 sm:left-8" />
      <span className="canvas-crosshair -top-[6px] right-4 sm:right-8" />

      <div className="flex flex-col justify-center gap-8">
        <div className="text-center px-5 sm:px-8">
          <p className="font-mono text-xs tracking-widest accent-text uppercase mb-2">
            {t.skillsSection.eyebrow}
          </p>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tighter text-white mb-2.5">
            <ScrambleText text={t.skillsSection.heading} triggerOnView frames={18} />
          </h2>
          <p className="text-sm sm:text-base text-zinc-400 max-w-xl mx-auto font-normal">
            {t.skillsSection.intro}
          </p>
        </div>

        {/* Pure-Numeric Spring Draggable Carousel Track */}
        <motion.div
          onPanStart={handlePanStart}
          onPan={handlePan}
          onPanEnd={handlePanEnd}
          className="relative flex w-full items-center justify-center select-none touch-pan-y cursor-grab active:cursor-grabbing min-h-[298px] sm:min-h-[282px]"
        >
          {items.map((item, i) => {
            const diff = i - activeIdx;
            const absDiff = Math.abs(diff);
            if (absDiff > 2) return null;

            const colors = CARD_COLORS[i % CARD_COLORS.length];
            const isCentered = diff === 0;
            const isLeftNeighbor = diff === -1;
            const isRightNeighbor = diff === 1;

            const targetX = diff * stepPx + dragOffset;
            const scale = isCentered ? 1 : Math.max(0.76, 1 - absDiff * 0.14);
            const opacity = isCentered ? 1 : absDiff === 1 ? 0.52 : 0.16;
            const zIndex = 50 - absDiff * 10;

            return (
              <motion.div
                key={i}
                onClick={() => {
                  if (!wasDraggedRef.current && !isCentered) goTo(i);
                }}
                initial={false}
                animate={{
                  x: targetX,
                  scale,
                  opacity,
                }}
                transition={
                  isDragging
                    ? { type: "tween", duration: 0 }
                    : { type: "spring", stiffness: 280, damping: 28, mass: 0.85 }
                }
                className={`group absolute ${!isCentered ? "cursor-pointer" : ""}`}
                style={{
                  width: "min(560px, 86vw)",
                  zIndex,
                }}
              >
                {isCentered && (
                  <div
                    className="absolute inset-0 rounded-3xl pointer-events-none transition-opacity duration-300"
                    style={{ boxShadow: `0 0 65px 6px ${colors.glow}` }}
                  />
                )}

                <div
                  className={`relative rounded-3xl overflow-hidden border bg-zinc-950/88 backdrop-blur-md transition-colors duration-200 ${
                    isCentered
                      ? "border-white/16"
                      : "border-white/8 group-hover:border-white/28"
                  }`}
                  style={{
                    boxShadow: isCentered
                      ? "0 24px 55px -15px rgba(0,0,0,0.85), inset 0 1px 0 rgba(255,255,255,0.12)"
                      : "0 10px 25px rgba(0,0,0,0.45)",
                  }}
                >
                  <div
                    className="h-[2px] w-full"
                    style={{ background: `linear-gradient(90deg, ${colors.from}, ${colors.to})` }}
                  />

                  {isLeftNeighbor && (
                    <div className="pointer-events-none hidden sm:flex absolute inset-y-0 left-3 items-center text-zinc-400 opacity-50 transition-all group-hover:opacity-100 group-hover:text-white group-hover:-translate-x-0.5">
                      <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.8">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 18l-6-6 6-6" />
                      </svg>
                    </div>
                  )}
                  {isRightNeighbor && (
                    <div className="pointer-events-none hidden sm:flex absolute inset-y-0 right-3 items-center text-zinc-400 opacity-50 transition-all group-hover:opacity-100 group-hover:text-white group-hover:translate-x-0.5">
                      <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.8">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 18l6-6-6-6" />
                      </svg>
                    </div>
                  )}

                  <div className="px-6 py-7 sm:px-10 sm:py-9">
                    <span
                      className="font-mono text-xs font-semibold tracking-widest uppercase mb-2 block"
                      style={{ color: colors.from }}
                    >
                      {String(i + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
                    </span>
                    <h3 className="text-xl sm:text-3xl font-bold mb-2.5 tracking-tight text-white">
                      {item.title}
                    </h3>
                    <p className="text-sm sm:text-base text-zinc-300 leading-relaxed font-normal">
                      {item.body}
                    </p>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </motion.div>

        {/* Sleek Integrated Navigation Pill */}
        <div className="flex justify-center" dir="ltr">
          <div className="inline-flex items-center gap-3 rounded-full border border-white/10 bg-zinc-950/78 px-3 py-1.5 backdrop-blur-md shadow-lg">
            <button
              type="button"
              onClick={() => goTo(activeIdx - 1)}
              disabled={activeIdx <= 0}
              aria-label={t.skillsSection.prev}
              className={`flex h-6 w-6 items-center justify-center rounded-full transition-colors ${
                activeIdx > 0
                  ? "text-zinc-300 hover:bg-white/10 hover:text-white active:scale-90 cursor-pointer"
                  : "text-zinc-700 cursor-default"
              }`}
            >
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.4">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 18l-6-6 6-6" />
              </svg>
            </button>

            <div className="flex items-center gap-2">
              {items.map((_, i) => {
                const active = i === activeIdx;
                const c = CARD_COLORS[i % CARD_COLORS.length];
                return (
                  <button
                    key={i}
                    type="button"
                    aria-label={`Card ${i + 1}`}
                    onClick={() => goTo(i)}
                    className="cursor-pointer py-1"
                  >
                    <motion.div
                      animate={{ width: active ? 24 : 7, opacity: active ? 1 : 0.35 }}
                      transition={{ type: "spring", stiffness: 400, damping: 25 }}
                      className="rounded-full h-[5px]"
                      style={{
                        background: active
                          ? `linear-gradient(90deg, ${c.from}, ${c.to})`
                          : "rgba(255,255,255,0.28)",
                      }}
                    />
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => goTo(activeIdx + 1)}
              disabled={activeIdx >= n - 1}
              aria-label={t.skillsSection.next}
              className={`flex h-6 w-6 items-center justify-center rounded-full transition-colors ${
                activeIdx < n - 1
                  ? "text-zinc-300 hover:bg-white/10 hover:text-white active:scale-90 cursor-pointer"
                  : "text-zinc-700 cursor-default"
              }`}
            >
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.4">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 18l6-6-6-6" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
