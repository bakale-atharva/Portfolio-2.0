"use client";

import { useSyncExternalStore } from "react";

type Theme = "light" | "dark";

let listeners: Array<() => void> = [];

function subscribe(onChange: () => void) {
  listeners.push(onChange);
  return () => {
    listeners = listeners.filter((listener) => listener !== onChange);
  };
}

function getSnapshot(): Theme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

function getServerSnapshot(): Theme {
  return "dark";
}

function applyTheme(next: Theme) {
  if (next === "dark") {
    document.documentElement.classList.add("dark");
  } else {
    document.documentElement.classList.remove("dark");
  }
  try {
    localStorage.setItem("theme", next);
  } catch {
    // Private mode / storage disabled.
  }
  listeners.forEach((listener) => listener());
}

interface ThemeToggleProps {
  className?: string;
}

/**
 * Two-cell segmented control for Light / Dark theme (Section 9.7).
 */
export function ThemeToggle({ className = "" }: ThemeToggleProps) {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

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
