"use client";

import Image from "next/image";
import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import Reveal from "./components/Reveal";
import SkillSpotlight from "./components/SkillSpotlight";
import LowPolyCanvas, {
  CanvasAIMode,
  CanvasDensity,
  CanvasEffects,
  CanvasPalette,
  ClickFxMode,
  DEFAULT_RAIN_CONFIG,
  RainConfig,
} from "./components/LowPolyCanvas";
import CanvasAIDock from "./components/CanvasAIDock";
import { applyPaletteTheme } from "./lib/themePalettes";
import { useLang } from "./context/LangContext";
import ChatAgent from "./components/AIChat/ChatAgent";

const CANVAS_STORAGE_KEY = "nati_portfolio_canvas_v2";

type ProjectCategory = "all" | "ai" | "web" | "games";

const PROJECTS = [
  {
    key: 0,
    index: "01",
    category: "ai" as const,
    image: "/datamap.png",
    link: "https://data-map-beta.vercel.app/",
    git: "https://github.com/natiBirhauz/DataMap",
    tags: ["Python", "FastAPI", "Next.js", "TensorFlow", "LangGraph", "RAG", "Vercel", "AI/ML Engineer"],
    download: null,
    hideViewProject: false,
  },
  {
    key: 1,
    index: "02",
    category: "ai" as const,
    image: "/emotionflow.png",
    link: "https://emotion-flow-llm-six.vercel.app/",
    git: "https://github.com/natiBirhauz/EmotionFlow-LLM",
    tags: ["Python", "JavaScript", "LangGraph", "LLMs", "Vercel", "AI/ML Engineer"],
    download: null,
    hideViewProject: false,
  },
  {
    key: 2,
    index: "03",
    category: "ai" as const,
    image: "/tmtza.png",
    link: "https://isr-aeli.vercel.app/",
    git: null,
    tags: ["Python", "PyTorch", "AI Search", "LangGraph", "Vercel"],
    download: null,
    hideViewProject: false,
  },
  {
    key: 3,
    index: "04",
    category: "games" as const,
    image: "/ballstrike.png",
    link: "https://natibirhauz.itch.io/ball-strike",
    git: "https://github.com/natiBirhauz/BallStrike",
    tags: ["C#", "Unity 3D", "Game Developer", "M.Sc. Project"],
    download: "https://natibirhauz.itch.io/ball-strike",
    hideViewProject: true,
  },
  {
    key: 4,
    index: "05",
    category: "web" as const,
    image: "/openbars.png",
    link: "https://open-tawny-mu.vercel.app",
    git: "https://github.com/natiBirhauz/Open",
    tags: ["React", "JavaScript", "HTML", "CSS", "Git", "Vercel", "Programmer"],
    download: null,
    hideViewProject: false,
  },
] as const;

const DEFAULT_EFFECTS: CanvasEffects = {
  glow: false,
  motionSmear: false,
  pulse: false,
  pixelate: false,
};

const normalize = (s: string) => s.toLowerCase().trim();

export default function Home() {
  const { t } = useLang();
  const [activeFilter, setActiveFilter] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<ProjectCategory>("all");

  const [canvasMode, setCanvasMode] = useState<CanvasAIMode>("core");
  const [canvasPalette, setCanvasPalette] = useState<CanvasPalette>("emerald");
  const [dynamicColors, setDynamicColors] = useState(false);
  const [canvasDensity, setCanvasDensity] = useState<CanvasDensity>("medium");
  const [canvasEffects, setCanvasEffects] = useState<CanvasEffects>(DEFAULT_EFFECTS);
  const [wireframeMode, setWireframeMode] = useState(false);
  const [rainConfig, setRainConfig] = useState<RainConfig>(DEFAULT_RAIN_CONFIG);
  const [clickFx, setClickFx] = useState<ClickFxMode>("burst");
  const [canvasPaused, setCanvasPaused] = useState(false);
  const [autoEcoNotice, setAutoEcoNotice] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);
  const [hydrated, setHydrated] = useState(false);

  // Restore saved preferences or auto-select hardware-friendly defaults
  useEffect(() => {
    window.scrollTo(0, 0);

    const isMobile = window.innerWidth < 768;
    const cores = navigator.hardwareConcurrency ?? 8;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let restored = false;
    try {
      const raw = window.localStorage.getItem(CANVAS_STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved.mode) setCanvasMode(saved.mode);
        if (saved.palette) setCanvasPalette(saved.palette);
        if (typeof saved.dynamicColors === "boolean") setDynamicColors(saved.dynamicColors);
        if (saved.density) setCanvasDensity(saved.density);
        if (saved.effects) setCanvasEffects({ ...DEFAULT_EFFECTS, ...saved.effects });
        if (typeof saved.wireframeMode === "boolean") setWireframeMode(saved.wireframeMode);
        if (saved.rainConfig) setRainConfig({ ...DEFAULT_RAIN_CONFIG, ...saved.rainConfig });
        if (saved.clickFx) setClickFx(saved.clickFx);
        restored = true;
      }
    } catch {
      // ignore invalid storage
    }

    if (prefersReduced) {
      setCanvasDensity("low");
      setRainConfig((prev) => ({ ...prev, enabled: false }));
      setCanvasPaused(true);
    } else if (!restored && (isMobile || cores <= 4)) {
      setCanvasDensity("low");
      setRainConfig((prev) => ({ ...prev, amount: "low" }));
    }

    setHydrated(true);
  }, []);

  // Persist user Canvas preferences
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        CANVAS_STORAGE_KEY,
        JSON.stringify({
          mode: canvasMode,
          palette: canvasPalette,
          dynamicColors,
          density: canvasDensity,
          effects: canvasEffects,
          wireframeMode,
          rainConfig,
          clickFx,
        })
      );
    } catch {
      // ignore
    }
  }, [
    hydrated,
    canvasMode,
    canvasPalette,
    dynamicColors,
    canvasDensity,
    canvasEffects,
    wireframeMode,
    rainConfig,
    clickFx,
  ]);

  // Sync full-site CSS accent variables with selected palette
  useEffect(() => {
    if (!dynamicColors) {
      applyPaletteTheme(canvasPalette);
    }
  }, [canvasPalette, dynamicColors]);

  const handlePaletteSelect = useCallback((p: CanvasPalette) => {
    setDynamicColors(false);
    setCanvasPalette(p);
  }, []);

  const handleRainChange = useCallback((patch: Partial<RainConfig>) => {
    setRainConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleAutoEcoTrigger = useCallback(() => {
    setCanvasDensity("low");
    setRainConfig((prev) => ({ ...prev, amount: "low" }));
    setAutoEcoNotice(true);
  }, []);

  const handleCanvasReset = useCallback(() => {
    const isLowSpec =
      typeof window !== "undefined" &&
      (window.innerWidth < 768 || (navigator.hardwareConcurrency ?? 8) <= 4);
    setCanvasMode("core");
    setCanvasPalette("emerald");
    setDynamicColors(false);
    setCanvasDensity(isLowSpec ? "low" : "medium");
    setCanvasEffects(DEFAULT_EFFECTS);
    setWireframeMode(false);
    setRainConfig(isLowSpec ? { ...DEFAULT_RAIN_CONFIG, amount: "low" } : DEFAULT_RAIN_CONFIG);
    setClickFx("burst");
    setCanvasPaused(false);
    setAutoEcoNotice(false);
    setResetSignal((s) => s + 1);
    applyPaletteTheme("emerald");
    try {
      window.localStorage.removeItem(CANVAS_STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  const handleToggleEffect = (key: keyof CanvasEffects) => {
    setCanvasEffects((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleBadgeClick = (item: string) => {
    setActiveCategory("all");
    const next = activeFilter === item ? null : item;
    setActiveFilter(next);
    if (next) {
      setTimeout(
        () => document.getElementById("projects")?.scrollIntoView({ behavior: "smooth" }),
        100
      );
    }
  };

  const handleCategoryClick = (cat: ProjectCategory) => {
    setActiveFilter(null);
    setActiveCategory(cat);
  };

  const visibleProjects = PROJECTS.filter((p) => {
    if (activeCategory !== "all" && p.category !== activeCategory) return false;
    return true;
  });

  const isHighlighted = (tags: readonly string[]) =>
    activeFilter === null || tags.some((tag) => normalize(tag) === normalize(activeFilter));

  const hasFilterMatch =
    activeFilter === null || visibleProjects.some((p) => isHighlighted(p.tags));

  const categoryTabs: { id: ProjectCategory; label: string }[] = [
    { id: "all", label: t.projects.categories.all },
    { id: "ai", label: t.projects.categories.ai },
    { id: "web", label: t.projects.categories.web },
    { id: "games", label: t.projects.categories.games },
  ];

  return (
    <div className="relative min-h-screen w-full overflow-x-clip">
      {/* Unified 6-World Low-Poly + 3D Falling Shapes + Interactive Click FX Engine */}
      <LowPolyCanvas
        mode={canvasMode}
        palette={canvasPalette}
        dynamicColors={dynamicColors}
        density={canvasDensity}
        effects={canvasEffects}
        wireframeOnly={wireframeMode}
        rainConfig={rainConfig}
        clickFx={clickFx}
        paused={canvasPaused}
        resetSignal={resetSignal}
        onAutoEcoTrigger={handleAutoEcoTrigger}
      />

      {/* Clean 3-Tab Background Studio */}
      <CanvasAIDock
        activeMode={canvasMode}
        onModeChange={setCanvasMode}
        palette={canvasPalette}
        onPaletteChange={handlePaletteSelect}
        dynamicColors={dynamicColors}
        onToggleDynamicColors={() => setDynamicColors((prev) => !prev)}
        density={canvasDensity}
        onDensityChange={(d) => {
          setCanvasDensity(d);
          setAutoEcoNotice(false);
        }}
        effects={canvasEffects}
        onToggleEffect={handleToggleEffect}
        wireframeMode={wireframeMode}
        onToggleWireframe={() => setWireframeMode((prev) => !prev)}
        rainConfig={rainConfig}
        onRainChange={handleRainChange}
        clickFx={clickFx}
        onClickFxChange={setClickFx}
        paused={canvasPaused}
        onTogglePaused={() => setCanvasPaused((prev) => !prev)}
        onReset={handleCanvasReset}
        autoEcoNotice={autoEcoNotice}
      />

      {/* CanvasUI Frame Layout */}
      <div className="relative mx-auto w-full max-w-6xl">
        <div aria-hidden="true" className="landing-rail absolute inset-y-0 left-0 hidden md:block" />
        <div aria-hidden="true" className="landing-rail absolute inset-y-0 right-0 hidden md:block" />

        {/* HERO & ABOUT */}
        <section
          id="about"
          className="relative z-10 flex min-h-screen flex-col items-center justify-center px-4 pt-24 pb-16 text-center sm:px-8 sm:pt-32"
        >
          <Reveal direction="down" delay={75}>
            <div className="relative group mb-7">
              <div className="absolute -inset-1.5 rounded-full accent-halo opacity-75 blur-md group-hover:opacity-100 transition duration-500 animate-pulse-subtle" />
              <div className="relative h-40 w-40 sm:h-52 sm:w-52 rounded-full border-2 border-white/20 bg-zinc-950/85 shadow-2xl overflow-hidden">
                <motion.div
                  whileHover={{ scale: 1.07 }}
                  transition={{ type: "spring", stiffness: 300, damping: 18 }}
                  className="w-full h-full flex items-center justify-center"
                >
                  <Image
                    src="/Picture.png"
                    alt="נתנאל בירהאוז"
                    width={208}
                    height={208}
                    className="object-cover"
                    priority
                  />
                </motion.div>
              </div>
            </div>
          </Reveal>

          <Reveal direction="up" delay={150}>
            <h1 className="text-[clamp(2.3rem,6vw,4.5rem)] font-extrabold tracking-tighter leading-[1.08] text-white">
              {t.hero.title}
            </h1>
          </Reveal>

          <Reveal direction="up" delay={200}>
            <p className="mt-3 text-base sm:text-xl font-medium accent-text tracking-tight">
              {t.hero.subtitle}
            </p>
          </Reveal>

          <Reveal direction="up" delay={300}>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <a
                href="#projects"
                className="group inline-flex h-11 items-center justify-center gap-2 rounded-full bg-white px-6 text-sm font-semibold tracking-tight text-black transition-all duration-200 hover:bg-zinc-200 active:scale-95 shadow-lg shadow-white/10"
              >
                <span>{t.nav.projects}</span>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.25"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="transition-transform duration-200 group-hover:translate-x-0.5 rtl:rotate-180"
                >
                  <path d="M5 12h14" />
                  <path d="m12 5 7 7-7 7" />
                </svg>
              </a>

              <a
                href="#ai-agent"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-white/15 bg-zinc-950/75 px-6 text-sm font-medium text-zinc-100 backdrop-blur-md transition-all duration-200 accent-hover-border hover:text-white active:scale-95"
              >
                <span>NATI-BOT</span>
                <span className="flex h-1.5 w-1.5 rounded-full accent-dot" />
              </a>
            </div>
          </Reveal>

          {/* Bio Card */}
          <Reveal direction="up" delay={400} className="w-full max-w-3xl mt-12">
            <div className="relative rounded-2xl border border-white/12 bg-zinc-950/84 p-6 sm:p-10 backdrop-blur-md text-center shadow-2xl">
              <span className="canvas-crosshair -top-[6px] -left-[6px]" />
              <span className="canvas-crosshair -top-[6px] -right-[6px]" />
              <span className="canvas-crosshair -bottom-[6px] -left-[6px]" />
              <span className="canvas-crosshair -bottom-[6px] -right-[6px]" />

              <div className="text-xs font-semibold tracking-wider accent-text uppercase mb-2.5">
                {t.bio.greeting}
              </div>

              <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight leading-snug">
                {t.bio.line1}
              </h2>

              <div className="my-4 h-px w-3/4 mx-auto accent-divider" />

              <div className="space-y-2.5 text-sm sm:text-base text-zinc-300 leading-relaxed max-w-2xl mx-auto">
                <p>
                  {t.bio.line2a}{" "}
                  <span className="font-semibold accent-text">{t.bio.line2b}</span>{" "}
                  {t.bio.line2c}{" "}
                  <span className="font-semibold text-zinc-100">{t.bio.line2d}</span>.
                </p>
                <p>
                  {t.bio.line3a}{" "}
                  <span className="font-semibold text-zinc-100">{t.bio.line3b}</span> ·{" "}
                  <span className="font-semibold accent-text">{t.bio.line4a}</span>{" "}
                  {t.bio.line4b}
                </p>
              </div>
            </div>
          </Reveal>
        </section>

        {/* AI AGENT CHAT */}
        <section
          id="ai-agent"
          className="relative z-10 canvas-section-divider py-20 sm:py-24 px-4 sm:px-8"
        >
          <span className="canvas-crosshair -top-[6px] left-0" />
          <span className="canvas-crosshair -top-[6px] right-0" />

          <div className="mb-10 text-center">
            <p className="font-mono text-xs tracking-widest uppercase accent-text mb-2">
              {t.aiSection.eyebrow}
            </p>
            <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tighter text-white">
              {t.aiSection.title}
            </h2>
            <p className="mt-3 text-sm sm:text-base text-zinc-400 max-w-lg mx-auto">
              {t.aiSection.subtitle}
            </p>
          </div>

          <ChatAgent />
        </section>

        {/* SKILLS SPOTLIGHT */}
        <SkillSpotlight onBadgeClick={handleBadgeClick} activeFilter={activeFilter} />

        {/* PROJECTS */}
        <section
          id="projects"
          className="relative z-10 canvas-section-divider py-20 sm:py-24 px-4 sm:px-8"
        >
          <span className="canvas-crosshair -top-[6px] left-0" />
          <span className="canvas-crosshair -top-[6px] right-0" />

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <p className="font-mono text-xs tracking-widest uppercase accent-text mb-2">
                {t.projects.eyebrow}
              </p>
              <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tighter text-white">
                {t.projects.heading}
              </h2>
            </div>

            {/* 1-Click Category Filter Pills */}
            <div className="flex flex-wrap items-center gap-2">
              {categoryTabs.map((cat) => {
                const selected = activeCategory === cat.id && !activeFilter;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleCategoryClick(cat.id)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                      selected
                        ? "accent-chip-active shadow-sm"
                        : "border border-white/12 bg-zinc-950/75 text-zinc-300 hover:border-white/25 hover:text-white"
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}

              {activeFilter && (
                <div className="flex items-center gap-2 ms-1">
                  <span className="rounded-full border accent-surface px-3 py-1 font-mono text-xs">
                    {activeFilter}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveFilter(null)}
                    className="text-xs text-zinc-400 hover:text-white underline underline-offset-2 cursor-pointer"
                  >
                    {t.projects.clear}
                  </button>
                </div>
              )}
            </div>
          </div>

          {!hasFilterMatch && activeFilter && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/12 bg-zinc-950/82 px-5 py-3.5 text-sm text-zinc-300 backdrop-blur-md">
              <span>
                {t.nav.about === "אודות"
                  ? `הניסיון ב-${activeFilter} מגיע ממערכות ארגוניות, תואר ומילואים — מוזמן לשאול את NATI-BOT לפרטים!`
                  : `Experience with ${activeFilter} comes from enterprise, defense & academic systems — ask NATI-BOT for details!`}
              </span>
              <button
                type="button"
                onClick={() => setActiveFilter(null)}
                className="rounded-full border accent-surface px-3.5 py-1 text-xs font-semibold cursor-pointer"
              >
                {t.projects.clear}
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {visibleProjects.map((project, idx) => {
              const highlighted = isHighlighted(project.tags);
              const delays = [0, 100, 200, 300] as const;

              return (
                <Reveal key={project.key} direction="up" delay={delays[idx % 4]}>
                  <motion.div
                    whileHover={{ y: -4 }}
                    transition={{ type: "spring", stiffness: 300, damping: 22 }}
                    className={`group relative flex flex-col justify-between rounded-2xl border p-5 sm:p-6 backdrop-blur-md transition-all duration-300 h-full ${
                      highlighted
                        ? "border-white/14 bg-zinc-950/86 accent-hover-border hover:bg-zinc-950/94"
                        : "border-white/5 bg-zinc-950/45 opacity-45"
                    }`}
                    style={{
                      boxShadow: highlighted
                        ? "0 20px 45px -12px rgba(0,0,0,0.75), inset 0 1px 0 rgba(255,255,255,0.08)"
                        : "none",
                    }}
                  >
                    <span className="canvas-crosshair -top-[6px] -left-[6px] opacity-0 group-hover:opacity-100 transition-opacity" />
                    <span className="canvas-crosshair -top-[6px] -right-[6px] opacity-0 group-hover:opacity-100 transition-opacity" />

                    <div>
                      <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3 mb-4">
                        <span className="font-mono text-xs font-semibold accent-text">
                          {project.index} · {t.projectList[project.key].highlight}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="h-1.5 w-1.5 rounded-full accent-dot" />
                          <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                            {t.projects.verified}
                          </span>
                        </div>
                      </div>

                      <a
                        href={project.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block overflow-hidden rounded-xl border border-white/10 bg-zinc-900/60 transition-transform duration-300 group-hover:scale-[1.01]"
                      >
                        <div className="relative aspect-[16/9] w-full">
                          <Image
                            src={project.image}
                            alt={t.projectList[project.key].title}
                            fill
                            sizes="(max-width: 768px) 100vw, 50vw"
                            className="object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-55 group-hover:opacity-25 transition-opacity" />
                        </div>
                      </a>

                      <div className="mt-4">
                        <h3 className="text-xl font-bold tracking-tight text-white">
                          {t.projectList[project.key].title}
                        </h3>
                        <p className="mt-2 text-sm text-zinc-300/90 leading-relaxed">
                          {t.projectList[project.key].description}
                        </p>
                      </div>
                    </div>

                    <div className="mt-6 pt-4 border-t border-white/10 flex flex-col gap-4">
                      <div className="flex flex-wrap gap-1.5">
                        {project.tags.map((tag) => {
                          const active =
                            activeFilter !== null && normalize(tag) === normalize(activeFilter);
                          return (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => handleBadgeClick(tag)}
                              className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] transition-all cursor-pointer ${
                                active
                                  ? "border accent-chip-active font-semibold"
                                  : "border border-white/10 bg-white/[0.03] text-zinc-400 hover:border-white/25 hover:text-zinc-200"
                              }`}
                            >
                              {tag}
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {!project.hideViewProject && (
                          <a
                            href={project.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-4 text-xs font-semibold text-black transition-all hover:bg-zinc-200 active:scale-95"
                          >
                            <span>{t.projects.viewProject}</span>
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              width="12"
                              height="12"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              className="rtl:rotate-180"
                            >
                              <path d="M5 12h14" />
                              <path d="m12 5 7 7-7 7" />
                            </svg>
                          </a>
                        )}
                        {project.git && (
                          <a
                            href={project.git}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-4 text-xs font-medium text-zinc-300 transition-all hover:border-white/30 hover:bg-white/[0.08] hover:text-white active:scale-95"
                          >
                            <svg
                              aria-hidden="true"
                              viewBox="0 0 16 16"
                              className="h-3 w-3 fill-current"
                            >
                              <path d="M8 0c4.42 0 8 3.58 8 8a8.01 8.01 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A8.01 8.01 0 0 1 0 8c0-4.42 3.58-8 8-8Z" />
                            </svg>
                            <span>{t.projects.code}</span>
                          </a>
                        )}
                        {project.download && (
                          <a
                            href={project.download}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-4 text-xs font-semibold text-amber-300 transition-all hover:bg-amber-500/20 active:scale-95"
                          >
                            <span>{t.projects.play}</span>
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              width="12"
                              height="12"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <polygon points="5 3 19 12 5 21 5 3" />
                            </svg>
                          </a>
                        )}
                      </div>
                    </div>
                  </motion.div>
                </Reveal>
              );
            })}
          </div>
        </section>

        {/* CONTACT */}
        <section
          id="contact"
          className="relative z-10 canvas-section-divider py-20 sm:py-24 px-4 sm:px-8 text-center"
        >
          <span className="canvas-crosshair -top-[6px] left-0" />
          <span className="canvas-crosshair -top-[6px] right-0" />

          <Reveal direction="up">
            <p className="font-mono text-xs tracking-widest uppercase accent-text mb-2">
              {t.contact.eyebrow}
            </p>
            <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tighter text-white">
              {t.contact.heading}
            </h2>
          </Reveal>

          <Reveal direction="up" delay={150}>
            <div className="mt-10 flex flex-wrap justify-center gap-3">
              {[
                {
                  href: "https://github.com/natibirhauz",
                  label: t.nav.github,
                  sub: "@natiBirhauz",
                  icon: (
                    <svg aria-hidden="true" viewBox="0 0 16 16" className="h-4 w-4 fill-current">
                      <path d="M8 0c4.42 0 8 3.58 8 8a8.01 8.01 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A8.01 8.01 0 0 1 0 8c0-4.42 3.58-8 8-8Z" />
                    </svg>
                  ),
                },
                {
                  href: "https://www.linkedin.com/in/nati-birhauz-296724159/",
                  label: t.nav.linkedin,
                  sub: "Netanel Birhauz",
                  icon: (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
                      <rect width="4" height="12" x="2" y="9" />
                      <circle cx="4" cy="4" r="2" />
                    </svg>
                  ),
                },
                {
                  href: "mailto:nati4455@gmail.com",
                  label: t.contact.email,
                  sub: "nati4455@gmail.com",
                  icon: (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <rect width="20" height="16" x="2" y="4" rx="2" />
                      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                    </svg>
                  ),
                },
              ].map(({ href, label, sub, icon }) => (
                <motion.a
                  key={href}
                  href={href}
                  target={href.startsWith("mailto") ? undefined : "_blank"}
                  rel={href.startsWith("mailto") ? undefined : "noopener noreferrer"}
                  whileHover={{ y: -3, scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ type: "spring", stiffness: 320, damping: 20 }}
                  className="flex items-center gap-3 rounded-2xl border border-white/12 bg-zinc-950/82 px-5 py-3.5 backdrop-blur-md transition-all accent-hover-border text-start w-full sm:w-auto min-w-[230px]"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-zinc-300">
                    {icon}
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-white">{label}</div>
                    <div dir="ltr" className="font-mono text-xs text-zinc-400">
                      {sub}
                    </div>
                  </div>
                </motion.a>
              ))}
            </div>
          </Reveal>
        </section>

        {/* MINIMAL FOOTER */}
        <footer className="relative z-10 canvas-section-divider py-8 px-4 sm:px-8 pb-20 sm:pb-10">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500">
            <span>
              © {new Date().getFullYear()} {t.hero.title} · {t.footer.builtWith}
            </span>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="rounded-full border border-white/10 bg-zinc-950/75 px-3.5 py-1.5 text-zinc-300 accent-hover-border hover:text-white transition-colors cursor-pointer"
            >
              ↑ {t.footer.backToTop}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
