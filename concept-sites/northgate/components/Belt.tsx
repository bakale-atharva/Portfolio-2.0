"use client";

import { useEffect, useRef } from "react";
import type { BeltController } from "@/concept-sites/northgate/lib/belt/belt";

interface BeltProps {
  getTarget: () => number;
  onFrame?: (p: number) => void;
  onEdge?: (edge: { top: number; bottom: number }) => void;
  onFail?: () => void;
}

export function Belt({ getTarget, onFrame, onEdge, onFail }: BeltProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const getTargetRef = useRef(getTarget);
  const onFrameRef = useRef(onFrame);
  const onEdgeRef = useRef(onEdge);
  const onFailRef = useRef(onFail);

  useEffect(() => {
    getTargetRef.current = getTarget;
  }, [getTarget]);

  useEffect(() => {
    onFrameRef.current = onFrame;
  }, [onFrame]);

  useEffect(() => {
    onEdgeRef.current = onEdge;
  }, [onEdge]);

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
    let belt: BeltController | null = null;
    let rafId = 0;
    let seen = true;
    let resizeObs: ResizeObserver | null = null;
    let interObs: IntersectionObserver | null = null;

    const onPointerMove = (e: PointerEvent) => {
      if (!belt) return;
      const r = canvas.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      belt.point(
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

    const skipIntro =
      window.location.hash === "#week" || getTargetRef.current() > 0.55;
    const introStart = performance.now();
    let p = skipIntro ? 1 : 0;
    let last = introStart;

    const loop = (t: number) => {
      if (destroyed || !belt) return;
      if (!seen || document.hidden) {
        rafId = 0;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (t - last) / 1000));
      last = t;

      const introProgress = skipIntro
        ? 1
        : Math.min(1, Math.max(0, (t - introStart) / 2800));
      const introEased = 1 - Math.pow(1 - introProgress, 3);
      const introP = introEased * 0.5;

      const scrollP = getTargetRef.current();
      const to = Math.max(introP, scrollP);
      p += (to - p) * (1 - Math.exp(-dt * 6));

      belt.set(p);
      belt.render(t / 1000, dt);
      onFrameRef.current?.(p);
      rafId = window.requestAnimationFrame(loop);
    };

    const startLoop = () => {
      if (destroyed || !belt || rafId !== 0 || !seen || document.hidden) return;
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
        const mod = await import("@/concept-sites/northgate/lib/belt/belt.js");
        if (destroyed) return;
        const created = mod.createBelt(canvas);
        if (destroyed) {
          created.dispose();
          return;
        }
        belt = created;

        if (still) {
          // No movement: show the finished knot and leave it there
          belt.set(0.5);
          belt.render(0, 1);
          resizeObs = new ResizeObserver(() => {
            if (!belt || destroyed) return;
            belt.resize();
            belt.set(0.5);
            belt.render(0, 1);
          });
          resizeObs.observe(container);
          return;
        }

        // Render once at p = 1 to measure exact camera-projected edge(), then restore p
        belt.set(1);
        belt.render(0, 1 / 60);
        onEdgeRef.current?.(belt.edge());
        belt.set(p);
        belt.render(0, 1 / 60);
        onFrameRef.current?.(p);

        resizeObs = new ResizeObserver(() => {
          if (!belt || destroyed) return;
          belt.resize();
          const prevP = p;
          belt.set(1);
          belt.render(0, 1 / 60);
          onEdgeRef.current?.(belt.edge());
          belt.set(prevP);
          belt.render(0, 1 / 60);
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
      if (belt) {
        belt.dispose();
        belt = null;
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
