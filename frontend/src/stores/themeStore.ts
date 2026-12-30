import { create } from "zustand";
import { persist } from "zustand/middleware";

export type ThemeId = "acid-lime" | "signal-red" | "forest-green" | "electric-blue" | "coffee-earth";

export const THEMES: { id: ThemeId; name: string; color: string }[] = [
  { id: "acid-lime", name: "Acid Lime", color: "#D8FF38" },
  { id: "signal-red", name: "Signal Red", color: "#F04444" },
  { id: "forest-green", name: "Forest Green", color: "#285B43" },
  { id: "electric-blue", name: "Electric Blue", color: "#2855E8" },
  { id: "coffee-earth", name: "Coffee / Earth", color: "#B98B65" },
];

interface ThemeState {
  theme: ThemeId;
  setTheme: (theme: ThemeId) => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      theme: "acid-lime",
      setTheme: (theme) => {
        if (typeof document !== "undefined") {
          document.documentElement.setAttribute("data-theme", theme);
        }
        set({ theme });
      },
    }),
    { name: "unvague-theme-v2" }
  )
);
