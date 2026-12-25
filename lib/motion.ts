/** Timing for the public pages. `globals.css` holds the same values for CSS. */
export const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;

/** In milliseconds. */
export const DURATION = {
  /** Content arriving. */
  enter: 200,
  /** A title decoding, or the page being swept. */
  signature: 500,
} as const;

const REDUCED = "(prefers-reduced-motion: reduce)";
export const prefersReducedMotion = () => window.matchMedia(REDUCED).matches;

type SpeedListener = (speed: number) => void;
const listeners = new Set<SpeedListener>();
let frame = 0;
let lastY = 0;
let lastTime = 0;
let speed = 0;

/** Screens per second, eased towards the newest reading so it never jumps. */
export function nextSpeed(
  previous: number,
  movedPx: number,
  elapsedMs: number,
  screenPx: number,
) {
  if (elapsedMs <= 0 || screenPx <= 0) return previous;
  const measured = (movedPx / screenPx) * (1000 / elapsedMs);
  const eased =
    previous + (measured - previous) * (1 - Math.exp(-elapsedMs / 90));
  return Math.abs(eased) < 0.005 && movedPx === 0 ? 0 : eased;
}

function tick(now: number) {
  const { scrollY, innerHeight } = window;
  speed = nextSpeed(speed, scrollY - lastY, now - lastTime, innerHeight);
  lastY = scrollY;
  lastTime = now;
  listeners.forEach((listener) => listener(speed));
  frame = speed === 0 ? 0 : requestAnimationFrame(tick);
}

function wake() {
  if (frame) return;
  lastTime = performance.now();
  // The page has already moved once by now, so this first step is missed.
  lastY = window.scrollY;
  speed ||= 0.006;
  frame = requestAnimationFrame(tick);
}

/**
 * One reading of the page's scroll speed, shared by everything that reacts to
 * it. It follows the real scroll position, so it is right with and without
 * Lenis, and it sleeps while the page is still. Returns a cleanup.
 */
export function onScrollSpeed(listener: SpeedListener) {
  if (listeners.size === 0) {
    window.addEventListener("scroll", wake, { passive: true });
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size > 0) return;
    window.removeEventListener("scroll", wake);
    cancelAnimationFrame(frame);
    frame = speed = 0;
  };
}
