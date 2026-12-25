"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { onScrollSpeed, prefersReducedMotion } from "@/lib/motion";

/** Degrees. Phones scroll faster and in shorter bursts, so they lean less. */
const MOST = { mouse: 1.6, touch: 0.6 };

/**
 * Leans its contents with the scroll speed and settles them when it stops.
 * Fills its parent, which must clip it. Works only while on screen.
 */
export function ScrollWarp({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || prefersReducedMotion()) return;
    const mouse = window.matchMedia("(pointer: fine)").matches;
    const most = mouse ? MOST.mouse : MOST.touch;
    let shape = 1;
    let stop: (() => void) | undefined;

    const lean = (speed: number) => {
      if (speed === 0) {
        element.style.transform = "";
        return;
      }
      const degrees = most * Math.tanh(speed / 3);
      // Taller by what the lean uncovers, so the frame is always filled.
      const cover = 1 + shape * Math.tan(Math.abs(degrees) * (Math.PI / 180));
      element.style.transform = `skewY(${degrees.toFixed(3)}deg) scaleY(${cover.toFixed(4)})`;
    };

    const observer = new IntersectionObserver(([entry]) => {
      stop?.();
      stop = undefined;
      if (!entry.isIntersecting) return lean(0);
      shape = element.offsetWidth / Math.max(1, element.offsetHeight);
      stop = onScrollSpeed(lean);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      stop?.();
    };
  }, []);

  return (
    <div ref={ref} className="absolute inset-0">
      {children}
    </div>
  );
}
