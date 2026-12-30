"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { SwatchBook, Check } from "lucide-react";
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
    <div
      ref={containerRef}
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="neo-btn bg-surface px-3 py-2 inline-flex items-center justify-center gap-2 rounded-md text-xs font-bold"
        aria-expanded={open}
        aria-label={`Theme: ${currentTheme.name}`}
        title={`Theme: ${currentTheme.name}`}
      >
        <SwatchBook className="w-4 h-4" style={{ color: "var(--color-primary)" }} />
        <span>Themes</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.96 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 pt-2 z-50"
          >
            <div className="neo-card w-52 p-2 space-y-1">
              <div className="px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-muted border-b border-border">
                Theme Palette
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
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
