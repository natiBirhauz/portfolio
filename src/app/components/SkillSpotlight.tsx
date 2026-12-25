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

const SKILLS = [
  {
    id: "skills",
    icon: "🧑‍💻",
    borderClass: "border-emerald-500/30",
    headerClass: "text-emerald-400",
    badgeBase:
      "bg-white/[0.04] border border-white/10 text-zinc-300 hover:border-emerald-500/40 hover:text-white",
    badgeActive: "bg-emerald-500 text-black font-semibold ring-2 ring-emerald-400/50",
    chevron: "text-emerald-400",
    items: [
      "Programmer",
      "QA",
      "Network Engineer",
      "Project Manager",
      "AI/ML Engineer",
      "Game Developer",
    ],
  },
  {
    id: "tools",
    icon: "🛠️",
    borderClass: "border-violet-500/30",
    headerClass: "text-violet-400",
    badgeBase:
      "bg-white/[0.04] border border-white/10 text-zinc-300 hover:border-violet-500/40 hover:text-white",
    badgeActive: "bg-violet-500 text-white font-semibold ring-2 ring-violet-400/50",
    chevron: "text-violet-400",
    items: [
      "TensorFlow",
      "PyTorch",
      "LangGraph",
      "RAG",
      "Wireshark",
      "RF Analyzer",
      "Jira",
      "Git",
      "Firebase",
      "Unity 3D",
      "Docker",
      "Vercel",
    ],
  },
  {
    id: "languages",
    icon: "💻",
    borderClass: "border-cyan-500/30",
    headerClass: "text-cyan-400",
    badgeBase:
      "bg-white/[0.04] border border-white/10 text-zinc-300 hover:border-cyan-500/40 hover:text-white",
    badgeActive: "bg-cyan-500 text-black font-semibold ring-2 ring-cyan-400/50",
    chevron: "text-cyan-400",
    items: [
      "Python",
      "TypeScript",
      "JavaScript",
      "CUDA",
      "C++",
      "C#",
      "C",
      "Java",
      "HTML",
      "CSS",
    ],
  },
] as const;

interface Props {
  onBadgeClick: (item: string) => void;
  activeFilter: string | null;
  skillLabels: Record<string, string>;
}

export default function SkillSpotlight({ onBadgeClick, activeFilter, skillLabels }: Props) {
  const { t } = useLang();
  const items = t.skillsSection.items;
  const n = items.length;

  const [progress, setProgress] = useState(0);
  const [mobileIdx, setMobileIdx] = useState(0);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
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

  const renderSkillDropdowns = () => (
    <div className="grid grid-cols-1 md:grid-cols-3 items-start gap-3 px-4 sm:px-6 max-w-5xl mx-auto w-full shrink-0">
      {SKILLS.map((skill) => {
        const isOpen = openDropdown === skill.id;
        return (
          <div
            key={skill.id}
            className={`rounded-2xl border ${skill.borderClass} overflow-hidden bg-zinc-950/85 backdrop-blur-md transition-all duration-300`}
            style={{
              boxShadow: isOpen
                ? "0 18px 36px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.08)"
                : "0 4px 16px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.04)",
            }}
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setOpenDropdown((prev) => (prev === skill.id ? null : skill.id));
              }}
              className="w-full flex items-center justify-between px-4 py-3 cursor-pointer focus:outline-none"
              aria-expanded={isOpen}
            >
              <div className="flex items-center gap-2">
                <span className="text-lg">{skill.icon}</span>
                <h3 className={`font-mono text-sm font-semibold tracking-tight ${skill.headerClass}`}>
                  {skillLabels[skill.id]}
                </h3>
              </div>
              <motion.svg
                animate={{ rotate: isOpen ? 180 : 0 }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
                className={`w-4 h-4 ${skill.chevron}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2.5}
                  d="M19 9l-7 7-7-7"
                />
              </motion.svg>
            </button>

            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  key="dropdown"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden border-t border-white/8 bg-black/35"
                >
                  <div className="flex flex-wrap gap-1.5 p-3.5">
                    {skill.items.map((item) => (
                      <motion.button
                        key={item}
                        type="button"
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          onBadgeClick(item);
                        }}
                        className={`px-2.5 py-1 rounded-full text-xs font-mono transition-colors duration-150 cursor-pointer select-none ${
                          activeFilter === item ? skill.badgeActive : skill.badgeBase
                        }`}
                      >
                        {item}
                      </motion.button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );

  // Mobile layout: clean, direct card carousel (no 5-screen sticky scroll trap!)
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
          <p className="font-mono text-xs tracking-widest text-emerald-400 uppercase mb-2">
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

          {/* Controls */}
          <div className="mt-4 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setMobileIdx((i) => (i - 1 + n) % n)}
              className="rounded-full border border-white/12 bg-zinc-950/80 px-3.5 py-1.5 font-mono text-xs text-zinc-300 active:scale-95 cursor-pointer"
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
              className="rounded-full border border-white/12 bg-zinc-950/80 px-3.5 py-1.5 font-mono text-xs text-zinc-300 active:scale-95 cursor-pointer"
            >
              {t.skillsSection.next}
            </button>
          </div>
        </div>

        {renderSkillDropdowns()}
      </section>
    );
  }

  // Desktop layout: silky RAF-throttled scroll spotlight (snappy 310vh height)
  return (
    <section
      id="skills-section"
      ref={sectionRef}
      className="relative z-10 canvas-section-divider pt-16"
      style={{ minHeight: "310vh" }}
    >
      <span className="canvas-crosshair -top-[6px] left-8" />
      <span className="canvas-crosshair -top-[6px] right-8" />

      <div className="sticky top-0 h-screen flex flex-col justify-center gap-6 overflow-visible z-20">
        <div className="text-center px-8 shrink-0">
          <p className="font-mono text-xs tracking-widest text-emerald-400 uppercase mb-2">
            {t.skillsSection.eyebrow}
          </p>
          <h2 className="text-4xl md:text-5xl font-extrabold tracking-tighter text-white mb-2">
            {t.skillsSection.heading}
          </h2>
          <p className="text-sm md:text-base text-zinc-400 max-w-xl mx-auto font-normal">
            {t.skillsSection.intro}
          </p>
        </div>

        {/* Horizontal Carousel */}
        <div className="relative w-full shrink-0" style={{ height: 290 }}>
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

        {/* Clickable Progress Dots */}
        <div className="flex justify-center gap-2.5 shrink-0">
          {items.map((_, i) => {
            const active = i === activeIdx;
            const c = CARD_COLORS[i % CARD_COLORS.length];
            return (
              <button
                key={i}
                type="button"
                aria-label={`Jump to skill card ${i + 1}`}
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

        {renderSkillDropdowns()}
      </div>
    </section>
  );
}
