"use client";

import React, { useEffect, useRef, useState } from "react";
import { Sparkles, Link2, ArrowUpRight, Plus, ArrowUp, Copy, Check } from "lucide-react";
import type { BriefAnalysis } from "@/stores/briefStore";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

interface BriefAssistantProps {
  analysis: BriefAnalysis;
  onAddClientDetails?: (text: string) => Promise<void> | void;
  updating?: boolean;
  className?: string;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  bullets?: Array<{ label: string; detail: string }>;
}

function renderInlineBold(line: string) {
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <strong key={idx} className="font-semibold text-foreground">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

function renderFormattedText(text: string) {
  const lines = text.split("\n");
  return (
    <div className="space-y-1.5 text-foreground/95 leading-relaxed">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return <div key={idx} className="h-1" />;

        const bulletMatch = line.match(/^([-*•]|\d+\.)\s+(.*)$/);
        if (bulletMatch) {
          const [, marker, content] = bulletMatch;
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="text-muted font-mono text-xs mt-0.5 shrink-0">
                {marker === "-" || marker === "*" ? "•" : marker}
              </span>
              <span className="flex-1">{renderInlineBold(content)}</span>
            </div>
          );
        }

        return <p key={idx}>{renderInlineBold(line)}</p>;
      })}
    </div>
  );
}

export function BriefAssistantCard({
  analysis,
  onAddClientDetails,
  updating = false,
  className = "",
}: BriefAssistantProps) {
  const [input, setInput] = useState("");
  const [addingDetails, setAddingDetails] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const threadRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const streamTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!input && textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  }, [input]);
  const hasInteractedRef = useRef(false);

  const initialBullets = analysis.questions.slice(0, 3).map((q, idx) => ({
    label: q.priority ? q.priority.toUpperCase() : `Q${idx + 1}`,
    detail: q.question,
  }));

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "init-u",
      role: "user",
      text: "What should I ask the client before we start?",
    },
    {
      id: "init-a",
      role: "assistant",
      text:
        initialBullets.length > 0
          ? "I'd start by clarifying these open items from the brief:"
          : "Everything in this brief looks clear and ready to build.",
      bullets: initialBullets,
    },
  ]);

  const buildReply = (prompt: string): ChatMessage => {
    const trimmed = prompt.trim();
    const lower = trimmed.toLowerCase();

    // Allow simple greetings
    if (/^(hi|hello|hey|hii+|yo|good\s*(morning|afternoon|evening)|thanks|thank\s*you)[!.,?\s]*$/i.test(trimmed)) {
      return {
        id: `a-${Date.now()}`,
        role: "assistant",
        text: `Hello! I'm here to help with "${analysis.project_title}". You can ask about confirmed scope, unclear/missing details, deliverables, client questions, or draft a client message.`,
      };
    }

    if (
      lower.includes("draft") ||
      lower.includes("message") ||
      lower.includes("email") ||
      lower.includes("query") ||
      lower.includes("qurey")
    ) {
      const unclearItems = analysis.unclear.map((u) => ({
        label: "Unclear",
        detail: `“${u.phrase || u.title}” — ${u.clarification_needed || u.explanation}`,
      }));
      const missingItems = analysis.missing.map((m) => ({
        label: "Missing",
        detail: `${m.title} — ${m.clarification_needed || m.reason}`,
      }));
      const items = [...unclearItems, ...missingItems];
      return {
        id: `a-${Date.now()}`,
        role: "assistant",
        text:
          items.length > 0
            ? `Hi team, thanks for sharing the details for ${analysis.project_title}. Before we kick off, could you clarify these unclear and missing points?`
            : `Hi team, thanks for sharing the details for ${analysis.project_title}. Everything looks clear and we're ready to kick off!`,
        bullets: items,
      };
    }

    if (lower.includes("missing") || lower.includes("unclear") || lower.includes("gap") || lower.includes("risk")) {
      const items = [
        ...analysis.missing.slice(0, 3).map((m) => ({
          label: "Missing",
          detail: `${m.title} — ${m.clarification_needed || m.reason}`,
        })),
        ...analysis.unclear.slice(0, 3).map((u) => ({
          label: "Unclear",
          detail: `“${u.phrase || u.title}” — ${u.clarification_needed || u.explanation}`,
        })),
      ];
      return {
        id: `a-${Date.now()}`,
        role: "assistant",
        text:
          items.length > 0
            ? "Here are the top unclear or missing decisions:"
            : "No unclear or missing decisions are currently flagged.",
        bullets: items,
      };
    }

    if (lower.includes("question") || lower.includes("ask") || lower.includes("clarify")) {
      const openQs = analysis.questions.filter((q) => !q.resolved);
      const items = (openQs.length > 0 ? openQs : analysis.questions).slice(0, 4).map((q, i) => ({
        label: q.priority ? q.priority.toUpperCase() : `Q${i + 1}`,
        detail: q.question,
      }));
      return {
        id: `a-${Date.now()}`,
        role: "assistant",
        text:
          items.length > 0
            ? `Here are the key client questions for ${analysis.project_title}:`
            : "All client questions have been resolved.",
        bullets: items,
      };
    }

    if (lower.includes("confirmed") || lower.includes("summarize") || lower.includes("summary") || lower.includes("overview") || lower.includes("scope")) {
      const items = analysis.confirmed.slice(0, 4).map((c) => ({
        label: "Confirmed",
        detail: `${c.title}${c.description ? ` — ${c.description}` : ""}`,
      }));
      return {
        id: `a-${Date.now()}`,
        role: "assistant",
        text: analysis.project_overview || `Confirmed scope for ${analysis.project_title}:`,
        bullets: items,
      };
    }

    if (
      lower.includes("day") ||
      lower.includes("week") ||
      lower.includes("month") ||
      lower.includes("timeline") ||
      lower.includes("duration") ||
      lower.includes("how long") ||
      lower.includes("deadline") ||
      lower.includes("launch")
    ) {
      const timelineItems = [
        ...analysis.confirmed
          .filter((c) => /time|date|launch|week|day|month|schedule/i.test(`${c.title} ${c.description}`))
          .map((c) => ({ label: "Confirmed", detail: `${c.title}${c.description ? ` — ${c.description}` : ""}` })),
        ...analysis.unclear
          .filter((u) => /time|date|launch|quick|asap|week|day|month|schedule/i.test(`${u.title} ${u.phrase} ${u.explanation}`))
          .map((u) => ({ label: "Unclear", detail: `“${u.phrase || u.title}” — ${u.clarification_needed || u.explanation}` })),
        ...analysis.missing
          .filter((m) => /time|date|launch|week|day|month|schedule/i.test(`${m.title} ${m.reason} ${m.clarification_needed}`))
          .map((m) => ({ label: "Missing", detail: `${m.title} — ${m.clarification_needed || m.reason}` })),
      ];
      return {
        id: `a-${Date.now()}`,
        role: "assistant",
        text:
          timelineItems.length > 0
            ? `Timeline details for "${analysis.project_title}" (${analysis.deliverables.length} deliverables):`
            : `No exact timeline or number of days is confirmed yet for "${analysis.project_title}". With ${analysis.deliverables.length} deliverables and ${analysis.missing.length + analysis.unclear.length} open items, confirm the target launch date with the client before locking an estimate.`,
        bullets: timelineItems,
      };
    }

    // Search brief content for matching keywords
    const stopWords = new Set(["what", "when", "where", "which", "about", "this", "that", "with", "from", "have", "does", "will", "there", "their", "they", "project", "brief", "client", "much", "many", "required", "need", "needs"]);
    const keywords = lower
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !stopWords.has(w));

    if (keywords.length > 0) {
      const matches: Array<{ label: string; detail: string }> = [];
      const hasMatch = (text?: string) =>
        Boolean(text && keywords.some((kw) => text.toLowerCase().includes(kw)));

      for (const c of analysis.confirmed) {
        if (hasMatch(c.title) || hasMatch(c.description)) {
          matches.push({ label: "Confirmed", detail: `${c.title}${c.description ? ` — ${c.description}` : ""}` });
        }
      }
      for (const u of analysis.unclear) {
        if (hasMatch(u.title) || hasMatch(u.phrase) || hasMatch(u.explanation) || hasMatch(u.clarification_needed)) {
          matches.push({ label: "Unclear", detail: `“${u.phrase || u.title}” — ${u.clarification_needed || u.explanation}` });
        }
      }
      for (const m of analysis.missing) {
        if (hasMatch(m.title) || hasMatch(m.reason) || hasMatch(m.clarification_needed)) {
          matches.push({ label: "Missing", detail: `${m.title} — ${m.clarification_needed || m.reason}` });
        }
      }
      for (const d of analysis.deliverables) {
        if (hasMatch(d.title) || hasMatch(d.description)) {
          matches.push({ label: "Deliverable", detail: `${d.title}${d.description ? ` — ${d.description}` : ""}` });
        }
      }
      for (const q of analysis.questions) {
        if (hasMatch(q.question) || hasMatch(q.reason)) {
          matches.push({ label: "Question", detail: q.question });
        }
      }

      if (matches.length > 0) {
        return {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: `Here is what I found in "${analysis.project_title}" for your question:`,
          bullets: matches.slice(0, 4),
        };
      }
    }

    // Strictly refuse non-project queries
    return {
      id: `a-${Date.now()}`,
      role: "assistant",
      text: `I can only answer questions related to this project brief ("${analysis.project_title}"). Please ask about its scope, confirmed items, unclear/missing details, deliverables, or client questions.`,
    };
  };

  const stopStreaming = () => {
    if (streamTimerRef.current) {
      clearInterval(streamTimerRef.current);
      streamTimerRef.current = null;
    }
    setIsStreaming(false);
  };

  useEffect(() => {
    return () => {
      if (streamTimerRef.current) clearInterval(streamTimerRef.current);
    };
  }, []);

  const handleSend = async (customPrompt?: string) => {
    const text = (customPrompt ?? input).trim();
    if (!text) return;

    if (addingDetails && onAddClientDetails) {
      stopStreaming();
      hasInteractedRef.current = true;
      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: "user",
        text: `Client follow-up: ${text}`,
      };
      setMessages((prev) => [...prev, userMsg]);
      setInput("");
      setIsLoading(true);
      try {
        await onAddClientDetails(text);
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: "assistant",
            text: "Brief updated with the client follow-up details. Confirmed, unclear, and missing counts above have been refreshed.",
          },
        ]);
      } finally {
        setIsLoading(false);
      }
      return;
    }

    stopStreaming();
    hasInteractedRef.current = true;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text,
    };
    const replyId = `a-${Date.now()}`;

    setMessages((prev) => [...prev, userMsg]);
    if (!customPrompt) setInput("");

    setIsLoading(true);
    let fullReply: ChatMessage;
    try {
      const res = await fetch(`${API_BASE}/brief/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: text, analysis }),
      });
      if (!res.ok) throw new Error("Chat request failed");
      const data = await res.json();
      fullReply = {
        id: replyId,
        role: "assistant",
        text: data.answer,
      };
    } catch {
      fullReply = buildReply(text);
    } finally {
      setIsLoading(false);
    }

    setMessages((prev) => [
      ...prev,
      { id: replyId, role: "assistant", text: "", bullets: [] },
    ]);

    setIsStreaming(true);
    const words = fullReply.text.split(/(\s+)/);
    const bullets = fullReply.bullets ?? [];
    let wordIdx = 0;
    let bulletIdx = 0;

    streamTimerRef.current = setInterval(() => {
      if (wordIdx < words.length) {
        wordIdx = Math.min(wordIdx + 1, words.length);
        const partialText = words.slice(0, wordIdx).join("");
        setMessages((prev) =>
          prev.map((m) => (m.id === replyId ? { ...m, text: partialText } : m))
        );
      } else if (bulletIdx < bullets.length) {
        bulletIdx += 1;
        const partialBullets = bullets.slice(0, bulletIdx);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === replyId ? { ...m, bullets: partialBullets } : m
          )
        );
      } else {
        stopStreaming();
      }
    }, 45);
  };

  useEffect(() => {
    if (!hasInteractedRef.current || !threadRef.current) return;
    threadRef.current.scrollTo({
      top: threadRef.current.scrollHeight,
      behavior: isStreaming ? "auto" : "smooth",
    });
  }, [messages, isStreaming]);

  return (
    <div className={`rounded-2xl border border-border bg-surface overflow-hidden flex flex-col ${className}`}>
      {/* Header */}
      <div className="shrink-0 px-5 py-3.5 border-b border-border flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className="w-9 h-9 rounded-xl border border-border bg-elevated flex items-center justify-center shrink-0"
            style={{ color: "var(--color-primary)" }}
          >
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <div className="font-heading text-sm font-bold text-foreground">
              Brief assistant
            </div>
            <div className="text-xs text-muted">
              Ask follow-up questions about this project.
            </div>
          </div>
        </div>

        <span
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-border bg-elevated text-xs font-semibold"
          style={{ color: "var(--color-primary)" }}
        >
          <Link2 className="w-3.5 h-3.5" />
          Using this brief
        </span>
      </div>

      {/* Chat Thread */}
      <div
        ref={threadRef}
        className="flex-1 min-h-0 p-6 space-y-5 overflow-y-auto overscroll-contain bg-background/40"
      >
        <div className="space-y-4">
        {messages.map((msg) =>
          msg.role === "user" ? (
            <div key={msg.id} className="flex justify-end">
              <div
                className="max-w-[80%] rounded-3xl px-4 py-2.5 text-sm font-medium text-foreground"
                style={{
                  backgroundColor: "color-mix(in srgb, var(--color-primary) 18%, var(--color-elevated))",
                }}
              >
                {msg.text}
              </div>
            </div>
          ) : (
            <div key={msg.id} className="group flex items-start gap-3">
              <div
                className="w-7 h-7 rounded-full border border-border bg-elevated flex items-center justify-center shrink-0 mt-0.5"
                style={{ color: "var(--color-primary)" }}
              >
                <Sparkles className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0 flex-1 space-y-2 text-sm">
                {renderFormattedText(msg.text)}
                {msg.bullets && msg.bullets.length > 0 && (
                  <div className="space-y-2 pt-1">
                    {msg.bullets.map((b, i) => (
                      <div key={i} className="flex items-start gap-2.5">
                        <span
                          className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold shrink-0 mt-0.5"
                          style={{
                            backgroundColor: "color-mix(in srgb, var(--color-primary) 16%, transparent)",
                            color: "var(--color-primary)",
                          }}
                        >
                          {b.label}
                        </span>
                        <span className="text-muted leading-relaxed">{b.detail}</span>
                      </div>
                    ))}
                  </div>
                )}
                <div className="pt-1 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    type="button"
                    onClick={() => {
                      const full = [
                        msg.text,
                        ...(msg.bullets?.map((b) => `- [${b.label}] ${b.detail}`) || []),
                      ].join("\n");
                      navigator.clipboard?.writeText(full);
                      setCopiedId(msg.id);
                      setTimeout(() => setCopiedId((prev) => (prev === msg.id ? null : prev)), 1500);
                    }}
                    className="p-1 rounded-md text-muted hover:text-foreground hover:bg-elevated transition-colors"
                    title="Copy response"
                    aria-label="Copy response"
                  >
                    {copiedId === msg.id ? (
                      <Check className="w-3.5 h-3.5" style={{ color: "var(--color-primary)" }} />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          )
        )}
        {isLoading && (
          <div className="flex items-center gap-3">
            <div
              className="w-7 h-7 rounded-full border border-border bg-elevated flex items-center justify-center shrink-0"
              style={{ color: "var(--color-primary)" }}
            >
              <Sparkles className="w-3.5 h-3.5 animate-pulse" />
            </div>
            <div className="flex items-center gap-1.5 text-xs text-muted">
              <span>Thinking</span>
              <span className="inline-flex gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce [animation-delay:-0.2s]" />
                <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce [animation-delay:-0.1s]" />
                <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce" />
              </span>
            </div>
          </div>
        )}
        </div>
      </div>

      {/* Quick Prompts & ChatGPT-style Composer */}
      <div className="p-4 border-t border-border space-y-3 bg-surface">
        <div className="flex flex-wrap items-center gap-2">
          {[
            "Draft a message to the client",
            "What's still missing?",
            "Summarize what's confirmed",
          ].map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => handleSend(chip)}
              className="px-3 py-1.5 rounded-full border border-border bg-elevated/70 text-xs font-medium text-foreground inline-flex items-center gap-1 hover:bg-elevated transition-colors"
            >
              {chip} <ArrowUpRight className="w-3 h-3 text-muted" />
            </button>
          ))}
        </div>

        <div className="rounded-3xl border border-border bg-background px-4 py-3 flex flex-col gap-2 shadow-sm">
          <textarea
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              e.target.style.height = "auto";
              e.target.style.height = `${Math.min(e.target.scrollHeight, 192)}px`;
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                e.currentTarget.style.height = "auto";
                handleSend();
              }
            }}
            placeholder={
              addingDetails
                ? "Paste new client answers to re-analyze this brief..."
                : "Ask anything about this brief..."
            }
            className="w-full bg-transparent text-sm text-foreground placeholder:text-muted caret-muted focus:outline-none py-1 resize-none max-h-48 overflow-y-auto leading-relaxed"
          />

          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center rounded-full border border-border bg-elevated/60 p-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setAddingDetails(false)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                  !addingDetails ? "shadow-xs" : "text-muted hover:text-foreground"
                }`}
                style={
                  !addingDetails
                    ? {
                        backgroundColor: "var(--color-primary)",
                        color: "var(--color-on-primary)",
                      }
                    : undefined
                }
              >
                Ask
              </button>
              <button
                type="button"
                onClick={() => setAddingDetails(true)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
                  addingDetails ? "shadow-xs" : "text-muted hover:text-foreground"
                }`}
                style={
                  addingDetails
                    ? {
                        backgroundColor: "var(--color-primary)",
                        color: "var(--color-on-primary)",
                      }
                    : undefined
                }
              >
                <Plus className="w-3 h-3" />
                Client follow-up
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleSend()}
              disabled={isLoading || updating || !input.trim()}
              aria-label="Send message"
              className="w-8 h-8 rounded-full inline-flex items-center justify-center shrink-0 transition-opacity hover:opacity-95 disabled:opacity-35"
              style={{
                backgroundColor: "var(--color-primary)",
                color: "var(--color-on-primary)",
              }}
            >
              <ArrowUp className="w-4 h-4" />
            </button>
          </div>
        </div>

        <p className="text-[11px] text-muted text-center">
          Answers are based on this brief. Review suggestions before sharing with the client.
        </p>
      </div>
    </div>
  );
}
