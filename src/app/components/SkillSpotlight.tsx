"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLang } from "../context/LangContext";

/* ---------------------------------------------------- constants ---------------------------------------------------- */
const CARD_COLORS = [
  { from: "#10b981", to: "#14b8a6", glow: "rgba(16,185,129,0.3)" },
  { from: "#8b5cf6", to: "#3b82f6", glow: "rgba(139,92,246,0.3)" },
  { from: "#06b6d4", to: "#10b981", glow: "rgba(6,182,212,0.3)" },
  { from: "#f59e0b", to: "#ef4444", glow: "rgba(245,158,11,0.3)" },
];

const SKILLS = [
  {
    id: "skills",
    icon: "🧑‍💻",
    borderClass: "border-emerald-500/30",
    headerClass: "text-emerald-400",
    badgeBase: "bg-white/[0.04] border border-white/10 text-zinc-300 hover:border-emerald-500/40 hover:text-white",
    badgeActive: "bg-emerald-500 text-black font-semibold ring-2 ring-emerald-400/50",
    chevron: "text-emerald-400",
    items: ["Programmer", "QA", "Network Engineer", "Project Manager", "AI/ML Engineer", "Game Developer"],
  },
  {
    id: "tools",
    icon: "🛠️",
    borderClass: "border-violet-500/30",
    headerClass: "text-violet-400",
    badgeBase: "bg-white/[0.04] border border-white/10 text-zinc-300 hover:border-violet-500/40 hover:text-white",
    badgeActive: "bg-violet-500 text-white font-semibold ring-2 ring-violet-400/50",
    chevron: "text-violet-400",
    items: ["TensorFlow", "PyTorch", "LangGraph", "Wireshark", "RF Analyzer", "Jira", "Git", "Firebase", "Unity", "WordPress", "Photoshop", "Vercel"],
  },
  {
    id: "languages",
    icon: "💻",
    borderClass: "border-cyan-500/30",
    headerClass: "text-cyan-400",
    badgeBase: "bg-white/[0.04] border border-white/10 text-zinc-300 hover:border-cyan-500/40 hover:text-white",
    badgeActive: "bg-cyan-500 text-black font-semibold ring-2 ring-cyan-400/50",
    chevron: "text-cyan-400",
    items: ["CUDA", "Java", "C", "C++", "C#", "Python", "JavaScript", "TypeScript", "HTML", "CSS", "Android"],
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
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const sectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const update = () => {
      const el = sectionRef.current;
      if (!el) return;
      const sectionTop = el.getBoundingClientRect().top + window.scrollY;
      const scrollable = el.offsetHeight - window.innerHeight;
      if (scrollable <= 0) return;
      const scrolled = window.scrollY - sectionTop;
      setProgress(Math.min(Math.max(scrolled / scrollable, 0), 1));
    };

    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
      update();
    };

    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", handleResize);
    handleResize();
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  const activeIdx = Math.round(progress * (n - 1));

  return (
    <section
      id="skills-section"
      ref={sectionRef}
      className="relative z-10 canvas-section-divider pt-20"
      style={{ minHeight: `calc(${n + 1} * 100vh)` }}
    >
      {/* Corner crosshairs on section border */}
      <span className="canvas-crosshair -top-[6px] left-8" />
      <span className="canvas-crosshair -top-[6px] right-8" />

      {/* sticky viewport */}
      <div className="sticky top-0 h-screen flex flex-col justify-center gap-6 overflow-visible z-20">
        {/* -- heading -- */}
        <div className="text-center px-8 shrink-0">
          <p className="font-mono text-xs tracking-widest text-emerald-400 uppercase mb-2">
            Engineering & System Architecture
          </p>
          <h2 className="text-4xl md:text-6xl font-extrabold tracking-tighter text-white mb-2">
            {t.skillsSection.heading}
          </h2>
          <p className="text-sm md:text-base text-zinc-400 max-w-xl mx-auto font-normal">
            {t.skillsSection.intro}
          </p>
        </div>

        {/* -- carousel -- */}
        <div className="relative w-full shrink-0" style={{ height: 320 }}>
          {items.map((item, i) => {
            const centerAt = n > 1 ? i / (n - 1) : 0;
            const dist = (progress - centerAt) * (n - 1);
            const slideFactor = isMobile ? 28 : 40;
            const tx = -dist * slideFactor;
            const scale = Math.max(0.6, 1 - Math.abs(dist) * 0.18);
            const opacity = Math.max(0.2, 1 - Math.abs(dist) * 0.45);
            const zIndex = Math.round(100 - Math.abs(dist) * 25);
            const colors = CARD_COLORS[i % CARD_COLORS.length];
            const isCentered = Math.abs(dist) < 0.3;

            return (
              <div
                key={i}
                className="absolute top-0 left-1/2"
                style={{
                  width: "min(560px, 84vw)",
                  transform: `translateX(calc(-50% + ${tx}vw)) scale(${scale})`,
                  opacity,
                  zIndex,
                  willChange: "transform, opacity",
                }}
              >
                {/* glow halo */}
                {isCentered && (
                  <div
                    className="absolute inset-0 rounded-3xl pointer-events-none"
                    style={{
                      boxShadow: `0 0 70px 10px ${colors.glow}`,
                      opacity: 1 - Math.abs(dist) * 2,
                    }}
                  />
                )}

                {/* dark glassmorphism card */}
                <motion.div
                  whileHover={isCentered ? { y: -4, scale: 1.01 } : {}}
                  transition={{ type: "spring", stiffness: 300, damping: 20 }}
                  className="relative rounded-3xl overflow-hidden border border-white/10 bg-zinc-950/80 backdrop-blur-2xl"
                  style={{
                    boxShadow: isCentered
                      ? `0 25px 60px -15px rgba(0,0,0,0.8), 0 0 0 1px rgba(255,255,255,0.1), inset 0 1px 0 rgba(255,255,255,0.15)`
                      : "0 10px 30px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.05)",
                  }}
                >
                  {/* coloured top stripe */}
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

                    <p className="text-sm md:text-base text-zinc-400 leading-relaxed font-normal">
                      {item.body}
                    </p>
                  </div>
                </motion.div>
              </div>
            );
          })}
        </div>

        {/* -- progress dots -- */}
        <div className="flex justify-center gap-2.5 shrink-0">
          {items.map((_, i) => {
            const active = i === activeIdx;
            const c = CARD_COLORS[i];
            return (
              <motion.div
                key={i}
                animate={{ width: active ? 28 : 8, opacity: active ? 1 : 0.3 }}
                transition={{ type: "spring", stiffness: 400, damping: 25 }}
                className="rounded-full h-[6px]"
                style={{ background: active ? `linear-gradient(90deg,${c.from},${c.to})` : "rgba(255,255,255,0.2)" }}
              />
            );
          })}
        </div>

        {/* -- skill filter cards -- */}
        <div className="grid grid-cols-1 md:grid-cols-3 items-start gap-3 px-6 max-w-5xl mx-auto w-full shrink-0">
          {SKILLS.map((skill) => {
            const isOpen = openDropdown === skill.id;
            return (
              <div
                key={skill.id}
                className={`rounded-2xl border ${skill.borderClass} overflow-hidden bg-zinc-950/70 backdrop-blur-xl transition-all duration-300`}
                style={{
                  boxShadow: isOpen
                    ? "0 20px 40px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.08)"
                    : "0 4px 16px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.04)",
                }}
              >
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpenDropdown((prev) => (prev === skill.id ? null : skill.id));
                  }}
                  className="w-full flex items-center justify-between px-4 py-3 cursor-pointer focus:outline-none"
                  aria-expanded={isOpen}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{skill.icon}</span>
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
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
                  </motion.svg>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      key="dropdown"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden border-t border-white/5 bg-black/30"
                    >
                      <div className="flex flex-wrap gap-1.5 p-3.5">
                        {skill.items.map((item) => (
                          <motion.button
                            key={item}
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
      </div>
    </section>
  );
}
