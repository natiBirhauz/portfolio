"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";

interface Props {
  text: string;
  isHe: boolean;
}

interface KnowledgeNode {
  id: string;
  labelHe: string;
  labelEn: string;
  keywords: RegExp;
}

const NODES: KnowledgeNode[] = [
  {
    id: "ai",
    labelHe: "AI · RAG · LLM",
    labelEn: "AI · RAG · LLM",
    keywords: /ai|rag|llm|langgraph|pytorch|tensorflow|datamap|emotion|בינה|מודל|סוכן|נוירונ|למידת|מחקר|תואר/i,
  },
  {
    id: "fullstack",
    labelHe: "Full-Stack",
    labelEn: "Full-Stack",
    keywords: /react|next|python|fastapi|type|js|openbars|web|ui|ux|קוד|אתר|פיתוח|סטאק|כישור|טכנולוג/i,
  },
  {
    id: "projects",
    labelHe: "פרויקטים",
    labelEn: "Projects",
    keywords: /datamap|emotion|openbars|ballstrike|תמצא|פרויקט|בנה|משחק|דמו|project|build|game/i,
  },
  {
    id: "control",
    labelHe: "שליטה באתר",
    labelEn: "Live Control",
    keywords: /שנה|החלף|רקע|צבע|אדום|סגול|כחול|ירוק|זהב|מטריקס|גשם|כוכב|פיצוץ|זיקוק|שחק|הפתע|switch|change|color|red|matrix|stars|play|boom/i,
  },
  {
    id: "leadership",
    labelHe: "חושן · תעשייה",
    labelEn: "IDF · Industry",
    keywords: /חושן|צבא|מילואים|רפאל|אלביט|רשת|אבטחה|cisco|juniper|comm-it|idf|military|network|hire|גיוס|ניסיון|קשר/i,
  },
];

export default function TokenAttentionPanel({ text, isHe }: Props) {
  const sample =
    text.trim() ||
    (isHe
      ? "שנה רקע לגשם קוד וספר על RAG ב-DataMap"
      : "Switch to Code Rain and explain RAG in DataMap");

  const { tokens, weights, topNode } = useMemo(() => {
    const rawTokens = sample
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 7);

    // Compute per-token attention scores to each RAG knowledge cluster
    const matrix: number[][] = rawTokens.map((tok) => {
      const scores = NODES.map((node) => {
        if (node.keywords.test(tok)) return 0.92;
        if (tok.length >= 4 && node.keywords.test(sample)) return 0.36;
        return 0.14;
      });
      return scores;
    });

    const nodeTotals = NODES.map((node, ni) => {
      const sum = matrix.reduce((acc, row) => acc + row[ni], 0);
      return { node, score: sum / Math.max(1, rawTokens.length) };
    }).sort((a, b) => b.score - a.score);

    return {
      tokens: rawTokens,
      weights: matrix,
      topNode: nodeTotals[0],
    };
  }, [sample]);

  const tokenCount = Math.max(1, tokens.length);
  const topPct = Math.min(99, Math.round((topNode?.score ?? 0.5) * 100));

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.2 }}
      className="overflow-hidden"
    >
      <div
        dir="ltr"
        className="mt-3 rounded-xl border border-white/10 bg-black/55 p-3.5"
      >
        <div
          dir={isHe ? "rtl" : "ltr"}
          className="flex flex-wrap items-center justify-between gap-2 text-[11px] mb-2.5"
        >
          <span className="font-mono font-semibold accent-text">
            {isHe ? "🧠 מפת Token Attention חיה (RAG)" : "🧠 Live RAG Token Attention Map"}
          </span>
          <span className="font-mono text-zinc-400">
            {isHe
              ? `טוקנים: ${tokens.length} · התאמה מובילה: ${topNode.node.labelHe} (${topPct}%)`
              : `Tokens: ${tokens.length} · Top Route: ${topNode.node.labelEn} (${topPct}%)`}
          </span>
        </div>

        {/* Top Row: Live Token Pills */}
        <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${tokenCount}, minmax(0, 1fr))` }}>
          {tokens.map((tok, ti) => {
            const maxW = Math.max(...weights[ti]);
            const hot = maxW >= 0.8;
            return (
              <div
                key={`${tok}-${ti}`}
                className={`truncate rounded-lg border px-1.5 py-1 text-center font-mono text-[11px] transition-colors ${
                  hot
                    ? "accent-surface font-semibold shadow-sm"
                    : "border-white/10 bg-white/[0.03] text-zinc-400"
                }`}
                title={tok}
              >
                {tok}
              </div>
            );
          })}
        </div>

        {/* Middle: Glowing SVG Attention Connections */}
        <svg
          viewBox="0 0 1000 72"
          preserveAspectRatio="none"
          className="my-1 h-12 w-full overflow-visible"
          aria-hidden="true"
        >
          {tokens.map((_, ti) => {
            const x1 = ((ti + 0.5) / tokenCount) * 1000;
            return NODES.map((node, ni) => {
              const w = weights[ti][ni];
              if (w < 0.25) return null;
              const x2 = ((ni + 0.5) / NODES.length) * 1000;
              const strong = w >= 0.8;
              return (
                <path
                  key={`${ti}-${node.id}`}
                  d={`M ${x1} 2 C ${x1} 36, ${x2} 36, ${x2} 70`}
                  fill="none"
                  stroke={strong ? "var(--accent-light)" : "var(--accent)"}
                  strokeWidth={strong ? 2.6 : 1.1}
                  strokeOpacity={strong ? 0.85 : 0.24}
                />
              );
            });
          })}
        </svg>

        {/* Bottom Row: RAG Knowledge / Action Nodes */}
        <div className="grid grid-cols-5 gap-1.5">
          {NODES.map((node, ni) => {
            const isTop = topNode.node.id === node.id;
            const avg =
              weights.reduce((acc, row) => acc + row[ni], 0) / Math.max(1, tokens.length);
            const active = isTop || avg >= 0.35;
            return (
              <div
                key={node.id}
                className={`truncate rounded-lg border px-1 py-1 text-center font-mono text-[9px] sm:text-[10px] transition-all ${
                  isTop
                    ? "accent-chip-active font-bold shadow-sm"
                    : active
                    ? "accent-surface"
                    : "border-white/8 bg-white/[0.02] text-zinc-500"
                }`}
              >
                {isHe ? node.labelHe : node.labelEn}
              </div>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}
