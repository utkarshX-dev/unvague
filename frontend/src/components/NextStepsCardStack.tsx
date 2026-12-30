"use client";

import React, { useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Sparkles, CheckCircle2, AlertTriangle, FileEdit, ChevronUp, ChevronDown } from "lucide-react";

const CARDS = [
  {
    id: "intro",
    eyebrow: "After You Analyze",
    title: "What happens next?",
    subtitle: "Scroll or click to step through the analysis flow.",
    Icon: Sparkles,
    isPrimary: true,
  },
  {
    id: "confirmed",
    eyebrow: "",
    title: "Identify explicitly stated requirements.",
    subtitle: "Every confirmed item is traced back to the client’s exact wording.",
    Icon: CheckCircle2,
    isPrimary: false,
  },
  {
    id: "unclear",
    eyebrow: "",
    title: "Highlight vague language and missing details.",
    subtitle: "Ambiguous phrases and unstated decisions are surfaced before work begins.",
    Icon: AlertTriangle,
    isPrimary: false,
  },
  {
    id: "draft",
    eyebrow: "",
    title: "Create an editable draft brief.",
    subtitle: "Review findings, refine deliverables, and share questions or export a PDF.",
    Icon: FileEdit,
    isPrimary: false,
  },
];

export function NextStepsCardStack() {
  const [activeIndex, setActiveIndex] = useState(0);
  const shouldReduceMotion = useReducedMotion();
  const lastWheelRef = useRef(0);

  const next = () => setActiveIndex((prev) => (prev + 1) % CARDS.length);
  const prev = () => setActiveIndex((prev) => (prev - 1 + CARDS.length) % CARDS.length);

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (Math.abs(e.deltaY) < 10) return;
    const now = Date.now();
    if (now - lastWheelRef.current < 220) return;
    lastWheelRef.current = now;
    if (e.deltaY > 0) next();
    else prev();
  };

  return (
    <div className="lg:col-span-4 flex flex-col gap-3">
      <div
        onWheel={handleWheel}
        onClick={next}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            next();
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            prev();
          }
        }}
        aria-label="Scrollable next steps card stack"
        className="relative h-[270px] w-full cursor-pointer select-none"
        style={{ perspective: 1200 }}
      >
        {CARDS.map((card, index) => {
          const offset = (index - activeIndex + CARDS.length) % CARDS.length;
          const Icon = card.Icon;
          const isFront = offset === 0;

          return (
            <motion.div
              key={card.id}
              animate={{
                y: offset * 24,
                scale: 1 - offset * 0.04,
                opacity: offset > 3 ? 0 : 1 - offset * 0.14,
                rotateX: offset * -2,
              }}
              transition={
                shouldReduceMotion
                  ? { duration: 0.01 }
                  : { duration: 0.2, ease: "easeOut" }
              }
              style={{
                zIndex: CARDS.length - offset,
                transformOrigin: "top center",
                ...(card.isPrimary
                  ? {
                      backgroundColor: "var(--color-primary)",
                      color: "var(--color-on-primary)",
                      borderColor: "var(--color-primary)",
                    }
                  : {
                      borderColor: "var(--color-primary)",
                    }),
              }}
              className={`absolute inset-x-0 top-0 h-[230px] rounded-2xl border-2 p-6 flex flex-col justify-between shadow-xl ${
                card.isPrimary ? "" : "bg-surface text-foreground"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-2">
                  {card.eyebrow && (
                    <div className="font-mono text-xs font-bold uppercase tracking-widest opacity-85">
                      {card.eyebrow}
                    </div>
                  )}
                  <h2 className="font-heading text-2xl font-black leading-tight">
                    {card.title}
                  </h2>
                </div>
                <div className="w-10 h-10 rounded-lg border border-border bg-background/20 flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
              </div>

              <p className="text-base leading-relaxed opacity-95">
                {card.subtitle}
              </p>
            </motion.div>
          );
        })}
      </div>

      {/* Controls & Dots */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-1.5">
          {CARDS.map((c, idx) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`Show card ${idx + 1}`}
              className={`h-1.5 rounded-full transition-all ${idx === activeIndex ? "w-5" : "w-1.5 bg-border"
                }`}
              style={
                idx === activeIndex
                  ? { backgroundColor: "var(--color-primary)" }
                  : undefined
              }
            />
          ))}
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={prev}
            aria-label="Previous card"
            className="w-7 h-7 rounded-md border border-border bg-surface flex items-center justify-center text-muted hover:text-foreground"
          >
            <ChevronUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Next card"
            className="w-7 h-7 rounded-md border border-border bg-surface flex items-center justify-center text-muted hover:text-foreground"
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
