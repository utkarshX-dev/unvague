"use client";

import React, { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ClipboardPaste, SearchCheck, RefreshCw, Share2, LucideIcon } from "lucide-react";

export interface StackedCardItem {
  number?: string;
  tag: string;
  title: string;
  description: string;
  Icon: LucideIcon;
}

const STEPS: StackedCardItem[] = [
  {
    number: "01",
    tag: "Input",
    title: "Paste the request",
    description:
      "Start with the client’s original wording. No intake form, budget field, or project type to choose first.",
    Icon: ClipboardPaste,
  },
  {
    number: "02",
    tag: "Review",
    title: "Review the findings",
    description:
      "See what’s confirmed, unclear, or missing. Check the source text and ask the most important questions first.",
    Icon: SearchCheck,
  },
  {
    number: "03",
    tag: "Progressive",
    title: "Update as you learn",
    description:
      "Add client answers to the original request and revisit what is now confirmed or still unresolved.",
    Icon: RefreshCw,
  },
  {
    number: "04",
    tag: "Share",
    title: "Finalize the scope",
    description:
      "Edit the brief and checklist, copy the client questions, then share a PDF that clearly marks open decisions as To be confirmed.",
    Icon: Share2,
  },
];

export function HowItWorksCards({ cards = STEPS }: { cards?: StackedCardItem[] }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const shouldReduceMotion = useReducedMotion();

  const springTransition = shouldReduceMotion
    ? { duration: 0.01 }
    : { type: "spring" as const, stiffness: 260, damping: 26, mass: 0.9 };

  return (
    <div
      className="flex flex-col lg:flex-row items-stretch justify-center gap-4 lg:gap-0 py-4"
      onMouseLeave={() => setActiveIndex(null)}
    >
      {cards.map((step, index) => {
        const isActive = activeIndex === index;
        const isAnyHovered = activeIndex !== null;
        const Icon = step.Icon;

        // Stronger horizontal overlap in default state on desktop; slide apart on hover
        let xOffset = 0;
        if (!shouldReduceMotion) {
          if (!isAnyHovered) {
            xOffset = (index - 1.5) * -36;
          } else if (activeIndex !== null) {
            if (index < activeIndex) xOffset = -24;
            else if (index > activeIndex) xOffset = 24;
            else xOffset = 0;
          }
        }

        return (
          <motion.div
            key={step.number ?? step.tag ?? index}
            onMouseEnter={() => setActiveIndex(index)}
            onClick={() => setActiveIndex(isActive ? null : index)}
            animate={{
              x: xOffset,
              y: isActive && !shouldReduceMotion ? -8 : 0,
              scale: isActive && !shouldReduceMotion ? 1.03 : 1,
            }}
            transition={springTransition}
            style={{
              zIndex: isActive ? 30 : 10 + index,
              ...(isActive
                ? {
                    backgroundColor: "var(--color-primary)",
                    color: "var(--color-on-primary)",
                  }
                : {}),
            }}
            className={`relative flex-1 min-w-0 rounded-2xl p-6 cursor-pointer select-none border backdrop-blur-xl transition-colors duration-300 ${
              isActive
                ? "border-transparent shadow-[0_12px_32px_-8px_rgba(37,99,235,0.45)]"
                : "border-white/10 bg-slate-900/70 hover:border-white/25 shadow-[0_8px_24px_-12px_rgba(0,0,0,0.6)]"
            }`}
          >
            <div className="flex items-start justify-between mb-5">
              {step.number ? (
                <span
                  className={`font-heading text-4xl font-black tracking-tight transition-colors duration-300 ${
                    isActive ? "" : "text-foreground/90"
                  }`}
                >
                  {step.number}
                </span>
              ) : (
                <span
                  className={`px-2.5 py-1 rounded-md font-mono text-[10px] font-bold uppercase tracking-widest border transition-colors duration-300 ${
                    isActive
                      ? "bg-background/90 text-foreground border-transparent"
                      : "bg-white/5 border-white/10 text-muted"
                  }`}
                >
                  {step.tag}
                </span>
              )}

              <div className="flex items-center gap-2">
                {step.number && (
                  <span
                    className={`font-mono text-[10px] font-bold uppercase tracking-widest ${
                      isActive ? "opacity-90" : "text-muted"
                    }`}
                  >
                    {step.tag}
                  </span>
                )}
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center border transition-colors duration-300 ${
                    isActive
                      ? "bg-background/90 text-foreground border-transparent"
                      : "bg-white/5 border-white/10 text-muted"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
              </div>
            </div>

            <h3 className={`font-heading text-xl font-bold mb-2 ${isActive ? "" : "text-foreground"}`}>
              {step.title}
            </h3>

            <p className={`text-sm leading-relaxed ${isActive ? "opacity-90" : "text-muted"}`}>
              {step.description}
            </p>
          </motion.div>
        );
      })}
    </div>
  );
}
