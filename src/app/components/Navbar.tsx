"use client";

import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLang } from "../context/LangContext";
import {
  CanvasTelemetrySnapshot,
  getCanvasTelemetry,
  subscribeCanvasTelemetry,
} from "../lib/canvasTelemetry";

const SECTION_IDS = ["about", "ai-agent", "skills-section", "projects", "contact"] as const;

function LiveFpsBadge() {
  const [telemetry, setTelemetry] = useState<CanvasTelemetrySnapshot>(() => getCanvasTelemetry());

  useEffect(() => {
    return subscribeCanvasTelemetry(setTelemetry);
  }, []);

  const dotColor = telemetry.paused
    ? "bg-zinc-500"
    : telemetry.fps >= 48
    ? "bg-emerald-400"
    : telemetry.fps >= 28
    ? "bg-amber-400"
    : "bg-red-400";

  const textColor = telemetry.paused
    ? "text-zinc-500"
    : telemetry.fps >= 48
    ? "text-emerald-400"
    : telemetry.fps >= 28
    ? "text-amber-400"
    : "text-red-400";

  return (
    <div
      dir="ltr"
      title={
        telemetry.paused
          ? "Background animation paused"
          : `${telemetry.fps} FPS • ${telemetry.polygonCount} polygons`
      }
      className="flex items-center gap-1.5 rounded-full border border-white/10 bg-zinc-950/65 px-2.5 py-1 font-mono text-[10px] leading-none text-zinc-400 select-none"
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />
      <span className={`font-semibold tabular-nums ${textColor}`}>
        {telemetry.paused ? "PAUSED" : `${telemetry.fps} FPS`}
      </span>
      {telemetry.polygonCount > 0 && !telemetry.paused && (
        <span className="hidden lg:inline text-zinc-500 tabular-nums">
          · {telemetry.polygonCount}P
        </span>
      )}
    </div>
  );
}

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState<string>("about");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const { t, toggle: toggleLang, lang } = useLang();

  // Smooth zero-rerender reading progress hairline + scrolled state
  useEffect(() => {
    let rafId = 0;
    const updateScroll = () => {
      rafId = 0;
      const y = window.scrollY;
      setScrolled(y > 20);
      if (progressBarRef.current) {
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        const pct = docHeight > 0 ? Math.min(1, Math.max(0, y / docHeight)) : 0;
        progressBarRef.current.style.transform = `scaleX(${pct})`;
      }
    };
    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(updateScroll);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    updateScroll();
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  // Active section scroll-spy
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: "-25% 0px -55% 0px", threshold: [0.05, 0.2, 0.5] }
    );

    SECTION_IDS.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  const navLinks = [
    { id: "about", href: "#about", label: t.nav.about },
    { id: "ai-agent", href: "#ai-agent", label: t.nav.aiBot },
    { id: "skills-section", href: "#skills-section", label: t.nav.skills },
    { id: "projects", href: "#projects", label: t.nav.projects },
    { id: "contact", href: "#contact", label: t.nav.contact },
  ];

  const handleNavClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string,
    isMobile = false
  ) => {
    e.preventDefault();
    if (isMobile) setMobileMenuOpen(false);
    const targetId = href.replace("#", "");
    const targetEl = document.getElementById(targetId);
    if (targetEl) {
      if (isMobile) {
        setTimeout(() => targetEl.scrollIntoView({ behavior: "smooth" }), 60);
      } else {
        targetEl.scrollIntoView({ behavior: "smooth" });
      }
    } else {
      window.location.hash = href;
    }
  };

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled
          ? "border-b border-white/10 bg-black/78 backdrop-blur-md py-2.5"
          : "border-b border-transparent bg-transparent py-3.5"
      }`}
    >
      <nav
        aria-label="Main Navigation"
        className="mx-auto flex h-11 w-full max-w-6xl items-center justify-between gap-2 px-4 sm:px-8"
      >
        {/* Left: Brand Monogram + Inline FPS Text */}
        <div className="flex items-center gap-2.5">
          <a
            href="#about"
            onClick={(e) => handleNavClick(e, "#about")}
            className="group flex items-center gap-2 transition-opacity hover:opacity-85"
          >
            <div className="relative flex h-8 w-8 items-center justify-center rounded-xl border accent-surface font-mono text-xs font-bold shadow-sm transition-transform duration-200 group-hover:scale-105">
              NB
              <span className="absolute -top-0.5 -right-0.5 flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full accent-dot opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 accent-dot" />
              </span>
            </div>
            <span className="hidden font-mono text-xs font-medium tracking-tight text-zinc-200 sm:inline-block">
              Nati Birhauz <span className="text-zinc-500">• AI/SWE</span>
            </span>
          </a>

          <LiveFpsBadge />
        </div>

        {/* Center: Desktop Nav Pill with Scroll-Spy Active Indicator */}
        <ul className="hidden items-center gap-1 rounded-full border border-white/10 bg-zinc-950/75 p-1 backdrop-blur-md md:flex">
          {navLinks.map(({ id, href, label }) => {
            const isActive = activeSection === id;
            return (
              <li key={href}>
                <a
                  href={href}
                  onClick={(e) => handleNavClick(e, href, false)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-150 cursor-pointer ${
                    isActive
                      ? "accent-surface border font-semibold"
                      : "border border-transparent text-zinc-400 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {label}
                </a>
              </li>
            );
          })}
        </ul>

        {/* Right: Quick Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Command Palette Trigger */}
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event("open-command-palette"))}
            title={lang === "he" ? "תפריט פקודות מהיר (Ctrl+K)" : "Command Palette (Ctrl+K)"}
            className="hidden h-8 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 font-mono text-[11px] text-zinc-300 transition-colors hover:border-white/25 hover:bg-white/[0.08] hover:text-white sm:inline-flex cursor-pointer"
          >
            <span>⌘K</span>
          </button>

          <a
            href="https://github.com/natibirhauz"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub Profile"
            className="group hidden h-8 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 text-xs font-medium text-zinc-300 transition-colors duration-150 hover:border-white/25 hover:bg-white/[0.08] hover:text-white lg:inline-flex"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              className="h-3.5 w-3.5 fill-current text-zinc-400 group-hover:text-white"
            >
              <path d="M8 0c4.42 0 8 3.58 8 8a8.01 8.01 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A8.01 8.01 0 0 1 0 8c0-4.42 3.58-8 8-8Z" />
            </svg>
            <span>GitHub</span>
          </a>

          {/* Language Toggle Pill */}
          <button
            type="button"
            onClick={toggleLang}
            title={lang === "en" ? "עבור לעברית" : "Switch to English"}
            className="flex h-8 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 font-mono text-xs font-semibold text-zinc-200 transition-all duration-150 accent-hover-border hover:text-white cursor-pointer"
          >
            <span className="h-2 w-2 rounded-full accent-dot" />
            <span>{lang === "en" ? "עב" : "EN"}</span>
          </button>

          {/* Mobile Menu Trigger */}
          <div className="md:hidden">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle menu"
              aria-expanded={mobileMenuOpen}
              className="grid h-8 w-8 place-items-center rounded-full border border-white/10 bg-white/[0.04] text-zinc-300 hover:text-white cursor-pointer"
            >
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
                {mobileMenuOpen ? (
                  <>
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </>
                ) : (
                  <>
                    <line x1="4" y1="6" x2="20" y2="6" />
                    <line x1="4" y1="12" x2="20" y2="12" />
                    <line x1="4" y1="18" x2="20" y2="18" />
                  </>
                )}
              </svg>
            </button>
          </div>
        </div>
      </nav>

      {/* Razor-thin Dynamic Accent Reading Progress Hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] overflow-hidden"
      >
        <div
          ref={progressBarRef}
          className="h-full w-full origin-left rtl:origin-right accent-halo"
          style={{ transform: "scaleX(0)" }}
        />
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden border-b border-white/10 bg-zinc-950/95 px-5 py-4 backdrop-blur-md md:hidden"
          >
            <ul className="flex flex-col gap-1.5">
              {navLinks.map(({ id, href, label }) => (
                <li key={href}>
                  <a
                    href={href}
                    onClick={(e) => handleNavClick(e, href, true)}
                    className={`block rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                      activeSection === id
                        ? "accent-surface border"
                        : "text-zinc-200 active:bg-white/10 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    {label}
                  </a>
                </li>
              ))}
              <li className="mt-2 pt-2.5 border-t border-white/10 flex items-center justify-between px-3.5">
                <a
                  href="https://github.com/natibirhauz"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-mono text-zinc-400 hover:text-white"
                >
                  github.com/natibirhauz ↗
                </a>
                <a
                  href="mailto:nati4455@gmail.com"
                  className="text-xs font-mono text-zinc-400 hover:text-white"
                >
                  Email ↗
                </a>
              </li>
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
