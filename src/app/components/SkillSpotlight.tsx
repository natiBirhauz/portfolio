"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLang } from "../context/LangContext";

const CARD_COLORS = [
  { from: "#10b981", to: "#14b8a6", glow: "rgba(16,185,129,0.22)" },
  { from: "#8b5cf6", to: "#3b82f6", glow: "rgba(139,92,246,0.22)" },
  { from: "#06b6d4", to: "#10b981", glow: "rgba(6,182,212,0.22)" },
  { from: "#f59e0b", to: "#ef4444", glow: "rgba(245,158,11,0.22)" },
];

export default function SkillSpotlight() {
  const { t } = useLang();
  const items = t.skillsSection.items;
  const n = items.length;

  const [progress, setProgress] = useState(0);
  const [mobileIdx, setMobileIdx] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffsetPx, setDragOffsetPx] = useState(0);

  const sectionRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ active: boolean; startX: number; moved: boolean; pointerId: number }>({
    active: false,
    startX: 0,
    moved: false,
    pointerId: -1,
  });

  useEffect(() => {
    let rafId = 0;

    const update = () => {
      rafId = 0;
      const el = sectionRef.current;
      if (!el || window.innerWidth < 768) return;
      const sectionTop = el.getBoundingClientRect().top + window.scrollY;
      const scrollable = el.offsetHeight - window.innerHeight;
      if (scrollable <= 0) return;
      const scrolled = window.scrollY - sectionTop;
      setProgress(Math.min(Math.max(scrolled / scrollable, 0), 1));
    };

    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(update);
    };

    const handleResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (!mobile) update();
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", handleResize, { passive: true });
    handleResize();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  const activeIdx = isMobile ? mobileIdx : Math.round(progress * (n - 1));

  const goToCard = (targetIdx: number) => {
    const clamped = Math.max(0, Math.min(n - 1, targetIdx));
    if (isMobile) {
      setMobileIdx(clamped);
      return;
    }
    const el = sectionRef.current;
    if (!el || n <= 1) return;
    const sectionTop = el.getBoundingClientRect().top + window.scrollY;
    const scrollable = el.offsetHeight - window.innerHeight;
    const targetY = sectionTop + (clamped / (n - 1)) * scrollable;
    window.scrollTo({ top: targetY, behavior: "smooth" });
  };

  // Mouse Drag & Touch Swipe Handlers
  const handleTrackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    if ((e.target as HTMLElement | null)?.closest("button, a")) return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      moved: false,
      pointerId: e.pointerId,
    };
    setIsDragging(true);
    setDragOffsetPx(0);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleTrackPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    if (Math.abs(dx) > 6) dragRef.current.moved = true;
    // Soft rubber-band limit at edges
    const clamped = Math.max(-220, Math.min(220, dx));
    setDragOffsetPx(clamped);
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    dragRef.current.active = false;
    setIsDragging(false);
    setDragOffsetPx(0);

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }

    // Threshold: 48px horizontal drag snaps cleanly to next / previous card
    if (Math.abs(dx) >= 48) {
      if (dx < 0) {
        // Dragged left -> bring card on the right to center
        if (isMobile) setMobileIdx((i) => (i + 1) % n);
        else goToCard(activeIdx + 1);
      } else {
        // Dragged right -> bring card on the left to center
        if (isMobile) setMobileIdx((i) => (i - 1 + n) % n);
        else goToCard(activeIdx - 1);
      }
    }
  };

  const renderNavPill = (wrapLoop = false) => {
    const canPrev = wrapLoop || activeIdx > 0;
    const canNext = wrapLoop || activeIdx < n - 1;
    const handlePrev = () =>
      wrapLoop ? setMobileIdx((i) => (i - 1 + n) % n) : goToCard(activeIdx - 1);
    const handleNext = () =>
      wrapLoop ? setMobileIdx((i) => (i + 1) % n) : goToCard(activeIdx + 1);

    return (
      <div className="flex justify-center shrink-0" dir="ltr">
        <div className="inline-flex items-center gap-3 rounded-full border border-white/10 bg-zinc-950/75 px-3 py-1.5 backdrop-blur-md shadow-lg">
          <button
            type="button"
            onClick={handlePrev}
            disabled={!canPrev}
            aria-label={t.skillsSection.prev}
            className={`flex h-6 w-6 items-center justify-center rounded-full transition-colors ${
              canPrev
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
                  onClick={() => goToCard(i)}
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
            onClick={handleNext}
            disabled={!canNext}
            aria-label={t.skillsSection.next}
            className={`flex h-6 w-6 items-center justify-center rounded-full transition-colors ${
              canNext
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
    );
  };

  if (isMobile) {
    const activeItem = items[mobileIdx];
    const activeColors = CARD_COLORS[mobileIdx % CARD_COLORS.length];

    return (
      <section
        id="skills-section"
        ref={sectionRef}
        className="relative z-10 canvas-section-divider py-20 px-4"
      >
        <span className="canvas-crosshair -top-[6px] left-4" />
        <span className="canvas-crosshair -top-[6px] right-4" />

        <div className="text-center px-2 mb-8">
          <p className="font-mono text-xs tracking-widest accent-text uppercase mb-2">
            {t.skillsSection.eyebrow}
          </p>
          <h2 className="text-3xl font-extrabold tracking-tighter text-white mb-2">
            {t.skillsSection.heading}
          </h2>
          <p className="text-sm text-zinc-400 max-w-md mx-auto">{t.skillsSection.intro}</p>
        </div>

        <div className="max-w-lg mx-auto">
          <div
            onPointerDown={handleTrackPointerDown}
            onPointerMove={handleTrackPointerMove}
            onPointerUp={finishDrag}
            onPointerCancel={finishDrag}
            className="touch-pan-y select-none cursor-grab active:cursor-grabbing"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={mobileIdx}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0, x: dragOffsetPx * 0.35 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: isDragging ? 0 : 0.22 }}
                className="relative rounded-2xl overflow-hidden border border-white/12 bg-zinc-950/88 backdrop-blur-md shadow-xl"
              >
                <div
                  className="h-[2px] w-full"
                  style={{
                    background: `linear-gradient(90deg, ${activeColors.from}, ${activeColors.to})`,
                  }}
                />
                <div className="p-6">
                  <span
                    className="font-mono text-xs font-semibold tracking-widest uppercase mb-2 block"
                    style={{ color: activeColors.from }}
                  >
                    {String(mobileIdx + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
                  </span>
                  <h3 className="text-xl font-bold mb-2.5 tracking-tight text-white">
                    {activeItem.title}
                  </h3>
                  <p className="text-sm text-zinc-300 leading-relaxed">{activeItem.body}</p>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="mt-5">{renderNavPill(true)}</div>
        </div>
      </section>
    );
  }

  return (
    <section
      id="skills-section"
      ref={sectionRef}
      className="relative z-10 canvas-section-divider pt-16"
      style={{ minHeight: "250vh" }}
    >
      <span className="canvas-crosshair -top-[6px] left-8" />
      <span className="canvas-crosshair -top-[6px] right-8" />

      <div className="sticky top-0 h-screen flex flex-col justify-center gap-7 overflow-visible z-20">
        <div className="text-center px-8 shrink-0">
          <p className="font-mono text-xs tracking-widest accent-text uppercase mb-2">
            {t.skillsSection.eyebrow}
          </p>
          <h2 className="text-4xl md:text-5xl font-extrabold tracking-tighter text-white mb-2">
            {t.skillsSection.heading}
          </h2>
          <p className="text-sm md:text-base text-zinc-400 max-w-xl mx-auto font-normal">
            {t.skillsSection.intro}
          </p>
        </div>

        {/* Draggable Desktop Carousel Track */}
        <div
          onPointerDown={handleTrackPointerDown}
          onPointerMove={handleTrackPointerMove}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
          className="relative w-full shrink-0 select-none touch-pan-y cursor-grab active:cursor-grabbing"
          style={{ height: 270 }}
        >
          {items.map((item, i) => {
            const centerAt = n > 1 ? i / (n - 1) : 0;
            const dist = (progress - centerAt) * (n - 1);
            const tx = -dist * 38;
            const scale = Math.max(0.68, 1 - Math.abs(dist) * 0.16);
            const opacity = Math.max(0.24, 1 - Math.abs(dist) * 0.44);
            const zIndex = Math.round(100 - Math.abs(dist) * 25);
            const colors = CARD_COLORS[i % CARD_COLORS.length];
            const isCentered = Math.abs(dist) < 0.35;
            const isLeftNeighbor = !isCentered && dist > 0.35 && dist < 1.5;
            const isRightNeighbor = !isCentered && dist < -0.35 && dist > -1.5;

            return (
              <div
                key={i}
                onClick={() => {
                  if (!dragRef.current.moved && !isCentered) goToCard(i);
                }}
                className={`group absolute top-0 left-1/2 ${!isCentered ? "cursor-pointer" : ""}`}
                style={{
                  width: "min(560px, 80vw)",
                  transform: `translateX(calc(-50% + ${tx}vw + ${dragOffsetPx}px)) scale(${scale})`,
                  opacity,
                  zIndex,
                  transition: isDragging ? "none" : "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
                  willChange: "transform, opacity",
                }}
              >
                {isCentered && (
                  <div
                    className="absolute inset-0 rounded-3xl pointer-events-none"
                    style={{
                      boxShadow: `0 0 60px 6px ${colors.glow}`,
                      opacity: Math.max(0, 1 - Math.abs(dist) * 2),
                    }}
                  />
                )}

                <motion.div
                  whileHover={isCentered && !isDragging ? { y: -3 } : !isDragging ? { scale: 1.02 } : {}}
                  transition={{ type: "spring", stiffness: 300, damping: 22 }}
                  className={`relative rounded-3xl overflow-hidden border bg-zinc-950/88 backdrop-blur-md transition-colors ${
                    isCentered
                      ? "border-white/14"
                      : "border-white/8 group-hover:border-white/25"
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
                    <div className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-zinc-400 opacity-50 transition-all group-hover:opacity-100 group-hover:text-white group-hover:-translate-x-0.5">
                      <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.8">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 18l-6-6 6-6" />
                      </svg>
                    </div>
                  )}
                  {isRightNeighbor && (
                    <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-zinc-400 opacity-50 transition-all group-hover:opacity-100 group-hover:text-white group-hover:translate-x-0.5">
                      <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.8">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 18l6-6-6-6" />
                      </svg>
                    </div>
                  )}

                  <div className="px-8 py-8 md:px-10 md:py-9">
                    <span
                      className="font-mono text-xs font-semibold tracking-widest uppercase mb-2 block"
                      style={{ color: colors.from }}
                    >
                      {String(i + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
                    </span>
                    <h3 className="text-2xl md:text-3xl font-bold mb-3 tracking-tight text-white">
                      {item.title}
                    </h3>
                    <p className="text-sm md:text-base text-zinc-300 leading-relaxed font-normal">
                      {item.body}
                    </p>
                  </div>
                </motion.div>
              </div>
            );
          })}
        </div>

        {/* Sleek Integrated Navigation Pill */}
        {renderNavPill(false)}
      </div>
    </section>
  );
}
