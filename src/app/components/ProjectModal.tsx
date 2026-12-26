"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLang } from "../context/LangContext";

export interface ProjectModalData {
  index: string;
  title: string;
  highlight: string;
  images: readonly string[];
  link: string;
  git: string | null;
  download: string | null;
  hideViewProject: boolean;
  tags: readonly string[];
  challenge: string;
  architecture: string;
  impact: string;
}

interface Props {
  project: ProjectModalData | null;
  onClose: () => void;
}

export default function ProjectModal({ project, onClose }: Props) {
  const { lang, t } = useLang();
  const isHe = lang === "he";
  const [imgIdx, setImgIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    setImgIdx(0);
    setLightboxOpen(false);
  }, [project?.index]);

  useEffect(() => {
    if (!project) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (lightboxOpen) setLightboxOpen(false);
        else onClose();
      } else if (e.key === "ArrowRight") {
        setImgIdx((i) => (i + 1) % project.images.length);
      } else if (e.key === "ArrowLeft") {
        setImgIdx((i) => (i - 1 + project.images.length) % project.images.length);
      }
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [project, lightboxOpen, onClose]);

  const currentImg = project?.images[imgIdx] || project?.images[0] || "";

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            dir={isHe ? "rtl" : "ltr"}
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 14 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-3xl border border-white/15 bg-zinc-950/96 shadow-2xl"
            style={{
              boxShadow: "0 30px 80px rgba(0,0,0,0.9), inset 0 1px 0 rgba(255,255,255,0.1)",
            }}
          >
            {/* Interactive Multi-Screenshot Banner (Click to open Fullscreen Lightbox) */}
            <div
              onClick={() => currentImg && setLightboxOpen(true)}
              className="group relative aspect-[16/9] w-full overflow-hidden border-b border-white/10 bg-zinc-900 cursor-zoom-in"
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentImg}
                  initial={{ opacity: 0.25 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0.25 }}
                  transition={{ duration: 0.22 }}
                  className="absolute inset-0"
                >
                  <Image
                    src={currentImg}
                    alt={`${project.title} ${imgIdx + 1}`}
                    fill
                    sizes="(max-width: 768px) 100vw, 672px"
                    className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </motion.div>
              </AnimatePresence>
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/25 to-transparent" />

              {/* Subtle Expand Hint on Hover */}
              <div className="pointer-events-none absolute bottom-4 end-4 z-20 flex items-center gap-1.5 rounded-full border border-white/20 bg-black/70 px-3 py-1 text-[11px] font-medium text-zinc-100 opacity-0 backdrop-blur-md transition-opacity duration-200 group-hover:opacity-100">
                <span>🔍</span>
                <span>{isHe ? "לחץ להגדלה" : "Click to expand"}</span>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onClose();
                }}
                aria-label={isHe ? "סגור" : "Close"}
                className="absolute top-3.5 end-3.5 z-40 flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/65 text-zinc-200 backdrop-blur-md transition-colors hover:bg-black hover:text-white cursor-pointer"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>

              {project.images.length > 1 && (
                <div
                  dir="ltr"
                  onClick={(e) => e.stopPropagation()}
                  className="absolute top-3.5 start-3.5 z-40 flex items-center gap-1.5 rounded-full border border-white/15 bg-black/65 px-2 py-1 backdrop-blur-md"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setImgIdx((i) => (i - 1 + project.images.length) % project.images.length)
                    }
                    aria-label="Previous screenshot"
                    className="px-1 text-xs text-zinc-300 hover:text-white cursor-pointer"
                  >
                    ‹
                  </button>
                  {project.images.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setImgIdx(idx)}
                      aria-label={`Screenshot ${idx + 1}`}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        idx === imgIdx ? "w-5 accent-dot" : "w-1.5 bg-white/35 hover:bg-white/60"
                      }`}
                    />
                  ))}
                  <button
                    type="button"
                    onClick={() => setImgIdx((i) => (i + 1) % project.images.length)}
                    aria-label="Next screenshot"
                    className="px-1 text-xs text-zinc-300 hover:text-white cursor-pointer"
                  >
                    ›
                  </button>
                </div>
              )}

              <div className="pointer-events-none absolute bottom-4 inset-x-5 sm:inset-x-7">
                <span className="font-mono text-xs font-semibold accent-text">
                  {project.index} · {project.highlight}
                </span>
                <h3 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                  {project.title}
                </h3>
              </div>
            </div>

            {/* Technical Breakdown */}
            <div className="p-5 sm:p-7 space-y-5">
              <div className="grid grid-cols-1 gap-3.5">
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <div className="font-mono text-[11px] font-semibold uppercase tracking-wider accent-text mb-1.5">
                    {isHe ? "01 · האתגר" : "01 · The Challenge"}
                  </div>
                  <p className="text-sm text-zinc-200 leading-relaxed">{project.challenge}</p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <div className="font-mono text-[11px] font-semibold uppercase tracking-wider accent-text mb-1.5">
                    {isHe ? "02 · הארכיטקטורה" : "02 · Architecture"}
                  </div>
                  <p className="text-sm text-zinc-200 leading-relaxed">{project.architecture}</p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <div className="font-mono text-[11px] font-semibold uppercase tracking-wider accent-text mb-1.5">
                    {isHe ? "03 · תוצאה וערך" : "03 · Outcome & Impact"}
                  </div>
                  <p className="text-sm text-zinc-200 leading-relaxed">{project.impact}</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {project.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-white/12 bg-white/[0.04] px-3 py-1 font-mono text-xs text-zinc-300"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-white/10">
                {!project.hideViewProject && (
                  <a
                    href={project.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-5 text-xs font-bold text-black transition-all hover:bg-zinc-200 active:scale-95"
                  >
                    <span>{t.projects.viewProject}</span>
                    <span>↗</span>
                  </a>
                )}
                {project.git && (
                  <a
                    href={project.git}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-10 items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-5 text-xs font-semibold text-zinc-200 transition-all hover:border-white/30 hover:text-white active:scale-95"
                  >
                    <span>GitHub</span>
                    <span>↗</span>
                  </a>
                )}
                {project.download && (
                  <a
                    href={project.download}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-10 items-center gap-2 rounded-full border border-amber-500/40 bg-amber-500/15 px-5 text-xs font-bold text-amber-300 transition-all hover:bg-amber-500/25 active:scale-95"
                  >
                    <span>{t.projects.play}</span>
                    <span>▶</span>
                  </a>
                )}
              </div>
            </div>
          </motion.div>

          {/* Fullscreen HD Lightbox */}
          <AnimatePresence>
            {lightboxOpen && currentImg && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxOpen(false);
                }}
                className="fixed inset-0 z-[70] flex items-center justify-center bg-black/92 p-4 sm:p-8 backdrop-blur-md cursor-zoom-out"
              >
                <div
                  className="relative w-full max-w-6xl max-h-[90vh] aspect-[16/9]"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Image
                    src={currentImg}
                    alt={`${project.title} full view`}
                    fill
                    sizes="95vw"
                    className="object-contain rounded-xl"
                  />
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(false)}
                    aria-label={isHe ? "סגור תצוגה מוגדלת" : "Close fullscreen preview"}
                    className="absolute -top-3 -end-3 flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-zinc-900/90 text-white hover:bg-zinc-800 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
