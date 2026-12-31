"use client";

import React, { useEffect, useRef, useState } from "react";
import { Sparkles, Link2, ArrowUpRight, Plus, ArrowUp } from "lucide-react";

interface BriefAssistantProps {
  analysis: {
    project_title: string;
    project_overview: string;
    confirmed: Array<{ id: string; title: string; description: string }>;
    unclear: Array<{ id: string; phrase: string; reason: string; question: string }>;
    missing: Array<{ id: string; topic: string; reason: string; question: string }>;
    deliverables: Array<{ id: string; title: string; description: string; completed?: boolean }>;
    questions: Array<{ id: string; question: string; reason: string; priority?: string; resolved?: boolean }>;
  };
  onAddClientDetails?: (text: string) => Promise<void> | void;
  updating?: boolean;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  bullets?: Array<{ label: string; detail: string }>;
}

export function BriefAssistantCard({
  analysis,
  onAddClientDetails,
  updating = false,
}: BriefAssistantProps) {
  const [input, setInput] = useState("");
  const [addingDetails, setAddingDetails] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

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
    const lower = prompt.toLowerCase();

    if (lower.includes("draft") || lower.includes("message")) {
      const qs = analysis.questions.slice(0, 3).map((q, i) => ({
        label: `${i + 1}`,
        detail: q.question,
      }));
      return {
        id: `a-${Date.now()}`,
        role: "assistant",
        text: `Hi team, thanks for sharing the details for ${analysis.project_title}. Before we kick off, could you clarify:`,
        bullets: qs,
      };
    }

    if (lower.includes("missing") || lower.includes("unclear")) {
      const items = [
        ...analysis.missing.slice(0, 2).map((m) => ({
          label: "Missing",
          detail: `${m.topic} — ${m.question}`,
        })),
        ...analysis.unclear.slice(0, 2).map((u) => ({
          label: "Unclear",
          detail: `“${u.phrase}” — ${u.question}`,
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

    if (lower.includes("confirmed") || lower.includes("summarize")) {
      const items = analysis.confirmed.slice(0, 4).map((c) => ({
        label: "Confirmed",
        detail: c.title,
      }));
      return {
        id: `a-${Date.now()}`,
        role: "assistant",
        text: `Confirmed scope for ${analysis.project_title}:`,
        bullets: items,
      };
    }

    return {
      id: `a-${Date.now()}`,
      role: "assistant",
      text: `Based on ${analysis.project_title}: ${analysis.confirmed.length} confirmed, ${analysis.unclear.length} unclear, and ${analysis.missing.length} missing items.`,
      bullets: analysis.questions.slice(0, 3).map((q, i) => ({
        label: `Q${i + 1}`,
        detail: q.question,
      })),
    };
  };

  const handleSend = async (customPrompt?: string) => {
    const text = (customPrompt ?? input).trim();
    if (!text) return;

    if (addingDetails && onAddClientDetails) {
      await onAddClientDetails(text);
      setInput("");
      setAddingDetails(false);
      return;
    }

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text,
    };
    const reply = buildReply(text);
    setMessages((prev) => [...prev, userMsg, reply]);
    if (!customPrompt) setInput("");
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  return (
    <div className="rounded-2xl border border-border bg-surface overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-border flex flex-wrap items-center justify-between gap-3">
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
      <div className="p-6 space-y-5 min-h-[260px] max-h-[440px] overflow-y-auto bg-background/40">
        {messages.map((msg) =>
          msg.role === "user" ? (
            <div key={msg.id} className="flex flex-col items-end gap-1">
              <span className="text-[10px] font-mono uppercase tracking-wider text-muted pr-1">
                You
              </span>
              <div
                className="max-w-[85%] rounded-xl border border-border px-4 py-2.5 text-xs font-medium"
                style={{
                  backgroundColor: "color-mix(in srgb, var(--color-primary) 16%, transparent)",
                }}
              >
                {msg.text}
              </div>
            </div>
          ) : (
            <div key={msg.id} className="flex items-start gap-3">
              <div
                className="w-7 h-7 rounded-lg border border-border bg-elevated flex items-center justify-center shrink-0 mt-0.5"
                style={{ color: "var(--color-primary)" }}
              >
                <Sparkles className="w-3.5 h-3.5" />
              </div>
              <div className="space-y-2 text-xs">
                <div
                  className="font-bold"
                  style={{ color: "var(--color-primary)" }}
                >
                  Brief assistant
                </div>
                <p className="text-foreground/90 leading-relaxed">{msg.text}</p>
                {msg.bullets && msg.bullets.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {msg.bullets.map((b, i) => (
                      <div key={i} className="flex items-start gap-2">
                        <span
                          className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold shrink-0"
                          style={{
                            backgroundColor: "color-mix(in srgb, var(--color-primary) 18%, transparent)",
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
              </div>
            </div>
          )
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Prompts & Input */}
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
              className="px-3 py-1.5 rounded-lg border border-border bg-elevated text-xs font-medium text-foreground inline-flex items-center gap-1 hover:opacity-90 transition-opacity"
            >
              {chip} <ArrowUpRight className="w-3 h-3 text-muted" />
            </button>
          ))}
        </div>

        <div className="rounded-xl border border-border bg-background p-3 space-y-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder={
              addingDetails
                ? "Paste new client answers to re-analyze this brief..."
                : "Ask a follow-up about this brief..."
            }
            className="w-full bg-transparent text-xs text-foreground placeholder:text-muted focus:outline-none"
          />

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setAddingDetails((prev) => !prev)}
              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                addingDetails
                  ? "border-transparent"
                  : "border-border bg-elevated text-muted hover:text-foreground"
              }`}
              style={
                addingDetails
                  ? {
                      backgroundColor: "color-mix(in srgb, var(--color-primary) 20%, transparent)",
                      color: "var(--color-primary)",
                    }
                  : undefined
              }
            >
              <Plus className="w-3.5 h-3.5" />
              Add client details
            </button>

            <button
              type="button"
              onClick={() => handleSend()}
              disabled={updating || !input.trim()}
              className="px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-opacity hover:opacity-95 disabled:opacity-40"
              style={{
                backgroundColor: "var(--color-primary)",
                color: "var(--color-on-primary)",
              }}
            >
              {updating ? "Updating..." : "Send"} <ArrowUp className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <p className="text-[11px] text-muted">
          Answers are based on this brief. Review suggestions before sharing them with the client.
        </p>
      </div>
    </div>
  );
}
