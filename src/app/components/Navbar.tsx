"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLang } from "../context/LangContext";

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { t, toggle: toggleLang, lang } = useLang();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const navLinks = [
    { href: "#about", label: t.nav.about },
    { href: "#ai-agent", label: t.nav.aiBot },
    { href: "#skills-section", label: t.nav.skills },
    { href: "#projects", label: t.nav.projects },
    { href: "#contact", label: t.nav.contact },
  ];

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string, isMobile = false) => {
    e.preventDefault();
    if (isMobile) {
      setMobileMenuOpen(false);
    }
    const targetId = href.replace("#", "");
    const targetEl = document.getElementById(targetId);
    if (targetEl) {
      if (isMobile) {
        setTimeout(() => {
          targetEl.scrollIntoView({ behavior: "smooth" });
        }, 60);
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
          ? "border-b border-white/10 bg-black/65 backdrop-blur-xl backdrop-saturate-150 py-2.5"
          : "border-b border-transparent bg-transparent py-4"
      }`}
    >
      <nav
        aria-label="Main Navigation"
        className="mx-auto flex h-11 w-full max-w-6xl items-center justify-between px-5 sm:px-8"
      >
        {/* Left: Monogram / Brand */}
        <a
          href="#about"
          className="group flex items-center gap-2.5 transition-opacity hover:opacity-80"
        >
          <div className="relative flex h-8 w-8 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 font-mono text-xs font-bold text-emerald-400 shadow-sm transition-transform duration-200 group-hover:scale-105">
            NB
            <span className="absolute -top-0.5 -right-0.5 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400"></span>
            </span>
          </div>
          <span className="hidden font-mono text-xs font-medium tracking-tight text-zinc-300 sm:inline-block">
            Nati Birhauz <span className="text-zinc-500">• AI/SWE</span>
          </span>
        </a>

        {/* Center: Desktop Nav Pill Container */}
        <ul className="hidden items-center gap-1 rounded-full border border-white/10 bg-zinc-950/70 p-1 backdrop-blur-md md:flex">
          {navLinks.map(({ href, label }) => (
            <li key={href}>
              <a
                href={href}
                onClick={(e) => handleNavClick(e, href, false)}
                className="rounded-full px-3.5 py-1.5 text-xs font-medium text-zinc-400 transition-colors duration-150 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                {label}
              </a>
            </li>
          ))}
        </ul>

        {/* Right: Actions */}
        <div className="flex items-center gap-2.5">
          {/* GitHub Button */}
          <a
            href="https://github.com/natibirhauz"
            target="_blank"
            rel="noreferrer"
            aria-label="GitHub Profile"
            className="group hidden h-8 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 text-xs font-medium text-zinc-300 transition-colors duration-150 hover:border-white/20 hover:bg-white/[0.08] hover:text-white sm:inline-flex"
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
            onClick={toggleLang}
            title={lang === "en" ? "עבור לעברית" : "Switch to English"}
            className="flex h-8 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 font-mono text-xs font-semibold text-zinc-300 transition-all duration-150 hover:border-emerald-500/40 hover:bg-emerald-500/10 hover:text-emerald-300"
          >
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span>{lang === "en" ? "HE" : "EN"}</span>
          </button>

          {/* Mobile Menu Trigger */}
          <div className="md:hidden">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle menu"
              className="grid h-8 w-8 place-items-center rounded-full border border-white/10 text-zinc-400 hover:text-white"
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
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                  </>
                ) : (
                  <>
                    <line x1="4" y1="6" x2="20" y2="6"></line>
                    <line x1="4" y1="12" x2="20" y2="12"></line>
                    <line x1="4" y1="18" x2="20" y2="18"></line>
                  </>
                )}
              </svg>
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="border-b border-white/10 bg-black/90 px-6 py-4 backdrop-blur-2xl md:hidden"
          >
            <ul className="flex flex-col gap-2">
              {navLinks.map(({ href, label }) => (
                <li key={href}>
                  <a
                    href={href}
                    onClick={(e) => handleNavClick(e, href, true)}
                    className="block rounded-lg px-3 py-2 text-sm font-medium text-zinc-300 touch-manipulation cursor-pointer select-none active:bg-white/10 active:text-white md:hover:bg-white/10 md:hover:text-white"
                  >
                    {label}
                  </a>
                </li>
              ))}
              <li className="pt-2 border-t border-white/10 flex items-center justify-between">
                <a
                  href="https://github.com/natibirhauz"
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-mono text-zinc-400 hover:text-white"
                >
                  GitHub: natibirhauz
                </a>
              </li>
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
