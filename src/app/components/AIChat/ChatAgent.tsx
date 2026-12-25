"use client";

import Image from "next/image";
import React, { useState, useRef, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import { useLang } from "../../context/LangContext";

type Msg = { role: "user" | "assistant"; content: string; ts?: string };

const LINK_REGEX = /(https?:\/\/[^\s)<>]+|[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g;

function renderFormattedText(raw: string): React.ReactNode {
  const clean = raw.replace(/\*\*/g, "").replace(/\*/g, "");
  const parts = clean.split(LINK_REGEX);

  return parts.map((part, idx) => {
    if (!part) return null;
    if (part.startsWith("http://") || part.startsWith("https://")) {
      const match = part.match(/^(.*?)([.,;:!?]+)?$/);
      const url = match?.[1] || part;
      const trail = match?.[2] || "";
      return (
        <React.Fragment key={idx}>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            dir="ltr"
            className="inline-block underline underline-offset-2 accent-text hover:opacity-80 transition-opacity break-all"
          >
            {url}
          </a>
          {trail}
        </React.Fragment>
      );
    }
    if (/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(part)) {
      return (
        <a
          key={idx}
          href={`mailto:${part}`}
          dir="ltr"
          className="inline-block underline underline-offset-2 accent-text hover:opacity-80 transition-opacity"
        >
          {part}
        </a>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function getSmartFollowUps(lastAssistantText: string, isHe: boolean): string[] {
  const lower = lastAssistantText.toLowerCase();
  if (lower.includes("datamap")) {
    return isHe
      ? ["ספר גם על EmotionFlow", "מה הניסיון הצבאי של נתי?", "איך ליצור קשר?"]
      : ["Tell me about EmotionFlow", "What is Nati's military leadership background?", "How can I contact Nati?"];
  }
  if (lower.includes("emotionflow") || lower.includes("openbars")) {
    return isHe
      ? ["איך נבנה DataMap?", "מה ההשכלה של נתי?", "למה לגייס את נתי?"]
      : ["How was DataMap built?", "Tell me about Nati's education", "Why hire Nati?"];
  }
  if (lower.includes("nati4455@gmail.com") || lower.includes("linkedin")) {
    return isHe
      ? ["ספר על הפרויקטים הבולטים", "איך נבנה האתר הזה?"]
      : ["Show me Nati's flagship projects", "How was this portfolio built?"];
  }
  return isHe
    ? ["ספר על OpenBars", "איך נבנה האתר הזה?", "איך ליצור קשר עם נתי?"]
    : ["Tell me about OpenBars", "How was this portfolio built?", "How can I reach Nati?"];
}

export default function ChatAgent() {
  const { lang } = useLang();
  const isHe = lang === "he";
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const scrollToBottom = () => {
    const el = messagesContainerRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages.length]);

  const initialPrompts = useMemo(
    () =>
      isHe
        ? [
            "מה היכולות העיקריות של נתי?",
            "ספר על הניסיון שלו ב-AI ו-LangGraph",
            "איך נבנה DataMap ומה תפקיד ה-RAG?",
            "איך ליצור קשר עם נתי?",
          ]
        : [
            "What are Nati's core AI & Full-Stack skills?",
            "Tell me about Nati's background & experience",
            "How was DataMap built and what role does RAG play?",
            "How can I contact Nati?",
          ],
    [isHe]
  );

  const suggestedPrompts = useMemo(() => {
    if (messages.length === 0) return initialPrompts;
    const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant" && m.content);
    if (!lastAssistant) return initialPrompts;
    return getSmartFollowUps(lastAssistant.content, isHe);
  }, [messages, initialPrompts, isHe]);

  const [placeholder, setPlaceholder] = useState("");
  useEffect(() => {
    const phrases = isHe
      ? [
          "שאל על הסטאק של נתי...",
          "איך נבנה DataMap...",
          "ספר על התואר השני ב-AI...",
          "איך נבנה האתר הזה?",
        ]
      : [
          "Ask about Nati's tech stack...",
          "Ask how DataMap uses RAG...",
          "Ask about his M.Sc. in A.I....",
          "Ask how this portfolio was built...",
        ];
    let i = 0;
    setPlaceholder(phrases[0]);
    const iv = setInterval(() => {
      i = (i + 1) % phrases.length;
      setPlaceholder(phrases[i]);
    }, 3400);
    return () => clearInterval(iv);
  }, [isHe]);

  const stopGenerating = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setLoading(false);
    // Clean up empty assistant bubble if stopped before first token arrived
    setMessages((prev) => {
      if (prev.length > 0 && prev[prev.length - 1].role === "assistant" && !prev[prev.length - 1].content.trim()) {
        return prev.slice(0, -1);
      }
      return prev;
    });
  };

  const clearChat = () => {
    stopGenerating();
    setMessages([]);
  };

  const copyMessage = async (text: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(text.replace(/\*\*/g, "").replace(/\*/g, ""));
      setCopiedIndex(idx);
      setTimeout(() => setCopiedIndex(null), 1600);
    } catch {
      // clipboard unavailable
    }
  };

  const send = async (overrideInput?: string) => {
    if (loading) return;
    const payload = overrideInput !== undefined ? overrideInput : input;
    const trimmed = payload.trim();
    if (!trimmed) return;

    const userMsg: Msg = { role: "user", content: trimmed, ts: new Date().toISOString() };
    const outgoing = [...messages, userMsg];
    setMessages([...outgoing, { role: "assistant", content: "", ts: new Date().toISOString() }]);
    setInput("");
    setLoading(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const res = await fetch("/api/ai-agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: outgoing }),
        signal: controller.signal,
      });

      if (!res.ok) {
        let errorMsg = isHe
          ? "שירות Nati-Bot עמוס כרגע. אנא נסה שוב בעוד רגע או פנה לנתי ישירות: nati4455@gmail.com"
          : "Nati-Bot is busy right now. Please try again shortly or email Nati at nati4455@gmail.com";
        try {
          const errData = await res.json();
          if (errData?.error === "rate_limited") {
            errorMsg = isHe
              ? "נשלחו יותר מדי הודעות בזמן קצר. אנא המתן מעט ונסה שוב."
              : "Rate limit reached. Please wait a bit before sending another message.";
          }
        } catch {
          // ignore
        }
        setMessages((m) => {
          const copy = [...m];
          copy[copy.length - 1] = {
            role: "assistant",
            content: errorMsg,
            ts: new Date().toISOString(),
          };
          return copy;
        });
        return;
      }

      if (!res.body) {
        const txt = await res.text();
        setMessages((m) => {
          const copy = [...m];
          copy[copy.length - 1] = { role: "assistant", content: txt, ts: new Date().toISOString() };
          return copy;
        });
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let done = false;
      let buffer = "";
      const contentType = res.headers.get("content-type") || "";
      const isSSE = contentType.includes("event-stream");

      while (!done) {
        const { value, done: d } = await reader.read();
        done = d;
        if (!value) continue;
        const chunk = decoder.decode(value, { stream: true });

        if (isSSE || chunk.includes("data:")) {
          buffer += chunk;
          let splitIndex: number;
          while ((splitIndex = buffer.indexOf("\n\n")) !== -1) {
            const event = buffer.slice(0, splitIndex);
            buffer = buffer.slice(splitIndex + 2);
            const lines = event.split("\n");
            for (const line of lines) {
              if (!line.startsWith("data:")) continue;
              const data = line.replace(/^data:\s*/, "").trim();
              if (data === "[DONE]") {
                done = true;
                break;
              }
              try {
                const parsed = JSON.parse(data);
                const text =
                  parsed.choices?.[0]?.delta?.content ||
                  parsed.choices?.[0]?.message?.content ||
                  "";
                if (text) {
                  setMessages((m) => {
                    const copy = [...m];
                    const last = copy[copy.length - 1];
                    copy[copy.length - 1] = {
                      role: "assistant",
                      content: (last?.content || "") + text,
                      ts: new Date().toISOString(),
                    };
                    return copy;
                  });
                }
              } catch {
                // ignore malformed chunk
              }
            }
            scrollToBottom();
          }
        } else {
          setMessages((m) => {
            const copy = [...m];
            const last = copy[copy.length - 1];
            copy[copy.length - 1] = {
              role: "assistant",
              content: (last?.content || "") + chunk,
              ts: new Date().toISOString(),
            };
            return copy;
          });
          scrollToBottom();
        }
      }
    } catch (err) {
      if ((err as Error)?.name === "AbortError") return;
      const friendlyErr = isHe
        ? "אירעה שגיאת תקשורת זמנית. אנא נסה שוב או פנה לנתי ישירות: nati4455@gmail.com"
        : "Temporary connection issue. Please try again or reach Nati directly at nati4455@gmail.com";
      setMessages((m) => {
        const copy = [...m];
        copy[copy.length - 1] = {
          role: "assistant",
          content: friendlyErr,
          ts: new Date().toISOString(),
        };
        return copy;
      });
    } finally {
      abortControllerRef.current = null;
      setLoading(false);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto">
      <div className="relative rounded-2xl border border-white/12 bg-zinc-950/85 p-4 sm:p-6 md:p-8 backdrop-blur-md shadow-2xl">
        <span className="canvas-crosshair -top-[6px] -left-[6px]" />
        <span className="canvas-crosshair -top-[6px] -right-[6px]" />
        <span className="canvas-crosshair -bottom-[6px] -left-[6px]" />
        <span className="canvas-crosshair -bottom-[6px] -right-[6px]" />

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3.5">
            <div className="relative h-12 w-12 sm:h-14 sm:w-14 shrink-0 overflow-hidden rounded-2xl border accent-surface bg-zinc-900 shadow-md">
              <Image
                src="/nati-avatar.webp"
                alt="Nati-Bot"
                width={56}
                height={56}
                className="h-full w-full object-cover"
              />
              <span className="absolute bottom-0.5 right-0.5 h-3 w-3 rounded-full border-2 border-zinc-950 accent-dot" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-mono text-base sm:text-lg font-bold text-white tracking-tight">
                  Nati-Bot
                </h3>
                <span className="rounded-full border accent-surface px-2 py-0.5 font-mono text-[10px]">
                  {isHe ? "עוזר AI" : "AI Copilot"}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-zinc-400">
                {isHe
                  ? "העוזר החכם לשאלות על נתי, הפרויקטים והניסיון ב-AI."
                  : "Interactive agent trained on Nati's projects, experience, and AI architecture."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={clearChat}
                className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[10px] text-zinc-400 transition-colors hover:border-white/25 hover:text-white cursor-pointer"
              >
                {isHe ? "נקה שיחה" : "Clear"}
              </button>
            )}
            <div className="hidden sm:flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 font-mono text-[10px] text-zinc-400">
              <span className="inline-block h-1.5 w-1.5 rounded-full accent-dot" />
              <span>{isHe ? "RAG פעיל" : "RAG Active"}</span>
            </div>
          </div>
        </div>

        {/* Message Thread */}
        <div
          ref={messagesContainerRef}
          className="my-4 flex flex-col gap-3 max-h-[380px] min-h-[220px] overflow-y-auto rounded-xl border border-white/8 bg-black/45 p-3.5 sm:p-4"
        >
          {messages.length === 0 && (
            <div className="m-auto text-center py-8 px-2">
              <div className="font-mono text-[11px] uppercase tracking-widest accent-text">
                {isHe ? "מוכן לשיחה" : "Ready to chat"}
              </div>
              <p className="mt-2 text-sm text-zinc-400 max-w-md mx-auto">
                {isHe
                  ? "בחר אחת מהשאלות המהירות למטה או כתוב כל שאלה על הפרויקטים, הסטאק, התואר השני או הניסיון של נתי."
                  : "Pick a quick prompt below or ask anything about Nati's projects, LLM pipelines, M.Sc. studies, or experience."}
              </p>
            </div>
          )}

          {messages.map((m, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18 }}
              className={`group max-w-[90%] sm:max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                m.role === "user"
                  ? "ms-auto border accent-surface"
                  : "me-auto border border-white/10 bg-zinc-900/95 text-zinc-200"
              }`}
            >
              <div className="whitespace-pre-wrap font-sans break-words">
                {m.content ? (
                  renderFormattedText(m.content)
                ) : m.role === "assistant" && loading ? (
                  <div className="flex items-center gap-1.5 py-1">
                    <span className="h-2 w-2 rounded-full accent-dot animate-bounce" />
                    <span className="h-2 w-2 rounded-full accent-dot animate-bounce [animation-delay:0.15s]" />
                    <span className="h-2 w-2 rounded-full accent-dot animate-bounce [animation-delay:0.3s]" />
                  </div>
                ) : null}
              </div>

              {m.content && (
                <div className="mt-2 flex items-center justify-between gap-3">
                  {m.role === "assistant" ? (
                    <button
                      type="button"
                      onClick={() => copyMessage(m.content, i)}
                      className="font-mono text-[10px] text-zinc-500 hover:text-white transition-colors cursor-pointer"
                    >
                      {copiedIndex === i
                        ? isHe
                          ? "✓ הועתק"
                          : "✓ Copied"
                        : isHe
                        ? "העתק"
                        : "Copy"}
                    </button>
                  ) : (
                    <span />
                  )}
                  {m.ts && (
                    <span className="font-mono text-[9px] text-zinc-500">
                      {new Date(m.ts).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  )}
                </div>
              )}
            </motion.div>
          ))}
        </div>

        {/* Dynamic Context-Aware Quick / Follow-up Prompts + Input */}
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {suggestedPrompts.map((p) => (
              <button
                key={p}
                type="button"
                disabled={loading}
                onClick={() => send(p)}
                className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-zinc-300 transition-all accent-hover-border hover:text-white disabled:opacity-50 cursor-pointer"
              >
                {p}
              </button>
            ))}
          </div>

          <div className="relative rounded-xl border border-white/12 bg-black/65 p-1.5 transition-all focus-within:border-white/30">
            <textarea
              ref={textareaRef}
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder={placeholder}
              className="w-full resize-none bg-transparent p-2 font-sans text-sm text-zinc-100 placeholder-zinc-500 outline-none"
            />
            <div className="flex items-center justify-between px-2 pb-1">
              <span className="hidden sm:inline font-mono text-[10px] text-zinc-500">
                {isHe ? (
                  <>
                    לחץ{" "}
                    <kbd className="rounded border border-white/15 px-1 py-0.5 text-[9px]">
                      Enter ↵
                    </kbd>{" "}
                    לשליחה
                  </>
                ) : (
                  <>
                    Press{" "}
                    <kbd className="rounded border border-white/15 px-1 py-0.5 text-[9px]">
                      Enter ↵
                    </kbd>{" "}
                    to send
                  </>
                )}
              </span>

              {loading ? (
                <button
                  type="button"
                  onClick={stopGenerating}
                  className="ms-auto flex h-8 items-center gap-1.5 rounded-lg border border-red-400/40 bg-red-500/15 px-3 font-mono text-xs font-semibold text-red-200 transition-all hover:bg-red-500/25 cursor-pointer"
                >
                  <span>■</span>
                  <span>{isHe ? "עצור" : "Stop"}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => send()}
                  disabled={!input.trim()}
                  className={`ms-auto flex h-8 items-center gap-1.5 rounded-lg px-3.5 font-mono text-xs font-semibold transition-all ${
                    input.trim()
                      ? "accent-chip-active shadow-lg hover:opacity-90 active:scale-95 cursor-pointer"
                      : "cursor-not-allowed bg-white/5 text-zinc-500"
                  }`}
                >
                  <span>{isHe ? "שלח" : "Send"}</span>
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
                    <path d="m5 12 7-7 7 7" />
                    <path d="M12 19V5" />
                  </svg>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
