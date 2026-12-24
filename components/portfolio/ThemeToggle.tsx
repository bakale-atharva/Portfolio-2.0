"use client";

import { useSyncExternalStore } from "react";
import {
  applyTheme,
  getServerTheme,
  getTheme,
  subscribeTheme,
} from "@/lib/theme";

interface ThemeToggleProps {
  className?: string;
}

/**
 * Two-cell segmented control for Light / Dark theme (Section 9.7).
 */
export function ThemeToggle({ className = "" }: ThemeToggleProps) {
  const theme = useSyncExternalStore(
    subscribeTheme,
    getTheme,
    getServerTheme,
  );

  return (
    <div
      role="radiogroup"
      aria-label="Theme"
      className={`inline-flex border border-rule ${className}`}
    >
      {(["light", "dark"] as const).map((option) => {
        const active = theme === option;
        return (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => applyTheme(option)}
            className={`data h-8 px-2.5 text-[11px] uppercase transition-colors cursor-pointer ${
              active
                ? "inverted"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {option}
          </button>
        );
      })}
    </div>
  );
}
