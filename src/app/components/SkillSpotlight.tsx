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

type SkillTabId = "ai" | "fullstack" | "core";

const SKILL_GROUPS: Record<SkillTabId, readonly string[]> = {
  ai: [
    "AI/ML Engineer",
    "LangGraph",
    "RAG",
    "LLMs",
    "PyTorch",
    "TensorFlow",
    "CUDA",
    "AI Search",
  ],
  fullstack: [
    "Programmer",
    "Next.js",
    "React",
    "FastAPI",
    "Vercel",
    "Firebase",
    "Docker",
    "Git",
    "Unity 3D",
    "Game Developer",
  ],
  core: [
    "Python",
    "TypeScript",
    "JavaScript",
    "C++",
    "C#",
    "C",
    "Java",
    "HTML",
    "CSS",
    "Network Engineer",
    "Wireshark",
    "Cisco / Juniper",
  ],
};

interface Props {
  onBadgeClick: (item: string) => void;
  activeFilter: string | null;
}

export default function SkillSpotlight({ onBadgeClick, activeFilter }: Props) {
  const { t } = useLang();
  const items = t.skillsSection.items;
  const n = items.length;

  const [progress, setProgress] = useState(0);
  const [mobileIdx, setMobileIdx] = useState(0);
  const [activeSkillTab, setActiveSkillTab] = useState<SkillTabId>("ai");
  const [isMobile, setIsMobile] = useState(false);
  const sectionRef = useRef<HTMLDivElement>(null);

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

  const scrollToCard = (targetIdx: number) => {
    if (isMobile) {
      setMobileIdx(targetIdx);
      return;
    }
    const el = sectionRef.current;
    if (!el || n <= 1) return;
    const sectionTop = el.getBoundingClientRect().top + window.scrollY;
    const scrollable = el.offsetHeight - window.innerHeight;
    const targetY = sectionTop + (targetIdx / (n - 1)) * scrollable;
    window.scrollTo({ top: targetY, behavior: "smooth" });
  };

  // Clean, immediately-visible 3-Tab Skills Panel (zero hidden dropdown friction!)
  const renderSkillsPanel = () => {
    const tabList: { id: SkillTabId; label: string }[] = [
      { id: "ai", label: t.skillsSection.tabs.ai },
      { id: "fullstack", label: t.skillsSection.tabs.fullstack },
      { id: "core", label: t.skillsSection.tabs.core },
    ];

    return (
      <div className="max-w-4xl mx-auto w-full px-4 sm:px-6 shrink-0">
        <div className="rounded-2xl border border-white/12 bg-zinc-950/86 p-4 sm:p-5 backdrop-blur-md shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3.5">
            <div className="flex flex-wrap gap-1.5">
              {tabList.map((tab) => {
                const selected = activeSkillTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveSkillTab(tab.id)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                      selected
                        ? "accent-chip-active shadow-sm"
                        : "border border-white/10 bg-white/[0.03] text-zinc-400 hover:border-white/25 hover:text-white"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
            <span className="text-[11px] text-zinc-500">{t.skillsSection.filterHint}</span>
          </div>

          <div className="mt-3.5 flex flex-wrap gap-2">
            {SKILL_GROUPS[activeSkillTab].map((item) => {
              const isSelected = activeFilter === item;
              return (
                <motion.button
                  key={item}
                  type="button"
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => onBadgeClick(item)}
                  className={`rounded-full px-3 py-1.5 font-mono text-xs transition-all cursor-pointer select-none ${
                    isSelected
                      ? "accent-chip-active font-bold shadow-sm"
                      : "border border-white/12 bg-white/[0.04] text-zinc-200 accent-hover-border hover:text-white"
                  }`}
                >
                  {item}
                </motion.button>
              );
            })}
          </div>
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

        <div className="max-w-lg mx-auto mb-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={mobileIdx}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22 }}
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

          <div className="mt-4 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setMobileIdx((i) => (i - 1 + n) % n)}
              className="rounded-full border border-white/12 bg-zinc-950/80 px-3.5 py-1.5 text-xs text-zinc-300 active:scale-95 cursor-pointer"
            >
              {t.skillsSection.prev}
            </button>

            <div className="flex items-center gap-2">
              {items.map((_, i) => {
                const active = i === mobileIdx;
                const c = CARD_COLORS[i % CARD_COLORS.length];
                return (
                  <button
                    key={i}
                    type="button"
                    aria-label={`Card ${i + 1}`}
                    onClick={() => setMobileIdx(i)}
                    className="h-2 rounded-full transition-all cursor-pointer"
                    style={{
                      width: active ? 24 : 8,
                      background: active
                        ? `linear-gradient(90deg, ${c.from}, ${c.to})`
                        : "rgba(255,255,255,0.22)",
                    }}
                  />
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setMobileIdx((i) => (i + 1) % n)}
              className="rounded-full border border-white/12 bg-zinc-950/80 px-3.5 py-1.5 text-xs text-zinc-300 active:scale-95 cursor-pointer"
            >
              {t.skillsSection.next}
            </button>
          </div>
        </div>

        {renderSkillsPanel()}
      </section>
    );
  }

  return (
    <section
      id="skills-section"
      ref={sectionRef}
      className="relative z-10 canvas-section-divider pt-16"
      style={{ minHeight: "300vh" }}
    >
      <span className="canvas-crosshair -top-[6px] left-8" />
      <span className="canvas-crosshair -top-[6px] right-8" />

      <div className="sticky top-0 h-screen flex flex-col justify-center gap-6 overflow-visible z-20">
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

        <div className="relative w-full shrink-0" style={{ height: 270 }}>
          {items.map((item, i) => {
            const centerAt = n > 1 ? i / (n - 1) : 0;
            const dist = (progress - centerAt) * (n - 1);
            const tx = -dist * 38;
            const scale = Math.max(0.65, 1 - Math.abs(dist) * 0.16);
            const opacity = Math.max(0.22, 1 - Math.abs(dist) * 0.45);
            const zIndex = Math.round(100 - Math.abs(dist) * 25);
            const colors = CARD_COLORS[i % CARD_COLORS.length];
            const isCentered = Math.abs(dist) < 0.35;

            return (
              <div
                key={i}
                onClick={() => !isCentered && scrollToCard(i)}
                className={`absolute top-0 left-1/2 ${!isCentered ? "cursor-pointer" : ""}`}
                style={{
                  width: "min(560px, 84vw)",
                  transform: `translateX(calc(-50% + ${tx}vw)) scale(${scale})`,
                  opacity,
                  zIndex,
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
                  whileHover={isCentered ? { y: -3 } : {}}
                  transition={{ type: "spring", stiffness: 300, damping: 22 }}
                  className="relative rounded-3xl overflow-hidden border border-white/12 bg-zinc-950/88 backdrop-blur-md"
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
                  <div className="px-8 py-7 md:px-10 md:py-8">
                    <span
                      className="font-mono text-xs font-semibold tracking-widest uppercase mb-2 block"
                      style={{ color: colors.from }}
                    >
                      {String(i + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
                    </span>
                    <h3 className="text-2xl md:text-3xl font-bold mb-2.5 tracking-tight text-white">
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

        <div className="flex justify-center gap-2.5 shrink-0">
          {items.map((_, i) => {
            const active = i === activeIdx;
            const c = CARD_COLORS[i % CARD_COLORS.length];
            return (
              <button
                key={i}
                type="button"
                aria-label={`Jump to card ${i + 1}`}
                onClick={() => scrollToCard(i)}
                className="cursor-pointer py-1"
              >
                <motion.div
                  animate={{ width: active ? 28 : 8, opacity: active ? 1 : 0.35 }}
                  transition={{ type: "spring", stiffness: 400, damping: 25 }}
                  className="rounded-full h-[6px]"
                  style={{
                    background: active
                      ? `linear-gradient(90deg,${c.from},${c.to})`
                      : "rgba(255,255,255,0.25)",
                  }}
                />
              </button>
            );
          })}
        </div>

        {renderSkillsPanel()}
      </div>
    </section>
  );
}
