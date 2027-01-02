"use client";

import { useEffect, useRef } from "react";
import type { BloomController } from "@/concept-sites/pellworth/lib/bloom/bloom";

interface BloomProps {
  getTarget: () => number;
  onFrame?: (g: number) => void;
  onFail?: () => void;
  getFlash?: (speed: number) => number;
  /** Follow getTarget exactly, for callers that do their own easing. */
  direct?: boolean;
  className?: string;
}

const sat = (x: number) => Math.min(1, Math.max(0, x));
const ramp = (a: number, b: number, x: number) => {
  const t = sat((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export function Bloom({
  getTarget,
  onFrame,
  onFail,
  getFlash,
  direct = false,
  className,
}: BloomProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const getTargetRef = useRef(getTarget);
  const onFrameRef = useRef(onFrame);
  const onFailRef = useRef(onFail);
  const getFlashRef = useRef(getFlash);

  useEffect(() => {
    getTargetRef.current = getTarget;
  }, [getTarget]);

  useEffect(() => {
    onFrameRef.current = onFrame;
  }, [onFrame]);

  useEffect(() => {
    onFailRef.current = onFail;
  }, [onFail]);

  useEffect(() => {
    getFlashRef.current = getFlash;
  }, [getFlash]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const probe = document.createElement("canvas");
    const gl = probe.getContext("webgl2") ?? probe.getContext("webgl");
    if (!gl) {
      onFailRef.current?.();
      return;
    }

    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.className = "block w-full h-full touch-pan-y";
    canvas.style.opacity = "0";
    canvas.style.transition = "opacity 600ms ease";
    container.appendChild(canvas);

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let destroyed = false;
    let bloom: BloomController | null = null;
    let rafId = 0;
    let seen = true;
    let resizeObs: ResizeObserver | null = null;
    let interObs: IntersectionObserver | null = null;
    let g = getTargetRef.current();
    let speed = 0;
    let last = performance.now();

    const onPointerMove = (e: PointerEvent) => {
      if (!bloom) return;
      const r = canvas.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      bloom.point(
        ((e.clientX - r.left) / r.width) * 2 - 1,
        1 - ((e.clientY - r.top) / r.height) * 2,
        e.buttons > 0
      );
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!bloom) return;
      const r = canvas.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      bloom.point(
        ((e.clientX - r.left) / r.width) * 2 - 1,
        1 - ((e.clientY - r.top) / r.height) * 2,
        true
      );
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!bloom) return;
      const r = canvas.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      bloom.point(
        ((e.clientX - r.left) / r.width) * 2 - 1,
        1 - ((e.clientY - r.top) / r.height) * 2,
        false
      );
    };

    const stopLoop = () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const loop = (t: number) => {
      if (destroyed || !bloom) return;
      if (!seen || document.hidden) {
        rafId = 0;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (t - last) / 1000));
      last = t;
      const to = getTargetRef.current();
      const was = g;
      g =
        direct || Math.abs(to - g) > 1.5
          ? to
          : g + (to - g) * (1 - Math.exp(-dt * 6));
      speed += (Math.abs(g - was) / dt - speed) * 0.2;

      const flash = getFlashRef.current
        ? getFlashRef.current(speed)
        : 1 - ramp(0.4, 0.8, speed);

      bloom.set(g, flash);
      bloom.render(t / 1000, dt);
      onFrameRef.current?.(g);
      rafId = window.requestAnimationFrame(loop);
    };

    const startLoop = () => {
      if (destroyed || !bloom || rafId !== 0 || !seen || document.hidden) return;
      last = performance.now();
      rafId = window.requestAnimationFrame(loop);
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else if (seen) {
        startLoop();
      }
    };

    (async () => {
      try {
        const mod = await import("@/concept-sites/pellworth/lib/bloom/bloom.js");
        if (destroyed) return;
        const created = await mod.createBloom(canvas);
        if (destroyed) {
          created.dispose();
          return;
        }
        bloom = created;
        canvas.style.opacity = "1";

        if (still) {
          bloom.set(-0.1, 0);
          bloom.render(0, 1);
          resizeObs = new ResizeObserver(() => {
            if (!bloom || destroyed) return;
            bloom.resize();
            bloom.set(-0.1, 0);
            bloom.render(0, 1);
          });
          resizeObs.observe(container);
          return;
        }

        resizeObs = new ResizeObserver(() => {
          if (!bloom || destroyed) return;
          bloom.resize();
        });
        resizeObs.observe(container);

        interObs = new IntersectionObserver(([entry]) => {
          seen = entry.isIntersecting;
          if (seen && !document.hidden) {
            startLoop();
          } else {
            stopLoop();
          }
        });
        interObs.observe(container);

        window.addEventListener("pointermove", onPointerMove, { passive: true });
        window.addEventListener("pointerdown", onPointerDown, { passive: true });
        window.addEventListener("pointerup", onPointerUp, { passive: true });
        window.addEventListener("pointercancel", onPointerUp, { passive: true });
        document.addEventListener("visibilitychange", onVisibilityChange);

        g = getTargetRef.current();
        bloom.set(g, 1);
        bloom.render(performance.now() / 1000, 1 / 60);
        onFrameRef.current?.(g);
        startLoop();
      } catch {
        if (!destroyed) {
          canvas.remove();
          onFailRef.current?.();
        }
      }
    })();

    return () => {
      destroyed = true;
      stopLoop();
      resizeObs?.disconnect();
      interObs?.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (bloom) {
        bloom.dispose();
        bloom = null;
      }
      canvas.remove();
    };
  }, [direct]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={className ?? "absolute inset-0 w-full h-full"}
    />
  );
}
