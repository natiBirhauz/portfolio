"use client";

import { useEffect, useState, useRef, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLang } from "../context/LangContext";
import { CanvasAIMode, CanvasDensity, CanvasPalette } from "./LowPolyCanvas";
import { PALETTE_LIST } from "../lib/themePalettes";

interface CommandItem {
  id: string;
  groupEn: string;
  groupHe: string;
  labelEn: string;
  labelHe: string;
  keywords: string;
  icon: string;
  action: () => void;
}

interface Props {
  onModeChange: (mode: CanvasAIMode) => void;
  onPaletteChange: (palette: CanvasPalette) => void;
  dynamicColors: boolean;
  onToggleDynamicColors: () => void;
  density: CanvasDensity;
  onDensityChange: (density: CanvasDensity) => void;
  paused: boolean;
  onTogglePaused: () => void;
  onResetCanvas: () => void;
}

export default function CommandPalette({
  onModeChange,
  onPaletteChange,
  dynamicColors,
  onToggleDynamicColors,
  density,
  onDensityChange,
  paused,
  onTogglePaused,
  onResetCanvas,
}: Props) {
  const { lang, toggle: toggleLang } = useLang();
  const isHe = lang === "he";
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  };

  // Global Ctrl+K / Cmd+K and Navbar trigger event
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    const onCustomOpen = () => setOpen(true);

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("open-command-palette", onCustomOpen);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("open-command-palette", onCustomOpen);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setQuery("");
      setSelectedIdx(0);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  const commands: CommandItem[] = useMemo(() => {
    const navItems: CommandItem[] = [
      {
        id: "nav-about",
        groupEn: "Navigate",
        groupHe: "ניווט",
        labelEn: "Go to About",
        labelHe: "קפוץ אל אודות",
        keywords: "about bio hero אודות פרופיל",
        icon: "🏠",
        action: () => scrollTo("about"),
      },
      {
        id: "nav-bot",
        groupEn: "Navigate",
        groupHe: "ניווט",
        labelEn: "Chat with NATI-BOT",
        labelHe: "דבר עם NATI-BOT",
        keywords: "ai bot chat assistant rag בוט צאט עוזר",
        icon: "🤖",
        action: () => scrollTo("ai-agent"),
      },
      {
        id: "nav-skills",
        groupEn: "Navigate",
        groupHe: "ניווט",
        labelEn: "Explore Skills",
        labelHe: "צפה בכישורים",
        keywords: "skills stack tools כישורים טכנולוגיות",
        icon: "⚡",
        action: () => scrollTo("skills-section"),
      },
      {
        id: "nav-projects",
        groupEn: "Navigate",
        groupHe: "ניווט",
        labelEn: "View Projects",
        labelHe: "צפה בפרויקטים",
        keywords: "projects datamap emotionflow openbars ballstrike פרויקטים",
        icon: "🚀",
        action: () => scrollTo("projects"),
      },
      {
        id: "nav-contact",
        groupEn: "Navigate",
        groupHe: "ניווט",
        labelEn: "Contact Nati",
        labelHe: "צור קשר עם נתי",
        keywords: "contact email linkedin github צור קשר",
        icon: "✉️",
        action: () => scrollTo("contact"),
      },
    ];

    const canvasItems: CommandItem[] = [
      {
        id: "canvas-dynamic",
        groupEn: "Canvas & Colors",
        groupHe: "רקע וצבעים",
        labelEn: dynamicColors ? "Turn OFF Dynamic Color Flow" : "Turn ON Dynamic Color Flow",
        labelHe: dynamicColors ? "כבה מעבר צבעים דינאמי" : "הפעל מעבר צבעים דינאמי",
        keywords: "dynamic flow rainbow spectrum color מעבר צבעים דינאמי חי",
        icon: "🌈",
        action: onToggleDynamicColors,
      },
      ...PALETTE_LIST.map((p) => ({
        id: `pal-${p.id}`,
        groupEn: "Canvas & Colors",
        groupHe: "רקע וצבעים",
        labelEn: `Palette: ${p.labelEn}`,
        labelHe: `סט צבעים: ${p.labelHe}`,
        keywords: `color theme palette ${p.id} ${p.labelEn} ${p.labelHe} צבע`,
        icon: "🎨",
        action: () => onPaletteChange(p.id),
      })),
      {
        id: "mode-hex",
        groupEn: "Canvas & Colors",
        groupHe: "רקע וצבעים",
        labelEn: "Geometry: Honeycomb",
        labelHe: "צורה: חלת דבש",
        keywords: "hexagons honeycomb shape משושים חלת דבש",
        icon: "⬡",
        action: () => onModeChange("hexagons"),
      },
      {
        id: "mode-neural",
        groupEn: "Canvas & Colors",
        groupHe: "רקע וצבעים",
        labelEn: "Geometry: Neural Nodes",
        labelHe: "צורה: רשת נוירונים",
        keywords: "neural network ai shape נוירונים",
        icon: "✦",
        action: () => onModeChange("neural"),
      },
      {
        id: "mode-vortex",
        groupEn: "Canvas & Colors",
        groupHe: "רקע וצבעים",
        labelEn: "Geometry: Spiral Vortex",
        labelHe: "צורה: מערבולת ספירלית",
        keywords: "vortex spiral galaxy ספירלה",
        icon: "◎",
        action: () => onModeChange("vortex"),
      },
      {
        id: "density-eco",
        groupEn: "Canvas & Colors",
        groupHe: "רקע וצבעים",
        labelEn: density === "low" ? "Switch Quality to Balanced" : "Switch Quality to Eco (Fast)",
        labelHe: density === "low" ? "עבור לאיכות מאוזנת" : "עבור למצב חסכוני (מהיר)",
        keywords: "eco fast performance fps slow חסכוני ביצועים מהיר",
        icon: "🔋",
        action: () => onDensityChange(density === "low" ? "medium" : "low"),
      },
      {
        id: "canvas-pause",
        groupEn: "Canvas & Colors",
        groupHe: "רקע וצבעים",
        labelEn: paused ? "Resume Background Motion" : "Pause Background Motion",
        labelHe: paused ? "הפעל תנועת רקע" : "השהה תנועת רקע",
        keywords: "pause play stop motion השהה הפעל",
        icon: paused ? "▶" : "⏸",
        action: onTogglePaused,
      },
      {
        id: "canvas-reset",
        groupEn: "Canvas & Colors",
        groupHe: "רקע וצבעים",
        labelEn: "Reset Canvas Defaults",
        labelHe: "אפס הגדרות רקע",
        keywords: "reset default איפוס",
        icon: "↺",
        action: onResetCanvas,
      },
    ];

    const actionItems: CommandItem[] = [
      {
        id: "act-lang",
        groupEn: "Quick Actions",
        groupHe: "פעולות מהירות",
        labelEn: "Switch Language to Hebrew (עברית)",
        labelHe: "החלף שפה לאנגלית (English)",
        keywords: "language hebrew english שפה עברית אנגלית",
        icon: "🌐",
        action: toggleLang,
      },
      {
        id: "act-copy-email",
        groupEn: "Quick Actions",
        groupHe: "פעולות מהירות",
        labelEn: "Copy Email (nati4455@gmail.com)",
        labelHe: "העתק אימייל (nati4455@gmail.com)",
        keywords: "copy email mail nati4455 מייל העתק",
        icon: "📋",
        action: () => {
          navigator.clipboard?.writeText("nati4455@gmail.com").catch(() => {});
          showToast(isHe ? "✓ האימייל הועתק ללוח" : "✓ Email copied to clipboard");
        },
      },
      {
        id: "act-github",
        groupEn: "Quick Actions",
        groupHe: "פעולות מהירות",
        labelEn: "Open GitHub (@natiBirhauz)",
        labelHe: "פתח GitHub (@natiBirhauz)",
        keywords: "github repo code גיטהאב",
        icon: "🐙",
        action: () => window.open("https://github.com/natiBirhauz", "_blank", "noopener,noreferrer"),
      },
      {
        id: "act-linkedin",
        groupEn: "Quick Actions",
        groupHe: "פעולות מהירות",
        labelEn: "Open LinkedIn Profile",
        labelHe: "פתח פרופיל LinkedIn",
        keywords: "linkedin profile לינקדאין",
        icon: "💼",
        action: () =>
          window.open(
            "https://www.linkedin.com/in/nati-birhauz-296724159/",
            "_blank",
            "noopener,noreferrer"
          ),
      },
    ];

    return [...navItems, ...canvasItems, ...actionItems];
  }, [
    dynamicColors,
    density,
    paused,
    isHe,
    onToggleDynamicColors,
    onPaletteChange,
    onModeChange,
    onDensityChange,
    onTogglePaused,
    onResetCanvas,
    toggleLang,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter(
      (c) =>
        c.labelEn.toLowerCase().includes(q) ||
        c.labelHe.toLowerCase().includes(q) ||
        c.keywords.toLowerCase().includes(q)
    );
  }, [commands, query]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query]);

  const runSelected = (item: CommandItem) => {
    setOpen(false);
    item.action();
  };

  const handleInputKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIdx((i) => (filtered.length > 0 ? (i + 1) % filtered.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIdx((i) =>
        filtered.length > 0 ? (i - 1 + filtered.length) % filtered.length : 0
      );
    } else if (e.key === "Enter" && filtered[selectedIdx]) {
      e.preventDefault();
      runSelected(filtered[selectedIdx]);
    }
  };

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-[12vh] backdrop-blur-sm"
          >
            <motion.div
              dir={isHe ? "rtl" : "ltr"}
              initial={{ opacity: 0, scale: 0.96, y: -10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: -10 }}
              transition={{ type: "spring", stiffness: 420, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg overflow-hidden rounded-2xl border border-white/15 bg-zinc-950/96 shadow-2xl"
              style={{
                boxShadow: "0 25px 70px rgba(0,0,0,0.85), inset 0 1px 0 rgba(255,255,255,0.08)",
              }}
            >
              {/* Search Bar */}
              <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3">
                <span className="font-mono text-xs accent-text">⌘K</span>
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={handleInputKey}
                  placeholder={
                    isHe
                      ? "חפש סקשן, צבע רקע, מצב חסכוני או פעולה..."
                      : "Search sections, color palettes, Eco mode, actions..."
                  }
                  className="w-full bg-transparent text-sm text-white placeholder-zinc-500 outline-none"
                />
                <kbd className="rounded border border-white/15 bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
                  ESC
                </kbd>
              </div>

              {/* Command List */}
              <div className="max-h-[340px] overflow-y-auto p-2">
                {filtered.length === 0 ? (
                  <div className="py-8 text-center font-mono text-xs text-zinc-500">
                    {isHe ? "לא נמצאו תוצאות" : "No matching commands"}
                  </div>
                ) : (
                  filtered.map((item, idx) => {
                    const active = idx === selectedIdx;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseEnter={() => setSelectedIdx(idx)}
                        onClick={() => runSelected(item)}
                        className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-start text-sm transition-colors cursor-pointer ${
                          active
                            ? "accent-surface border"
                            : "border border-transparent text-zinc-300 hover:bg-white/[0.04]"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="text-base shrink-0">{item.icon}</span>
                          <span className="truncate font-medium">
                            {isHe ? item.labelHe : item.labelEn}
                          </span>
                        </div>
                        <span className="shrink-0 font-mono text-[10px] text-zinc-500">
                          {isHe ? item.groupHe : item.groupEn}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>

              {/* Footer Hints */}
              <div className="flex items-center justify-between border-t border-white/10 bg-black/40 px-4 py-2 font-mono text-[10px] text-zinc-500">
                <span>{isHe ? "↑↓ ניווט • Enter בחירה" : "↑↓ Navigate • Enter Select"}</span>
                <span>NATI // STUDIO</span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Subtle Floating Copy Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="fixed bottom-16 left-1/2 z-50 -translate-x-1/2 rounded-full border accent-surface px-4 py-2 font-mono text-xs shadow-xl backdrop-blur-md"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
