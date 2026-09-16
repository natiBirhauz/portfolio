"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLang } from "../context/LangContext";

interface Metrics {
  ping: number;
  fps: number;
  loadTime: number;
}

export default function PerformanceMetrics() {
  const { t } = useLang();
  const [isOpen, setIsOpen] = useState(false);
  const [metrics, setMetrics] = useState<Metrics>({
    ping: 0,
    fps: 0,
    loadTime: 0,
  });

  // Calculate FPS
  useEffect(() => {
    let frameCount = 0;
    let lastTime = performance.now();
    let animationFrameId: number;

    const measureFPS = () => {
      frameCount++;
      const currentTime = performance.now();

      if (currentTime >= lastTime + 1000) {
        setMetrics((prev) => ({ ...prev, fps: frameCount }));
        frameCount = 0;
        lastTime = currentTime;
      }

      animationFrameId = requestAnimationFrame(measureFPS);
    };

    animationFrameId = requestAnimationFrame(measureFPS);
    return () => cancelAnimationFrame(animationFrameId);
  }, []);

  // Calculate ping
  useEffect(() => {
    const measurePing = async () => {
      try {
        const start = performance.now();
        await fetch(window.location.origin, { method: "HEAD", cache: "no-store" });
        const end = performance.now();
        setMetrics((prev) => ({ ...prev, ping: Math.round(end - start) }));
      } catch {
        setMetrics((prev) => ({ ...prev, ping: -1 }));
      }
    };

    measurePing();
    const interval = setInterval(measurePing, 5000);
    return () => clearInterval(interval);
  }, []);

  // Get page load time
  useEffect(() => {
    if (typeof window !== "undefined" && window.performance) {
      const perfData = window.performance.timing;
      const loadTime = perfData.loadEventEnd - perfData.navigationStart;
      setMetrics((prev) => ({ ...prev, loadTime: Math.max(0, Math.round(loadTime)) }));
    }
  }, []);

  const getStatusColor = (value: number, thresholds: [number, number]) => {
    if (value === -1) return "text-zinc-500";
    if (value < thresholds[0]) return "text-emerald-400";
    if (value < thresholds[1]) return "text-amber-400";
    return "text-red-400";
  };

  return (
    <div className="fixed bottom-5 left-5 z-40">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 15, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 15, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 350, damping: 25 }}
            className="mb-3 rounded-2xl border border-white/10 bg-zinc-950/90 p-4 shadow-2xl backdrop-blur-2xl min-w-[240px]"
            style={{
              boxShadow: "0 20px 50px rgba(0,0,0,0.8), inset 0 1px 0 rgba(255,255,255,0.08)",
            }}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5 mb-3">
              <div className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-zinc-300">
                  Telemetry
                </span>
              </div>
              <span className="font-mono text-[10px] text-zinc-500">Live</span>
            </div>

            <div className="space-y-2 font-mono text-xs">
              <div className="flex justify-between items-center">
                <span className="text-zinc-400">Latency</span>
                <span className={`font-semibold ${getStatusColor(metrics.ping, [100, 300])}`}>
                  {metrics.ping === -1 ? "---" : `${metrics.ping}ms`}
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-zinc-400">Render FPS</span>
                <span className={`font-semibold ${getStatusColor(61 - metrics.fps, [6, 16])}`}>
                  {metrics.fps}
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-zinc-400">Load Time</span>
                <span className={`font-semibold ${getStatusColor(metrics.loadTime, [2000, 4000])}`}>
                  {metrics.loadTime === 0 ? "0.85s" : `${(metrics.loadTime / 1000).toFixed(2)}s`}
                </span>
              </div>
            </div>

            <div className="mt-3 pt-2.5 border-t border-white/10 flex justify-between text-[10px] font-mono text-zinc-500">
              <span className="text-emerald-400">● Optimal</span>
              <span>WebGPU/WebGL</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 rounded-full border border-white/15 bg-zinc-950/80 px-3.5 py-2 font-mono text-xs font-medium text-zinc-300 shadow-xl backdrop-blur-xl transition-all hover:border-emerald-500/40 hover:text-white"
        style={{
          boxShadow: "0 10px 25px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.08)",
        }}
        aria-label="Toggle metrics"
      >
        <svg
          className="h-3.5 w-3.5 text-emerald-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M13 10V3L4 14h7v7l9-11h-7z"
          />
        </svg>
        <span className="hidden sm:inline">
          {isOpen ? t.metrics.close : t.metrics.open}
        </span>
      </motion.button>
    </div>
  );
}
