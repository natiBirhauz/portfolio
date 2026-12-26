"use client";

import Image from "next/image";
import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence, useMotionValue, useSpring } from "framer-motion";
import Reveal from "./components/Reveal";
import SkillSpotlight from "./components/SkillSpotlight";
import ScrambleText from "./components/ScrambleText";
import ProjectModal, { ProjectModalData } from "./components/ProjectModal";
import CyberSplash from "./components/CyberSplash";
import ArcadeHub from "./components/ArcadeHub";
import LowPolyCanvas, {
  ActiveArcadeGame,
  CanvasAIMode,
  CanvasEffects,
  CanvasPalette,
} from "./components/LowPolyCanvas";
import CanvasAIDock from "./components/CanvasAIDock";
import { PALETTE_LIST, applyPaletteTheme } from "./lib/themePalettes";
import { BotAction } from "./lib/botActions";
import { useLang } from "./context/LangContext";
import ChatAgent from "./components/AIChat/ChatAgent";

const CANVAS_STORAGE_KEY = "nati_portfolio_canvas_v5";

type ProjectCategory = "all" | "ai" | "web" | "games";

const PROJECTS = [
  {
    key: 0,
    index: "01",
    category: "ai" as const,
    images: ["/datamap.webp", "/previews/datamap-live-1.jpg", "/previews/datamap-3.jpg"],
    link: "https://data-map-beta.vercel.app/",
    git: "https://github.com/natiBirhauz/DataMap",
    tags: ["Python", "FastAPI", "React", "Leaflet", "Gemini AI", "World Bank API"],
    download: null,
    hideViewProject: false,
  },
  {
    key: 1,
    index: "02",
    category: "ai" as const,
    images: [
      "/emotionflow.webp",
      "/previews/emotionflow-live-1.jpg",
      "/previews/emotionflow-live-2.jpg",
      "/previews/emotionflow-3.jpg",
    ],
    link: "https://emotion-flow-llm-six.vercel.app/",
    git: "https://github.com/natiBirhauz/EmotionFlow-LLM",
    tags: ["Python", "Flask", "Gemini AI", "JavaScript", "Chart.js", "Vercel"],
    download: null,
    hideViewProject: false,
  },
  {
    key: 2,
    index: "03",
    category: "ai" as const,
    images: ["/tmtza.webp", "/previews/tmtza-live-1.jpg", "/previews/tmtza-2.jpg"],
    link: "https://isr-aeli.vercel.app/",
    git: null,
    tags: ["Python", "FastAPI", "React 19", "Tailwind CSS", "Gemini AI", "Web Scraping"],
    download: null,
    hideViewProject: false,
  },
  {
    key: 3,
    index: "04",
    category: "games" as const,
    images: ["/ballstrike.webp", "/previews/ballstrike-2.webp", "/previews/ballstrike-3.webp"],
    link: "https://natibirhauz.itch.io/ball-strike",
    git: "https://github.com/natiBirhauz/BallStrike",
    tags: ["C#", "Unity 3D", "Physics Engine", "M.Sc. Project"],
    download: "https://natibirhauz.itch.io/ball-strike",
    hideViewProject: true,
  },
  {
    key: 4,
    index: "05",
    category: "web" as const,
    images: ["/openbars.webp", "/previews/openbars-2.webp", "/previews/openbars-3.webp"],
    link: "https://open-tawny-mu.vercel.app",
    git: "https://github.com/natiBirhauz/Open",
    tags: ["React 19", "Leaflet", "Vite", "JavaScript", "Vercel"],
    download: null,
    hideViewProject: false,
  },
  {
    key: 5,
    index: "06",
    category: "games" as const,
    images: ["/sts2-gameplay.png", "/previews/sts2-dashboard.png", "/sts2-ai.jpg"],
    link: "https://github.com/natiBirhauz/SlayTheSpire2-AI",
    git: "https://github.com/natiBirhauz/SlayTheSpire2-AI",
    tags: ["Python", "PyTorch", "C# .NET 9", "Maskable PPO", "RL"],
    download: null,
    hideViewProject: true,
  },
] as const;

const MODE_CYCLE: CanvasAIMode[] = [
  "core",
  "neural",
  "quantum",
  "hexagons",
  "shards",
  "vortex",
  "matrix",
  "stars",
];

const DEFAULT_EFFECTS: CanvasEffects = {
  glow: false,
  motionSmear: false,
  pulse: false,
  pixelate: false,
  cursorTrail: false,
};

// Gentle magnetic pull wrapper for primary Hero buttons (zero React re-renders)
function MagneticLink({
  href,
  className,
  children,
}: {
  href: string;
  className: string;
  children: React.ReactNode;
}) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 320, damping: 18 });
  const sy = useSpring(y, { stiffness: 320, damping: 18 });

  const handleMove = (e: React.PointerEvent<HTMLAnchorElement>) => {
    if (e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    x.set(dx * 0.22);
    y.set(dy * 0.22);
  };

  const handleLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.a
      href={href}
      style={{ x: sx, y: sy }}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      whileTap={{ scale: 0.95 }}
      className={className}
    >
      {children}
    </motion.a>
  );
}

// Multi-screenshot live hover showcase for each project card
function ProjectHoverPreview({
  images,
  title,
  caseStudyLabel,
  onClick,
}: {
  images: readonly string[];
  title: string;
  caseStudyLabel: string;
  onClick: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (!hovered || images.length <= 1) {
      setIdx(0);
      return;
    }
    const first = setTimeout(() => setIdx(1 % images.length), 650);
    const iv = setInterval(() => {
      setIdx((prev) => (prev + 1) % images.length);
    }, 1550);
    return () => {
      clearTimeout(first);
      clearInterval(iv);
    };
  }, [hovered, images.length]);

  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="relative block w-full overflow-hidden rounded-xl border border-white/10 bg-zinc-900/60 cursor-pointer text-start focus:outline-none"
    >
      <div className="relative aspect-[16/9] w-full overflow-hidden">
        {images.map((src, i) => (
          <Image
            key={src}
            src={src}
            alt={`${title} ${i + 1}`}
            fill
            sizes="(max-width: 768px) 100vw, 50vw"
            className={`object-cover transition-opacity duration-500 ${
              i === idx ? "opacity-100 project-hover-motion" : "opacity-0"
            }`}
          />
        ))}
        <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent opacity-55 group-hover:opacity-30 transition-opacity" />

        {/* Live gallery dots */}
        {images.length > 1 && (
          <div
            dir="ltr"
            className="pointer-events-none absolute bottom-2.5 start-2.5 flex items-center gap-1 rounded-full border border-white/12 bg-black/55 px-2 py-1 backdrop-blur-md"
          >
            {images.map((_, i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  i === idx ? "w-4 accent-dot" : "w-1.5 bg-white/40"
                }`}
              />
            ))}
          </div>
        )}

        <div className="pointer-events-none absolute bottom-2.5 end-2.5 rounded-full border border-white/15 bg-black/70 px-2.5 py-1 font-mono text-[10px] text-zinc-200 opacity-0 backdrop-blur-md transition-opacity duration-200 group-hover:opacity-100">
          {caseStudyLabel} ↗
        </div>
      </div>
    </button>
  );
}

export default function Home() {
  const { t, lang, setLanguage } = useLang();
  const isHe = lang === "he";
  const [activeCategory, setActiveCategory] = useState<ProjectCategory>("all");
  const [selectedProjectIdx, setSelectedProjectIdx] = useState<number | null>(null);

  const [canvasMode, setCanvasMode] = useState<CanvasAIMode>("core");
  const [canvasPalette, setCanvasPalette] = useState<CanvasPalette>("emerald");
  const [dynamicColors, setDynamicColors] = useState(false);
  const [canvasEffects, setCanvasEffects] = useState<CanvasEffects>(DEFAULT_EFFECTS);
  const [wireframeMode, setWireframeMode] = useState(false);
  const [canvasPaused, setCanvasPaused] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);
  const [hydrated, setHydrated] = useState(false);

  // Hero Avatar Interactive State + Hologram Scanline Flip
  const [avatarClicks, setAvatarClicks] = useState(0);
  const [altAvatar, setAltAvatar] = useState(false);
  const [avatarQuip, setAvatarQuip] = useState<string | null>(null);
  const [avatarAnimKey, setAvatarAnimKey] = useState(0);
  const [hologramKey, setHologramKey] = useState(0);
  const [hasFinePointer, setHasFinePointer] = useState(true);
  const avatarTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const avatarBoxRef = useRef<HTMLButtonElement | null>(null);

  // Copy email + Floating Toast (BOOM / Rare Crystal 3/3) + Full-Screen Arcade + Glitch + Reset Splash
  const [emailCopied, setEmailCopied] = useState(false);
  const [bannerToast, setBannerToast] = useState<string | null>(null);
  const [activeGame, setActiveGame] = useState<ActiveArcadeGame>("none");
  const [gameRestartSignal, setGameRestartSignal] = useState(0);
  const [glitchKey, setGlitchKey] = useState(0);
  const [splashTrigger, setSplashTrigger] = useState(0);
  const [roleIdx, setRoleIdx] = useState(0);
  const preGameModeRef = useRef<CanvasAIMode | null>(null);
  const rareCatchRef = useRef(0);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showTopToast = useCallback((msg: string, durationMs = 3000) => {
    setBannerToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setBannerToast(null), durationMs);
  }, []);

  // #8 — Crisp 200ms Glitch flash on background world changes
  const handleModeChange = useCallback((nextMode: CanvasAIMode) => {
    setCanvasMode((prev) => {
      if (prev !== nextMode) setGlitchKey((k) => k + 1);
      return nextMode;
    });
  }, []);

  // #10 — Kinetic Scramble Role Switcher in Hero every 4.2s
  useEffect(() => {
    const iv = setInterval(() => {
      setRoleIdx((i) => (i + 1) % 3);
    }, 4200);
    return () => clearInterval(iv);
  }, []);

  // Full-Screen Arcade Switcher (auto-switches world for Stars/Neural & restores cleanly on exit!)
  const handleSelectGame = useCallback(
    (game: ActiveArcadeGame) => {
      if (game !== "none") {
        setCanvasPaused(false);
        if (game === "stars" || game === "neural") {
          if (preGameModeRef.current === null) {
            preGameModeRef.current = canvasMode;
          }
          handleModeChange(game === "stars" ? "stars" : "neural");
        } else if (preGameModeRef.current !== null) {
          handleModeChange(preGameModeRef.current);
          preGameModeRef.current = null;
        }
      } else if (preGameModeRef.current !== null) {
        handleModeChange(preGameModeRef.current);
        preGameModeRef.current = null;
      }
      setActiveGame(game);
    },
    [canvasMode, handleModeChange]
  );

  // #11 — TRUE Surprise Me! Randomizes across ALL 8 worlds, ALL 7 colors + Color Flow, AND ALL 6 visual effects!
  const handleSurprise = useCallback(() => {
    const otherModes = MODE_CYCLE.filter((m) => m !== canvasMode);
    const nextMode = otherModes[Math.floor(Math.random() * otherModes.length)] ?? "matrix";
    const otherPalettes = PALETTE_LIST.filter((p) => p.id !== canvasPalette);
    const nextPalette =
      otherPalettes[Math.floor(Math.random() * otherPalettes.length)]?.id ?? "red";

    // Shuffle all 6 effects (glow, cursorTrail, motionSmear, pulse, pixelate, wireframe) and activate 1–3 randomly!
    const allFxKeys: Array<keyof CanvasEffects | "wireframe"> = [
      "glow",
      "cursorTrail",
      "motionSmear",
      "pulse",
      "pixelate",
      "wireframe",
    ];
    for (let i = allFxKeys.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [allFxKeys[i], allFxKeys[j]] = [allFxKeys[j], allFxKeys[i]];
    }
    const pickCount = 1 + Math.floor(Math.random() * 3); // 1, 2, or 3 active effects
    const picked = new Set(allFxKeys.slice(0, pickCount));

    setCanvasPaused(false);
    setDynamicColors(Math.random() < 0.25);
    setCanvasPalette(nextPalette);
    handleModeChange(nextMode);
    setCanvasEffects({
      glow: picked.has("glow"),
      cursorTrail: picked.has("cursorTrail"),
      motionSmear: picked.has("motionSmear"),
      pulse: picked.has("pulse"),
      pixelate: picked.has("pixelate"),
    });
    setWireframeMode(picked.has("wireframe"));

    window.dispatchEvent(
      new CustomEvent("canvas-avatar-burst", {
        detail: {
          x: window.innerWidth * 0.5,
          y: window.innerHeight * 0.45,
          celebratory: true,
        },
      })
    );
  }, [canvasMode, canvasPalette, handleModeChange]);

  const triggerFireworksShow = useCallback((waves = 5) => {
    setCanvasPaused(false);
    const w = window.innerWidth;
    const h = window.innerHeight;
    const points = [
      { x: w * 0.22, y: h * 0.3 },
      { x: w * 0.78, y: h * 0.34 },
      { x: w * 0.5, y: h * 0.24 },
      { x: w * 0.34, y: h * 0.56 },
      { x: w * 0.66, y: h * 0.52 },
      { x: w * 0.5, y: h * 0.42 },
    ].slice(0, waves);

    points.forEach(({ x, y }, idx) => {
      setTimeout(() => {
        window.dispatchEvent(
          new CustomEvent("canvas-avatar-burst", {
            detail: { x, y, celebratory: true },
          })
        );
      }, idx * 140);
    });
  }, []);

  // Restore saved preferences + detect desktop pointer
  useEffect(() => {
    if (!window.location.hash) {
      window.scrollTo(0, 0);
    }
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer =
      window.matchMedia("(pointer: fine)").matches && window.innerWidth >= 768;
    setHasFinePointer(finePointer);

    try {
      const raw = window.localStorage.getItem(CANVAS_STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved.mode) setCanvasMode(saved.mode);
        if (saved.palette) setCanvasPalette(saved.palette);
        if (typeof saved.dynamicColors === "boolean") setDynamicColors(saved.dynamicColors);
        if (saved.effects) setCanvasEffects({ ...DEFAULT_EFFECTS, ...saved.effects });
        if (typeof saved.wireframeMode === "boolean") setWireframeMode(saved.wireframeMode);
      }
    } catch {
      // ignore
    }

    if (prefersReduced) setCanvasPaused(true);
    setHydrated(true);
  }, []);

  // Persist user preferences
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        CANVAS_STORAGE_KEY,
        JSON.stringify({
          mode: canvasMode,
          palette: canvasPalette,
          dynamicColors,
          effects: canvasEffects,
          wireframeMode,
        })
      );
    } catch {
      // ignore
    }
  }, [hydrated, canvasMode, canvasPalette, dynamicColors, canvasEffects, wireframeMode]);

  // Sync full-site CSS accent variables
  useEffect(() => {
    if (!dynamicColors) {
      applyPaletteTheme(canvasPalette);
    }
  }, [canvasPalette, dynamicColors]);

  useEffect(() => {
    return () => {
      if (avatarTimerRef.current) clearTimeout(avatarTimerRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Always-on ambient Rare Crystal Hunt (1/3 -> 3/3)
  useEffect(() => {
    const onRareCatch = () => {
      rareCatchRef.current += 1;
      const count = rareCatchRef.current;
      if (count < 3) {
        showTopToast(`💎 ${count}/3`, 2200);
      } else {
        rareCatchRef.current = 0;
        setDynamicColors(true);
        setCanvasEffects((prev) => ({ ...prev, glow: true }));
        triggerFireworksShow(6);
        showTopToast(isHe ? "🏆 3/3 יהלומים נדירים!" : "🏆 3/3 Rare Crystals!", 3200);
      }
    };

    window.addEventListener("canvas-rare-catch", onRareCatch);
    return () => {
      window.removeEventListener("canvas-rare-catch", onRareCatch);
    };
  }, [isHe, showTopToast, triggerFireworksShow]);

  // Secret keyboard Easter Egg: "boom" / "נםםצ" / "בום"
  useEffect(() => {
    let buffer = "";
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key.length !== 1) return;
      buffer = (buffer + e.key.toLowerCase()).slice(-8);

      if (buffer.endsWith("boom") || buffer.endsWith("נםםצ") || buffer.endsWith("בום")) {
        buffer = "";
        setAltAvatar((v) => !v);
        setHologramKey((k) => k + 1);
        setDynamicColors(true);
        setCanvasEffects((prev) => ({ ...prev, glow: true }));
        triggerFireworksShow(5);
        showTopToast(isHe ? "💥 BOOM! מצאת את קוד המקלדת!" : "💥 BOOM! Secret code unlocked!", 3600);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isHe, showTopToast, triggerFireworksShow]);

  // #16 — NATI-BOT Live Website Control Action Handler!
  useEffect(() => {
    const validPalettes = new Set<string>(PALETTE_LIST.map((p) => p.id));
    const validModes = new Set<string>(MODE_CYCLE);

    const onBotAction = (e: Event) => {
      const action = (e as CustomEvent<BotAction>).detail;
      if (!action) return;

      switch (action.type) {
        case "palette":
          if (validPalettes.has(action.value)) {
            setDynamicColors(false);
            setCanvasPalette(action.value as CanvasPalette);
          }
          break;
        case "mode":
          if (validModes.has(action.value)) {
            setCanvasPaused(false);
            handleModeChange(action.value as CanvasAIMode);
          }
          break;
        case "dynamic":
          setDynamicColors(action.value !== "off");
          break;
        case "burst":
          triggerFireworksShow(5);
          break;
        case "surprise":
          handleSurprise();
          break;
        case "game":
          if (action.value === "stars" || action.value === "defender" || action.value === "neural") {
            handleSelectGame(action.value);
          } else {
            handleSelectGame("defender");
          }
          break;
        case "lang":
          if (action.value === "he" || action.value === "en") {
            setLanguage(action.value);
          }
          break;
        case "scroll":
          document.getElementById(action.value)?.scrollIntoView({ behavior: "smooth" });
          break;
        case "project": {
          const idx = parseInt(action.value, 10);
          if (!Number.isNaN(idx) && idx >= 0 && idx < PROJECTS.length) {
            setSelectedProjectIdx(idx);
          }
          break;
        }
      }
    };

    window.addEventListener("nati-bot-action", onBotAction);
    return () => window.removeEventListener("nati-bot-action", onBotAction);
  }, [setLanguage, triggerFireworksShow, handleModeChange, handleSurprise, handleSelectGame]);

  const handlePaletteSelect = useCallback((p: CanvasPalette) => {
    setDynamicColors(false);
    setCanvasPalette(p);
  }, []);

  const handleAvatarClick = () => {
    const nextClicks = avatarClicks + 1;
    setAvatarClicks(nextClicks);
    setAvatarAnimKey((k) => k + 1);

    const quips = hasFinePointer ? t.hero.avatarQuips : t.hero.avatarQuips.slice(0, 4);
    const step = (nextClicks - 1) % quips.length;
    setAvatarQuip(quips[step]);

    if (avatarTimerRef.current) clearTimeout(avatarTimerRef.current);
    avatarTimerRef.current = setTimeout(() => setAvatarQuip(null), 4400);

    if (avatarBoxRef.current) {
      const rect = avatarBoxRef.current.getBoundingClientRect();
      window.dispatchEvent(
        new CustomEvent("canvas-avatar-burst", {
          detail: {
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height / 2,
            celebratory: step === quips.length - 1,
          },
        })
      );
    }

    if (step === 0) {
      setAltAvatar(true);
      setHologramKey((k) => k + 1);
    } else if (step === 1) {
      handleModeChange(MODE_CYCLE[(MODE_CYCLE.indexOf(canvasMode) + 1) % MODE_CYCLE.length]);
    } else if (step === 2) {
      setAltAvatar((v) => !v);
      setHologramKey((k) => k + 1);
      setDynamicColors(false);
      setCanvasPalette((prev) => {
        const idx = PALETTE_LIST.findIndex((p) => p.id === prev);
        return PALETTE_LIST[(idx + 1) % PALETTE_LIST.length].id;
      });
    } else if (step === 3) {
      handleModeChange(MODE_CYCLE[(MODE_CYCLE.indexOf(canvasMode) + 1) % MODE_CYCLE.length]);
    } else if (step === 4) {
      setAltAvatar((v) => !v);
      setHologramKey((k) => k + 1);
      setDynamicColors(true);
    }
  };

  const handleCanvasReset = useCallback(() => {
    setSplashTrigger((k) => k + 1);
    setCanvasMode("core");
    setCanvasPalette("emerald");
    setDynamicColors(false);
    setCanvasEffects(DEFAULT_EFFECTS);
    setWireframeMode(false);
    setCanvasPaused(false);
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

  // #1 — 3D Metal-Card Tilt + Cursor Spotlight Sheen (pure direct DOM style, zero re-renders!)
  const handleCardMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!hasFinePointer) return;
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const rx = ((y / rect.height) - 0.5) * -6.5;
    const ry = ((x / rect.width) - 0.5) * 6.5;
    el.style.transitionDuration = "80ms";
    el.style.setProperty("--mx", `${x}px`);
    el.style.setProperty("--my", `${y}px`);
    el.style.transform = `perspective(1000px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-4px)`;
  };

  const handleCardMouseLeave = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    el.style.transitionDuration = "280ms";
    el.style.transform = "perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0px)";
  };

  const handleCopyEmail = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText("nati4455@gmail.com");
      setEmailCopied(true);
      setTimeout(() => setEmailCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const visibleProjects = PROJECTS.filter((p) =>
    activeCategory === "all" ? true : p.category === activeCategory
  );

  const selectedProjectData: ProjectModalData | null =
    selectedProjectIdx !== null
      ? {
          index: PROJECTS[selectedProjectIdx].index,
          images: PROJECTS[selectedProjectIdx].images,
          link: PROJECTS[selectedProjectIdx].link,
          git: PROJECTS[selectedProjectIdx].git,
          download: PROJECTS[selectedProjectIdx].download,
          hideViewProject: PROJECTS[selectedProjectIdx].hideViewProject,
          tags: PROJECTS[selectedProjectIdx].tags,
          title: t.projectList[selectedProjectIdx].title,
          highlight: t.projectList[selectedProjectIdx].highlight,
          challenge: t.projectList[selectedProjectIdx].challenge,
          architecture: t.projectList[selectedProjectIdx].architecture,
          impact: t.projectList[selectedProjectIdx].impact,
        }
      : null;

  const categoryTabs: { id: ProjectCategory; label: string }[] = [
    { id: "all", label: t.projects.categories.all },
    { id: "ai", label: t.projects.categories.ai },
    { id: "web", label: t.projects.categories.web },
    { id: "games", label: t.projects.categories.games },
  ];

  return (
    <div className="relative min-h-screen w-full overflow-x-clip">
      {/* #2 — Crisp 0.8s Cyber Boot Splash (first load + replays on Reset!) */}
      <CyberSplash triggerKey={splashTrigger} />

      {/* #8 — Sharp 200ms RGB Glitch Flash on Background World Transitions */}
      {glitchKey > 0 && (
        <div
          key={`glitch-${glitchKey}`}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[58] world-glitch-flash"
        />
      )}

      {/* Unified 8-World Auto-Scaling Canvas + Mirror-River Scroll + Black Hole + Full-Screen Arcade + Midnight Meteor Shower */}
      <LowPolyCanvas
        mode={canvasMode}
        palette={canvasPalette}
        dynamicColors={dynamicColors}
        effects={canvasEffects}
        wireframeOnly={wireframeMode}
        paused={canvasPaused}
        resetSignal={resetSignal}
        activeGame={activeGame}
        gameRestartSignal={gameRestartSignal}
      />

      {/* Full-Screen Arcade Launcher & Live Game Switcher */}
      <ArcadeHub
        activeGame={activeGame}
        onSelectGame={handleSelectGame}
        onRestart={() => setGameRestartSignal((s) => s + 1)}
        isDesktop={hasFinePointer}
      />

      {/* Single Clean Background Customization Panel (hidden during full-screen game play) */}
      {activeGame === "none" && (
        <CanvasAIDock
          activeMode={canvasMode}
          onModeChange={handleModeChange}
          palette={canvasPalette}
          onPaletteChange={handlePaletteSelect}
          dynamicColors={dynamicColors}
          onToggleDynamicColors={() => setDynamicColors((prev) => !prev)}
          effects={canvasEffects}
          onToggleEffect={handleToggleEffect}
          wireframeMode={wireframeMode}
          onToggleWireframe={() => setWireframeMode((prev) => !prev)}
          paused={canvasPaused}
          onTogglePaused={() => setCanvasPaused((prev) => !prev)}
          onReset={handleCanvasReset}
          onSurprise={handleSurprise}
        />
      )}

      {/* #10 — Technical Case Study Modal with Multi-Screenshot Gallery */}
      <ProjectModal
        project={selectedProjectData}
        onClose={() => setSelectedProjectIdx(null)}
      />

      {/* Minimal Toast (Rare Crystal 1/3..3/3 & BOOM code only) */}
      <AnimatePresence>
        {bannerToast && (
          <motion.div
            initial={{ opacity: 0, y: -16, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.94 }}
            className="pointer-events-none fixed top-20 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-full border accent-surface bg-zinc-950/94 px-5 py-2 text-xs font-bold shadow-2xl backdrop-blur-md"
          >
            {bannerToast}
          </motion.div>
        )}
      </AnimatePresence>

      {/* CanvasUI Frame Layout — ALWAYS z-10 above canvas (z-0), ZERO stacking-context inversion or accidental fading! */}
      <div
        className={`relative z-10 mx-auto w-full max-w-6xl transition-opacity duration-300 ${
          activeGame !== "none" ? "pointer-events-none opacity-0" : "opacity-100"
        }`}
      >
        <div aria-hidden="true" className="landing-rail absolute inset-y-0 left-0 hidden md:block" />
        <div aria-hidden="true" className="landing-rail absolute inset-y-0 right-0 hidden md:block" />

        {/* HERO & ABOUT */}
        <section
          id="about"
          className="relative z-10 flex min-h-screen flex-col items-center justify-center px-4 pt-24 pb-16 text-center sm:px-8 sm:pt-32"
        >
          <Reveal direction="down" delay={75}>
            <div className="relative group mb-7">
              {/* Interactive Speech Bubble */}
              <AnimatePresence>
                {avatarQuip && (
                  <motion.div
                    key={avatarAnimKey}
                    initial={{ opacity: 0, y: 10, scale: 0.9 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.92 }}
                    transition={{ type: "spring", stiffness: 420, damping: 24 }}
                    className="pointer-events-none absolute -top-12 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border accent-surface bg-zinc-950/92 px-3.5 py-1.5 text-xs font-semibold shadow-xl backdrop-blur-md z-30"
                  >
                    {avatarQuip}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Stronger Dual-Layer Rotating Neon Aura */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-5 rounded-full accent-halo opacity-50 blur-2xl group-hover:opacity-80 transition duration-500 animate-pulse-subtle"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-2 rounded-full avatar-conic-aura opacity-85 blur-md group-hover:opacity-100 transition duration-500"
              />

              {/* #20 — Expanding Hologram Shock-Ring on Portrait Flip */}
              {hologramKey > 0 && (
                <div
                  key={`ring-${hologramKey}`}
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-1 rounded-full z-20 hologram-ring"
                />
              )}

              <motion.button
                ref={avatarBoxRef}
                type="button"
                onClick={handleAvatarClick}
                aria-label={t.hero.title}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.94 }}
                transition={{ type: "spring", stiffness: 360, damping: 18 }}
                style={{ perspective: 900 }}
                className="relative h-40 w-40 sm:h-52 sm:w-52 rounded-full ring-2 ring-white/25 bg-zinc-950/85 shadow-2xl overflow-hidden cursor-pointer focus:outline-none"
              >
                <motion.div
                  animate={{ rotateY: altAvatar ? 180 : 0 }}
                  transition={{ type: "spring", stiffness: 220, damping: 22 }}
                  style={{ transformStyle: "preserve-3d" }}
                  className="relative h-full w-full"
                >
                  <div
                    style={{ backfaceVisibility: "hidden" }}
                    className="absolute inset-0 h-full w-full"
                  >
                    <Image
                      src="/Picture.webp"
                      alt="נתנאל בירהאוז"
                      width={208}
                      height={208}
                      className="h-full w-full object-cover select-none"
                      priority
                    />
                  </div>
                  <div
                    style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
                    className="absolute inset-0 h-full w-full"
                  >
                    <Image
                      src="/Picture-alt.jpg"
                      alt="נתנאל בירהאוז - Neon AI"
                      width={208}
                      height={208}
                      className="h-full w-full object-cover select-none"
                      priority
                    />
                  </div>
                </motion.div>

                {/* #20 — Crisp Cyber Hologram Laser Beam + CRT Scanline Grid Overlay */}
                {hologramKey > 0 && (
                  <div
                    key={`holo-${hologramKey}`}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-30 overflow-hidden rounded-full"
                  >
                    <div className="absolute inset-0 hologram-grid" />
                    <div className="hologram-laser" />
                  </div>
                )}
              </motion.button>
            </div>
          </Reveal>

          {/* #8 — Sharp Scramble Text Decode on Site Open & Language Switch */}
          <Reveal direction="up" delay={100}>
            <h1 className="text-[clamp(2.3rem,6vw,4.5rem)] font-extrabold tracking-tighter leading-[1.08] text-white">
              <ScrambleText text={t.hero.title} initialDelay={240} frames={24} />
            </h1>
          </Reveal>

          <Reveal direction="up" delay={150}>
            <p className="mt-3 min-h-[1.75rem] text-base sm:text-xl font-medium accent-text tracking-tight">
              <ScrambleText
                text={t.hero.roles[roleIdx % t.hero.roles.length]}
                initialDelay={520}
                frames={22}
              />
            </p>
          </Reveal>

          {/* #2 — Magnetic Primary CTA Buttons */}
          <Reveal direction="up" delay={300}>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <MagneticLink
                href="#projects"
                className="group inline-flex h-11 items-center justify-center gap-2 rounded-full bg-white px-6 text-sm font-semibold tracking-tight text-black transition-colors duration-200 hover:bg-zinc-200 shadow-lg shadow-white/10"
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
              </MagneticLink>

              <MagneticLink
                href="#ai-agent"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-white/15 bg-zinc-950/75 px-6 text-sm font-medium text-zinc-100 backdrop-blur-md transition-colors duration-200 accent-hover-border hover:text-white"
              >
                <span>NATI-BOT</span>
                <span className="flex h-1.5 w-1.5 rounded-full accent-dot" />
              </MagneticLink>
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
              <ScrambleText text={t.aiSection.title} triggerOnView frames={18} />
            </h2>
            <p className="mt-3 text-sm sm:text-base text-zinc-400 max-w-lg mx-auto">
              {t.aiSection.subtitle}
            </p>
          </div>

          <ChatAgent />
        </section>

        {/* SKILLS SPOTLIGHT */}
        <SkillSpotlight />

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
                <ScrambleText text={t.projects.heading} triggerOnView frames={18} />
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {categoryTabs.map((cat) => {
                const selected = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCategory(cat.id)}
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
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {visibleProjects.map((project, idx) => {
              const delays = [0, 100, 200, 300] as const;

              return (
                <Reveal key={project.key} direction="up" delay={delays[idx % 4]}>
                  <div
                    onMouseMove={handleCardMouseMove}
                    onMouseLeave={handleCardMouseLeave}
                    className="card-spotlight conic-border-beam conic-border-beam-hover group relative flex flex-col justify-between rounded-2xl border border-white/14 bg-zinc-950/86 p-5 sm:p-6 backdrop-blur-md transition-[transform,border-color,background-color] duration-200 ease-out h-full accent-hover-border hover:bg-zinc-950/94"
                    style={{
                      boxShadow:
                        "0 20px 45px -12px rgba(0,0,0,0.75), inset 0 1px 0 rgba(255,255,255,0.08)",
                      willChange: "transform",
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
                          {!project.hideViewProject ? (
                            <>
                              <span className="h-1.5 w-1.5 rounded-full accent-dot" />
                              <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                                {t.projects.verified}
                              </span>
                            </>
                          ) : (
                            <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                              {project.download ? "itch.io" : "GitHub"}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Multi-Screenshot Live Hover Carousel + Click to Open Case Study */}
                      <ProjectHoverPreview
                        images={project.images}
                        title={t.projectList[project.key].title}
                        caseStudyLabel={t.projects.caseStudy}
                        onClick={() => setSelectedProjectIdx(project.key)}
                      />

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
                        {project.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-0.5 font-mono text-[11px] text-zinc-400"
                          >
                            {tag}
                          </span>
                        ))}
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
                        <button
                          type="button"
                          onClick={() => setSelectedProjectIdx(project.key)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-full border accent-surface px-3.5 text-xs font-semibold transition-all hover:opacity-90 active:scale-95 cursor-pointer"
                        >
                          <span>{t.projects.caseStudy}</span>
                        </button>
                        {project.git && (
                          <a
                            href={project.git}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3.5 text-xs font-medium text-zinc-300 transition-all hover:border-white/30 hover:bg-white/[0.08] hover:text-white active:scale-95"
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
                  </div>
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
              <ScrambleText text={t.contact.heading} triggerOnView frames={20} />
            </h2>
          </Reveal>

          <Reveal direction="up" delay={150}>
            <div className="mt-10 flex flex-wrap justify-center gap-3">
              <motion.a
                href="https://github.com/natibirhauz"
                target="_blank"
                rel="noopener noreferrer"
                whileHover={{ y: -3, scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                transition={{ type: "spring", stiffness: 320, damping: 20 }}
                className="flex items-center gap-3 rounded-2xl border border-white/12 bg-zinc-950/84 px-5 py-3.5 backdrop-blur-md transition-all accent-hover-border text-start w-full sm:w-auto min-w-[230px]"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-zinc-300">
                  <svg aria-hidden="true" viewBox="0 0 16 16" className="h-4 w-4 fill-current">
                    <path d="M8 0c4.42 0 8 3.58 8 8a8.01 8.01 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A8.01 8.01 0 0 1 0 8c0-4.42 3.58-8 8-8Z" />
                  </svg>
                </div>
                <div>
                  <div className="text-sm font-semibold text-white">{t.nav.github}</div>
                  <div dir="ltr" className="font-mono text-xs text-zinc-400">@natiBirhauz</div>
                </div>
              </motion.a>

              <motion.a
                href="https://www.linkedin.com/in/nati-birhauz-296724159/"
                target="_blank"
                rel="noopener noreferrer"
                whileHover={{ y: -3, scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                transition={{ type: "spring", stiffness: 320, damping: 20 }}
                className="flex items-center gap-3 rounded-2xl border border-white/12 bg-zinc-950/84 px-5 py-3.5 backdrop-blur-md transition-all accent-hover-border text-start w-full sm:w-auto min-w-[230px]"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-zinc-300">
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
                </div>
                <div>
                  <div className="text-sm font-semibold text-white">{t.nav.linkedin}</div>
                  <div dir="ltr" className="font-mono text-xs text-zinc-400">Netanel Birhauz</div>
                </div>
              </motion.a>

              <motion.div
                whileHover={{ y: -3, scale: 1.02 }}
                transition={{ type: "spring", stiffness: 320, damping: 20 }}
                className="flex items-center justify-between gap-3 rounded-2xl border border-white/12 bg-zinc-950/84 px-5 py-3.5 backdrop-blur-md transition-all accent-hover-border text-start w-full sm:w-auto min-w-[260px]"
              >
                <a href="mailto:nati4455@gmail.com" className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-zinc-300">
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
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-white">{t.contact.email}</div>
                    <div dir="ltr" className="font-mono text-xs text-zinc-400">
                      nati4455@gmail.com
                    </div>
                  </div>
                </a>

                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all cursor-pointer ${
                    emailCopied
                      ? "accent-surface"
                      : "border-white/12 bg-white/[0.04] text-zinc-300 hover:border-white/25 hover:text-white"
                  }`}
                >
                  {emailCopied ? t.contact.copied : t.contact.copyEmail}
                </button>
              </motion.div>
            </div>
          </Reveal>
        </section>

        {/* MINIMAL FOOTER */}
        <footer className="relative z-10 canvas-section-divider py-8 px-4 sm:px-8 pb-24">
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 text-xs text-zinc-500">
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
