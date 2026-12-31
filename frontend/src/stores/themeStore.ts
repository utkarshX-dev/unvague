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
  snowEnabled: boolean;
  toggleSnow: () => void;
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
      snowEnabled: true,
      toggleSnow: () => set((state) => ({ snowEnabled: !state.snowEnabled })),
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
        const savedSnow =
          typeof persistedState === "object" &&
          persistedState !== null &&
          "snowEnabled" in persistedState &&
          typeof persistedState.snowEnabled === "boolean"
            ? persistedState.snowEnabled
            : true;
        return {
          theme: savedTheme === "obsidian-dark" ? "obsidian-dark" : "midnight-blue",
          snowEnabled: savedSnow,
        };
      },
    }
  )
);
