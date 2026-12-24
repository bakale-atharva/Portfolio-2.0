import { remember } from "@/lib/consent";

export type Theme = "light" | "dark";

const listeners = new Set<() => void>();

export function subscribeTheme(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export function getTheme(): Theme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

export function getServerTheme(): Theme {
  return "dark";
}

export function applyTheme(next: Theme) {
  document.documentElement.classList.toggle("dark", next === "dark");
  remember("theme", next);
  listeners.forEach((listener) => listener());
}
