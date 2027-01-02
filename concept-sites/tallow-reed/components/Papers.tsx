"use client";

import { useEffect, useRef } from "react";
import type { PapersController } from "@/concept-sites/tallow-reed/lib/papers/papers";

interface StackAnchor {
  name: string;
  x: number;
  y: number;
  width: number;
}

interface PapersProps {
  getTarget: () => number;
  onFrame?: (p: number) => void;
  onAnchors?: (anchors: StackAnchor[]) => void;
  onFail?: () => void;
}

export function Papers({
  getTarget,
  onFrame,
  onAnchors,
  onFail,
}: PapersProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const getTargetRef = useRef(getTarget);
  const onFrameRef = useRef(onFrame);
  const onAnchorsRef = useRef(onAnchors);
  const onFailRef = useRef(onFail);

  useEffect(() => {
    getTargetRef.current = getTarget;
  }, [getTarget]);

  useEffect(() => {
    onFrameRef.current = onFrame;
  }, [onFrame]);

  useEffect(() => {
    onAnchorsRef.current = onAnchors;
  }, [onAnchors]);

  useEffect(() => {
    onFailRef.current = onFail;
  }, [onFail]);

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
    container.appendChild(canvas);

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let destroyed = false;
    let ctrl: PapersController | null = null;
    let rafId = 0;
    let seen = true;
    let resizeObs: ResizeObserver | null = null;
    let interObs: IntersectionObserver | null = null;
    let p = getTargetRef.current();
    let last = performance.now();

    const onPointerMove = (e: PointerEvent) => {
      if (!ctrl) return;
      const r = canvas.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      ctrl.point(
        ((e.clientX - r.left) / r.width) * 2 - 1,
        1 - ((e.clientY - r.top) / r.height) * 2
      );
    };

    const stopLoop = () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const loop = (t: number) => {
      if (destroyed || !ctrl) return;
      if (!seen || document.hidden) {
        rafId = 0;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (t - last) / 1000));
      last = t;
      const to = getTargetRef.current();
      p += (to - p) * (1 - Math.exp(-dt * 6));
      ctrl.set(p);
      ctrl.render(t / 1000, dt);
      onFrameRef.current?.(p);
      rafId = window.requestAnimationFrame(loop);
    };

    const startLoop = () => {
      if (destroyed || !ctrl || rafId !== 0 || !seen || document.hidden) return;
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
        const mod = await import("@/concept-sites/tallow-reed/lib/papers/papers.js");
        if (destroyed) return;
        const created = await mod.createPapers(canvas);
        if (destroyed) {
          created.dispose();
          return;
        }
        ctrl = created;

        if (still) {
          ctrl.set(1);
          ctrl.render(0, 1);
          onAnchorsRef.current?.(ctrl.anchors());
          resizeObs = new ResizeObserver(() => {
            if (!ctrl || destroyed) return;
            ctrl.resize();
            ctrl.set(1);
            ctrl.render(0, 1);
            onAnchorsRef.current?.(ctrl.anchors());
          });
          resizeObs.observe(container);
          return;
        }

        // Measure anchors at p = 1, then restore initial p
        ctrl.set(1);
        ctrl.render(0, 1 / 60);
        onAnchorsRef.current?.(ctrl.anchors());
        ctrl.set(p);
        ctrl.render(0, 1 / 60);
        onFrameRef.current?.(p);

        resizeObs = new ResizeObserver(() => {
          if (!ctrl || destroyed) return;
          ctrl.resize();
          const prevP = p;
          ctrl.set(1);
          ctrl.render(0, 1 / 60);
          onAnchorsRef.current?.(ctrl.anchors());
          ctrl.set(prevP);
          ctrl.render(0, 1 / 60);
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
        document.addEventListener("visibilitychange", onVisibilityChange);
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
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (ctrl) {
        ctrl.dispose();
        ctrl = null;
      }
      canvas.remove();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="absolute inset-0 w-full h-full"
    />
  );
}
