"use client";

import Image from "next/image";
import React, { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { useLang } from "../../context/LangContext";

type Msg = { role: "user" | "assistant"; content: string; ts?: string };

export default function ChatAgent() {
  const { lang } = useLang();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const scrollToBottom = () => {
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
    }
  };

  const appendMessage = (m: Msg) => {
    setMessages((s) => [...s, m]);
    setTimeout(scrollToBottom, 50);
  };

  const quickPrompts =
    lang === "he"
      ? [
          "מה היכולות העיקריות של נתנאל בירהאוז?",
          "ספר על ניסיונו וכישוריו של נתנאל בתחום ה-AI",
          "איך נבנה DataMap ומה התפקיד של RAG בפרויקט?",
        ]
      : [
          "What are Netanel's (Nati) core AI & software skills?",
          "Tell me about Nati's background and experience",
          "How was DataMap built and what role does RAG play?",
        ];

  const [placeholder, setPlaceholder] = useState("");
  useEffect(() => {
    const phrases =
      lang === "he"
        ? ["שאל על הסטאק של נתי...", "איך נבנה DataMap...", "ספר על מחקר התואר השני ב-AI..."]
        : [
            "Ask about Nati's tech stack...",
            "Ask how I architected DataMap...",
            "Ask about my M.Sc. in AI...",
          ];
    let i = 0;
    setPlaceholder(phrases[0]);
    const iv = setInterval(() => {
      i = (i + 1) % phrases.length;
      setPlaceholder(phrases[i]);
    }, 3200);
    return () => clearInterval(iv);
  }, [lang]);

  const send = async (overrideInput?: string) => {
    const payload = overrideInput !== undefined ? overrideInput : input;
    const trimmed = payload.trim();
    if (!trimmed) return;
    const userMsg: Msg = { role: "user", content: trimmed, ts: new Date().toISOString() };
    const outgoing = [...messages, userMsg];
    appendMessage(userMsg);
    setInput("");
    setLoading(true);

    appendMessage({ role: "assistant", content: "", ts: new Date().toISOString() });

    try {
      const res = await fetch("/api/ai-agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: outgoing }),
      });

      if (!res.ok) {
        let errorMsg =
          lang === "he"
            ? "שירות Nati-Bot עמוס כרגע. אנא נסה שוב בעוד מספר רגעים או פנה לנתי ישירות במייל: nati4455@gmail.com"
            : "Nati-Bot is experiencing high traffic. Please try again shortly or reach out to Nati at nati4455@gmail.com";
        try {
          const errData = await res.json();
          if (errData?.error === "rate_limited") {
            errorMsg =
              lang === "he"
                ? "נשלחו יותר מדי הודעות בזמן קצר. אנא המתן מעט."
                : "Rate limit reached. Please wait a short while before sending another message.";
          }
        } catch {
          // ignore
        }
        setMessages((m) => {
          const copy = [...m];
          copy[copy.length - 1] = { role: "assistant", content: errorMsg, ts: new Date().toISOString() };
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
          let splitIndex;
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
                const delta = parsed.choices?.[0]?.delta;
                const text = delta?.content || parsed.choices?.[0]?.message?.content || "";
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
                // ignore parse errors for chunks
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
    } catch {
      const friendlyErr =
        lang === "he"
          ? "אירעה שגיאת תקשורת זמנית. אנא נסה שוב או פנה לנתי ישירות במייל: nati4455@gmail.com"
          : "Temporary connection issue. Please try again or reach Nati directly at nati4455@gmail.com";
      setMessages((m) => {
        const copy = [...m];
        copy[copy.length - 1] = { role: "assistant", content: friendlyErr, ts: new Date().toISOString() };
        return copy;
      });
    } finally {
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
      {/* CanvasUI Crosshair Container */}
      <div className="relative rounded-2xl border border-white/10 bg-zinc-950/75 p-6 md:p-8 backdrop-blur-2xl shadow-2xl">
        {/* Subtle corner crosshairs */}
        <span className="canvas-crosshair -top-[6px] -left-[6px]" />
        <span className="canvas-crosshair -top-[6px] -right-[6px]" />
        <span className="canvas-crosshair -bottom-[6px] -left-[6px]" />
        <span className="canvas-crosshair -bottom-[6px] -right-[6px]" />

        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div className="flex items-center gap-4">
            <div className="relative h-14 w-14 overflow-hidden rounded-2xl border border-emerald-500/40 bg-zinc-900 shadow-md">
              <Image
                src="/nati-avatar.webp"
                alt="Nati-Bot"
                width={56}
                height={56}
                className="h-full w-full object-cover"
              />
              <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-zinc-950 bg-emerald-500" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-mono text-lg font-bold text-white tracking-tight">Nati-Bot</h3>
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-400">
                  AI Copilot
                </span>
              </div>
              <p className="mt-0.5 text-xs text-zinc-400">
                {lang === "he"
                  ? "העוזר החכם לשאלות על נתנאל, פרויקטים וארכיטקטורת AI."
                  : "Interactive AI agent trained on Nati's projects, experience, and system architecture."}
              </p>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-2 font-mono text-[11px] text-zinc-500">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400"></span>
            <span>RAG Active</span>
          </div>
        </div>

        {/* Message Thread */}
        <div
          ref={messagesContainerRef}
          className="my-5 flex flex-col gap-3 max-h-[420px] min-h-[260px] overflow-y-auto rounded-xl border border-white/5 bg-black/40 p-4"
        >
          {messages.length === 0 && (
            <div className="m-auto text-center py-10">
              <div className="font-mono text-xs uppercase tracking-widest text-zinc-500">
                {lang === "he" ? "התחל שיחה עם Nati-Bot" : "Canvas AI Conversation Initialized"}
              </div>
              <p className="mt-2 text-sm text-zinc-400 max-w-md mx-auto">
                {lang === "he"
                  ? "שאל כל שאלה לגבי פרויקטים, יכולות Machine Learning, או רקע מקצועי."
                  : "Ask anything about Nati's M.Sc. research, LLM pipelines, RAG architecture, or networking."}
              </p>
            </div>
          )}

          {messages.map((m, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className={`max-w-[85%] rounded-2xl p-4 text-sm leading-relaxed ${
                m.role === "user"
                  ? "ml-auto border border-emerald-500/30 bg-emerald-500/10 text-emerald-100"
                  : "mr-auto border border-white/10 bg-zinc-900/90 text-zinc-200"
              }`}
            >
              <div className="whitespace-pre-wrap font-sans">
                {m.content ? m.content.replace(/\*\*/g, '').replace(/\*/g, '') :
                  (m.role === "assistant" && loading ? (
                    <div className="flex items-center gap-2 py-1">
                      <span className="h-2 w-2 rounded-full bg-emerald-400 animate-bounce" />
                      <span className="h-2 w-2 rounded-full bg-emerald-400 animate-bounce [animation-delay:0.15s]" />
                      <span className="h-2 w-2 rounded-full bg-emerald-400 animate-bounce [animation-delay:0.3s]" />
                    </div>
                  ) : null)}
              </div>
              {m.ts && (
                <div className="mt-2 text-right font-mono text-[9px] text-zinc-500">
                  {new Date(m.ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </div>
              )}
            </motion.div>
          ))}
        </div>

        {/* Input & Quick Prompts */}
        <div className="space-y-3">
          {/* Quick Prompts */}
          <div className="flex flex-wrap gap-2">
            {quickPrompts.map((p) => (
              <button
                key={p}
                onClick={() => send(p)}
                className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs text-zinc-300 transition-all hover:border-emerald-500/40 hover:bg-emerald-500/10 hover:text-emerald-300"
              >
                {p}
              </button>
            ))}
          </div>

          {/* Textarea Input */}
          <div className="relative rounded-xl border border-white/10 bg-black/60 p-1 transition-all focus-within:border-emerald-500/50 focus-within:ring-1 focus-within:ring-emerald-500/30">
            <textarea
              ref={textareaRef}
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder={placeholder}
              className="w-full resize-none bg-transparent p-2.5 font-sans text-sm text-zinc-100 placeholder-zinc-500 outline-none"
            />
            <div className="flex items-center justify-between px-2 pb-1.5">
              <span className="font-mono text-[10px] text-zinc-500">
                Press <kbd className="rounded border border-white/15 px-1 py-0.5 text-[9px]">Enter ↵</kbd> to send
              </span>
              <button
                onClick={() => send()}
                disabled={loading || !input.trim()}
                className={`flex h-8 items-center gap-1.5 rounded-lg px-3 font-mono text-xs font-semibold transition-all ${
                  input.trim() && !loading
                    ? "bg-emerald-500 text-black shadow-lg shadow-emerald-500/20 hover:bg-emerald-400 active:scale-95"
                    : "cursor-not-allowed bg-white/5 text-zinc-500"
                }`}
              >
                <span>Send</span>
                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m5 12 7-7 7 7"/>
                  <path d="M12 19V5"/>
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
