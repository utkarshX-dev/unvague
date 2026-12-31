"use client";

import { Snowflake } from "lucide-react";
import { useThemeStore } from "@/stores/themeStore";

export function SnowToggle() {
  const snowEnabled = useThemeStore((s) => s.snowEnabled);
  const toggleSnow = useThemeStore((s) => s.toggleSnow);

  return (
    <button
      type="button"
      onClick={toggleSnow}
      aria-label={snowEnabled ? "Turn off snow" : "Turn on snow"}
      aria-pressed={snowEnabled}
      title={snowEnabled ? "Turn off snow" : "Turn on snow"}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border transition-colors ${
        snowEnabled
          ? "bg-elevated text-foreground hover:bg-surface"
          : "bg-surface text-muted opacity-60 hover:bg-elevated hover:text-foreground hover:opacity-100"
      }`}
    >
      <Snowflake size={16} />
    </button>
  );
}
