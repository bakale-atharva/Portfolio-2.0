import { remember } from "@/lib/consent";
import { prefersReducedMotion } from "@/lib/motion";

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

let sweep: ViewTransition | null = null;

/**
 * Sweeps the page into the other theme where the browser can, and switches at
 * once where it can't. A second switch drops the first sweep, never its result.
 */
export function applyTheme(next: Theme) {
  const root = document.documentElement;
  const change = () => {
    root.classList.toggle("dark", next === "dark");
    listeners.forEach((listener) => listener());
  };

  remember("theme", next);
  sweep?.skipTransition();
  if (
    !document.startViewTransition ||
    prefersReducedMotion() ||
    document.hidden ||
    (!sweep && getTheme() === next)
  ) {
    change();
    return;
  }

  root.dataset.sweep = next;
  const current = document.startViewTransition(change);
  sweep = current;
  // A skipped sweep rejects `ready`. The theme has still changed.
  current.ready.catch(() => {});
  current.finished
    .catch(() => {})
    .then(() => {
      if (sweep !== current) return;
      sweep = null;
      delete root.dataset.sweep;
    });
}
