import { create } from "zustand";
import { persist } from "zustand/middleware";

export type ThemeId = "midnight-blue" | "obsidian-dark" | "black-green";

export const THEMES: { id: ThemeId; name: string; color: string }[] = [
  { id: "midnight-blue", name: "Midnight Blue", color: "#2563EB" },
  { id: "obsidian-dark", name: "Obsidian Dark", color: "#0A0A0A" },
  { id: "black-green", name: "Black & Green", color: "#00FF66" },
];

interface ThemeState {
  theme: ThemeId;
  setTheme: (theme: ThemeId) => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      theme: "midnight-blue",
      setTheme: (theme) => {
        if (typeof document !== "undefined") {
          document.documentElement.setAttribute("data-theme", theme);
        }
        set({ theme });
      },
    }),
    {
      name: "unvague-theme-v2",
      version: 1,
      migrate: (persistedState, _version) => {
        const savedTheme =
          typeof persistedState === "object" &&
          persistedState !== null &&
          "theme" in persistedState
            ? persistedState.theme
            : undefined;
        return {
          theme: savedTheme === "obsidian-dark" ? "obsidian-dark" : "midnight-blue",
        };
      },
    }
  )
);
