"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Check } from "lucide-react";
import { THEMES, ThemeId, useThemeStore } from "@/stores/themeStore";

export function ThemeSelector() {
  const { theme, setTheme } = useThemeStore();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const currentTheme = THEMES.find((t) => t.id === theme) || THEMES[0];

  const handleSelectTheme = (id: ThemeId, e: React.MouseEvent<HTMLButtonElement>) => {
    setOpen(false);
    if (id === theme) return;

    const x = e.clientX || window.innerWidth / 2;
    const y = e.clientY || window.innerHeight / 2;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };

    if (!doc.startViewTransition) {
      setTheme(id);
      return;
    }

    const transition = doc.startViewTransition(() => {
      setTheme(id);
    });

    transition.ready.then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 500,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          pseudoElement: "::view-transition-new(root)",
        }
      );
    });
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="neo-btn bg-surface px-3 py-1.5 text-xs font-bold inline-flex items-center gap-2"
        aria-expanded={open}
        aria-label="Select theme"
      >
        <span
          className="w-3.5 h-3.5 rounded-full border border-border shrink-0"
          style={{ backgroundColor: currentTheme.color }}
        />
        <span className="hidden sm:inline font-mono text-[11px] uppercase tracking-wider">
          {currentTheme.name}
        </span>
        <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.96 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 mt-2 w-48 neo-card p-1.5 z-50 space-y-1"
          >
            <div className="px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-muted border-b border-border">
              Select Theme
            </div>
            {THEMES.map((t) => {
              const active = t.id === theme;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={(e) => handleSelectTheme(t.id, e)}
                  className={`w-full px-2.5 py-2 text-xs font-bold flex items-center justify-between transition-colors ${
                    active ? "bg-elevated" : "hover:bg-elevated/60"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-border shrink-0"
                      style={{ backgroundColor: t.color }}
                    />
                    <span>{t.name}</span>
                  </span>
                  {active && <Check className="w-3.5 h-3.5" />}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
