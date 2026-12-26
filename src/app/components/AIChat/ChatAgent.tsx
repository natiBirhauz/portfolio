"use client";

import Image from "next/image";
import React, { useState, useRef, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLang } from "../../context/LangContext";
import TokenAttentionPanel from "./TokenAttentionPanel";
import {
  BotAction,
  describeBotAction,
  dispatchBotAction,
  parseBotActions,
  stripPartialActionTag,
} from "../../lib/botActions";

type Msg = {
  role: "user" | "assistant";
  content: string;
  ts?: string;
  actions?: BotAction[];
};

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const LINK_REGEX = /(https?:\/\/[^\s)<>]+|[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g;

function renderFormattedText(raw: string): React.ReactNode {
  const clean = stripPartialActionTag(raw).replace(/\*\*/g, "").replace(/\*/g, "");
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
      ? ["פתח פירוט טכני על DataMap", "ספר גם על EmotionFlow", "איך ליצור קשר?"]
      : ["Open DataMap Case Study", "Tell me about EmotionFlow", "How can I contact Nati?"];
  }
  if (lower.includes("emotionflow") || lower.includes("openbars")) {
    return isHe
      ? ["שנה רקע לגשם קוד", "איך נבנה DataMap?", "למה לגייס את נתי?"]
      : ["Switch background to Code Rain", "How was DataMap built?", "Why hire Nati?"];
  }
  if (lower.includes("nati4455@gmail.com") || lower.includes("linkedin")) {
    return isHe
      ? ["תראה לי את הפרויקטים", "יש סודות באתר?"]
      : ["Show me the projects", "Any hidden Easter eggs?"];
  }
  return isHe
    ? ["שנה צבע לסגול והפעל גשם קוד", "תראה לי את הפרויקטים", "יש סודות באתר?"]
    : ["Switch to Purple & Code Rain", "Show me the projects", "Any hidden Easter eggs?"];
}

export default function ChatAgent() {
  const { lang } = useLang();
  const isHe = lang === "he";
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [showBrain, setShowBrain] = useState(false);

  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  // Detect browser Web Speech API support
  useEffect(() => {
    if (typeof window === "undefined") return;
    const win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    setVoiceSupported(Boolean(win.SpeechRecognition || win.webkitSpeechRecognition));
    return () => {
      recognitionRef.current?.stop();
      abortControllerRef.current?.abort();
    };
  }, []);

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
            "מה מייחד את נתי כמהנדס AI?",
            "שנה רקע לגשם קוד וצבע לאדום 🎨",
            "בוא נשחק משחק ארקייד 🎯",
            "איך נבנה DataMap ומה תפקיד ה-RAG?",
          ]
        : [
            "What makes Nati stand out as an AI engineer?",
            "Switch to Code Rain & Red 🎨",
            "Launch arcade game 🎯",
            "How was DataMap built and what role does RAG play?",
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
          "נסה: 'שנה רקע לגשם קוד' או 'תעשה פיצוץ'...",
          "איך נבנה DataMap...",
          "דבר איתי גם במיקרופון 🎙️",
        ]
      : [
          "Ask about Nati's tech stack...",
          "Try: 'Switch to Code Rain' or 'Show me projects'...",
          "Ask how DataMap uses RAG...",
          "Or tap the mic to talk 🎙️",
        ];
    let i = 0;
    setPlaceholder(phrases[0]);
    const iv = setInterval(() => {
      i = (i + 1) % phrases.length;
      setPlaceholder(phrases[i]);
    }, 3400);
    return () => clearInterval(iv);
  }, [isHe]);

  const toggleVoice = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) return;

    try {
      const rec = new SpeechRec();
      rec.lang = isHe ? "he-IL" : "en-US";
      rec.interimResults = true;
      rec.continuous = false;

      rec.onresult = (event) => {
        let transcript = "";
        for (let i = 0; i < event.results.length; i++) {
          transcript += event.results[i][0]?.transcript || "";
        }
        setInput(transcript.trim());
      };

      rec.onerror = () => setListening(false);
      rec.onend = () => {
        setListening(false);
        textareaRef.current?.focus();
      };

      recognitionRef.current = rec;
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
    }
  };

  const stopGenerating = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setLoading(false);
    setMessages((prev) => {
      if (
        prev.length > 0 &&
        prev[prev.length - 1].role === "assistant" &&
        !prev[prev.length - 1].content.trim()
      ) {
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
      const { cleanText } = parseBotActions(text);
      await navigator.clipboard.writeText(cleanText.replace(/\*\*/g, "").replace(/\*/g, ""));
      setCopiedIndex(idx);
      setTimeout(() => setCopiedIndex(null), 1600);
    } catch {
      // clipboard unavailable
    }
  };

  const finalizeAssistantMessage = (rawFullText: string) => {
    const { cleanText, actions } = parseBotActions(rawFullText);
    setMessages((m) => {
      const copy = [...m];
      copy[copy.length - 1] = {
        role: "assistant",
        content: cleanText,
        ts: new Date().toISOString(),
        actions: actions.length > 0 ? actions : undefined,
      };
      return copy;
    });

    // Execute every agent UI control command live on the page!
    actions.forEach((act, idx) => {
      setTimeout(() => dispatchBotAction(act), idx * 140);
    });
    requestAnimationFrame(scrollToBottom);
  };

  const send = async (overrideInput?: string) => {
    if (loading) return;
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
    }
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
    let accumulated = "";

    try {
      const res = await fetch("/api/ai-agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: outgoing.map((m) => ({ role: m.role, content: m.content })),
        }),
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
        finalizeAssistantMessage(txt);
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
                  accumulated += text;
                  const snapshot = accumulated;
                  setMessages((m) => {
                    const copy = [...m];
                    copy[copy.length - 1] = {
                      role: "assistant",
                      content: snapshot,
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
          accumulated += chunk;
          const snapshot = accumulated;
          setMessages((m) => {
            const copy = [...m];
            copy[copy.length - 1] = {
              role: "assistant",
              content: snapshot,
              ts: new Date().toISOString(),
            };
            return copy;
          });
          scrollToBottom();
        }
      }

      if (accumulated) {
        finalizeAssistantMessage(accumulated);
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

  const lastUserPrompt = useMemo(() => {
    const found = [...messages].reverse().find((m) => m.role === "user");
    return found?.content || "";
  }, [messages]);

  return (
    <div className="w-full max-w-4xl mx-auto">
      <div className="conic-border-beam relative rounded-2xl border border-white/12 bg-zinc-950/86 p-4 sm:p-6 md:p-8 backdrop-blur-md shadow-2xl">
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
                  {isHe ? "שולט באתר ⚡" : "Live Agent ⚡"}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-zinc-400">
                {isHe
                  ? "שאל על נתי והפרויקטים — או בקש ממני לשנות צבע, רקע או להפעיל משחק!"
                  : "Ask about Nati & projects — or tell me to switch colors, backgrounds, or launch a game!"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowBrain((v) => !v)}
              className={`rounded-full border px-2.5 py-1 font-mono text-[10px] font-semibold transition-all cursor-pointer ${
                showBrain
                  ? "accent-surface shadow-sm"
                  : "border-white/12 bg-white/[0.04] text-zinc-300 hover:border-white/25 hover:text-white"
              }`}
            >
              {isHe ? "🧠 מוח ה-AI" : "🧠 Attention"}
            </button>
            {messages.length > 0 && (
              <button
                type="button"
                onClick={clearChat}
                className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[10px] text-zinc-400 transition-colors hover:border-white/25 hover:text-white cursor-pointer"
              >
                {isHe ? "נקה שיחה" : "Clear"}
              </button>
            )}
          </div>
        </div>

        {/* #9 — Interactive AI Token Attention Visualizer right inside NATI-BOT */}
        <AnimatePresence>
          {showBrain && (
            <TokenAttentionPanel text={input || lastUserPrompt} isHe={isHe} />
          )}
        </AnimatePresence>

        {/* Message Thread */}
        <div
          ref={messagesContainerRef}
          className="my-4 flex flex-col gap-3 max-h-[380px] min-h-[220px] overflow-y-auto rounded-xl border border-white/8 bg-black/45 p-3.5 sm:p-4"
        >
          {messages.length === 0 && (
            <div className="m-auto text-center py-8 px-2">
              <div className="font-mono text-[11px] uppercase tracking-widest accent-text">
                {isHe ? "מוכן לשיחה ולפעולה" : "Ready to chat & act"}
              </div>
              <p className="mt-2 text-sm text-zinc-400 max-w-md mx-auto">
                {isHe
                  ? "בחר שאלה למטה, כתוב בקשה כמו 'שנה צבע לסגול' או 'תראה לי את הפרויקטים' — או לחץ על המיקרופון."
                  : "Pick a prompt below, try 'Switch to Code Rain' or 'Show me projects' — or tap the mic."}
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

              {/* Executed Live Action Pills */}
              {m.actions && m.actions.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {m.actions.map((act, aIdx) => (
                    <span
                      key={aIdx}
                      className="inline-flex items-center gap-1 rounded-full border accent-surface px-2.5 py-0.5 font-mono text-[10px] font-semibold"
                    >
                      <span>⚡</span>
                      <span>{describeBotAction(act, isHe)}</span>
                    </span>
                  ))}
                </div>
              )}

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

        {/* Dynamic Follow-up Prompts + Voice/Text Input */}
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
              placeholder={
                listening
                  ? isHe
                    ? "מקשיב לך... דבר עכשיו 🎙️"
                    : "Listening... speak now 🎙️"
                  : placeholder
              }
              className="w-full resize-none bg-transparent p-2 font-sans text-sm text-zinc-100 placeholder-zinc-500 outline-none"
            />
            <div className="flex items-center justify-between gap-2 px-2 pb-1">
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

              <div className="ms-auto flex items-center gap-1.5">
                {voiceSupported && !loading && (
                  <button
                    type="button"
                    onClick={toggleVoice}
                    title={
                      listening
                        ? isHe
                          ? "עצור הקלטה"
                          : "Stop listening"
                        : isHe
                        ? "דבר במיקרופון"
                        : "Voice input"
                    }
                    className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-all cursor-pointer ${
                      listening
                        ? "border-red-400/70 bg-red-500/20 text-red-300 animate-pulse"
                        : "border-white/12 bg-white/[0.04] text-zinc-300 hover:border-white/25 hover:text-white"
                    }`}
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v3" />
                    </svg>
                  </button>
                )}

                {loading ? (
                  <button
                    type="button"
                    onClick={stopGenerating}
                    className="flex h-8 items-center gap-1.5 rounded-lg border border-red-400/40 bg-red-500/15 px-3 font-mono text-xs font-semibold text-red-200 transition-all hover:bg-red-500/25 cursor-pointer"
                  >
                    <span>■</span>
                    <span>{isHe ? "עצור" : "Stop"}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => send()}
                    disabled={!input.trim()}
                    className={`flex h-8 items-center gap-1.5 rounded-lg px-3.5 font-mono text-xs font-semibold transition-all ${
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
    </div>
  );
}
