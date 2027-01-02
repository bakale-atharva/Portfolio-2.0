"use client";

import { Link } from "@/concept-sites/pennard-row/lib/nav";
import { usePathname, useRouter } from "@/concept-sites/pennard-row/lib/nav";
import { useCallback, useEffect, useRef, useState } from "react";
import type { BuildingController } from "@/concept-sites/pennard-row/lib/building/building";
import { HOMES } from "@/concept-sites/pennard-row/lib/pennard";
import { formatDay } from "@/concept-sites/pennard-row/lib/time";

export function BuildingStage() {
  const pathname = usePathname();
  const router = useRouter();

  const homeMatch = pathname.startsWith("/homes/")
    ? pathname.slice("/homes/".length).split("/")[0]
    : null;
  const activeHome = homeMatch
    ? HOMES.find((h) => h.id === homeMatch) ?? null
    : null;
  const isUnknownHome = homeMatch !== null && activeHome === null;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<BuildingController | null>(null);
  const labelRefs = useRef<Record<string, HTMLSpanElement | null>>({});
  // Starts below zero so the front holds for a moment before the turn
  const autoTurnRef = useRef(-0.4);
  const stoppedAutoRef = useRef(false);
  const arrivedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const routerRef = useRef(router);

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  // The home the camera has reached. Its words show only then
  const [arrivedAt, setArrivedAt] = useState<string | null>(homeMatch);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    routerRef.current = router;
  }, [router]);

  const stopAutoTurn = useCallback(() => {
    stoppedAutoRef.current = true;
  }, []);

  // Mount one BuildingController across / and /homes/[id]
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let destroyed = false;
    const probe = document.createElement("canvas");
    const gl = probe.getContext("webgl2") ?? probe.getContext("webgl");
    if (!gl) {
      queueMicrotask(() => {
        if (!destroyed) setWebglFailed(true);
      });
      return () => {
        destroyed = true;
      };
    }

    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.className = "block w-full h-full touch-pan-y cursor-grab active:cursor-grabbing";
    container.appendChild(canvas);

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let ctrl: BuildingController | null = null;
    let rafId = 0;
    let seen = true;
    let resizeObs: ResizeObserver | null = null;
    let interObs: IntersectionObserver | null = null;
    let dragX: number | null = null;
    let moved = 0;
    let last = performance.now();

    const toNdc = (e: PointerEvent): [number, number] => {
      const r = canvas.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return [0, 0];
      return [
        ((e.clientX - r.left) / r.width) * 2 - 1,
        1 - ((e.clientY - r.top) / r.height) * 2,
      ];
    };

    // With reduced motion there's no loop, so each change draws one frame
    const drawStill = () => {
      if (!still || !ctrl) return;
      ctrl.render(0, 1 / 60, true);
      updateLabels();
    };

    const onPointerDown = (e: PointerEvent) => {
      stopAutoTurn();
      dragX = e.clientX;
      moved = 0;
      canvas.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!ctrl) return;
      if (dragX !== null) {
        const dx = e.clientX - dragX;
        if (Math.abs(dx) > 1) stopAutoTurn();
        ctrl.drag(dx);
        moved += Math.abs(dx);
        dragX = e.clientX;
        drawStill();
      } else {
        const [x, y] = toNdc(e);
        ctrl.point(x, y);
        drawStill();
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (ctrl && dragX !== null && moved < 6) {
        const [x, y] = toNdc(e);
        ctrl.press(x, y);
      }
      dragX = null;
    };

    // The browser took the touch over to scroll, so it isn't a press
    const onPointerCancel = () => {
      dragX = null;
    };

    const stopLoop = () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const updateLabels = () => {
      if (!ctrl) return;
      const list = ctrl.labels();
      for (const item of list) {
        const el = labelRefs.current[item.id];
        if (!el) continue;
        if (item.seen) {
          el.style.opacity = "1";
          el.style.transform = `translate3d(${Math.round(item.x)}px, ${Math.round(item.y)}px, 0)`;
        } else {
          el.style.opacity = "0";
        }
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

      if (!stoppedAutoRef.current && autoTurnRef.current < Math.PI * 2) {
        const step = dt * 0.28;
        if (autoTurnRef.current >= 0) ctrl.turn(step);
        autoTurnRef.current += step;
      }

      ctrl.render(t / 1000, dt, false);
      updateLabels();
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
        const mod = await import("@/concept-sites/pennard-row/lib/building/building.js");
        if (destroyed) return;
        const created = mod.createBuilding(canvas, HOMES, {
          onHover: (id) => {
            if (!destroyed) setHoveredId(id);
          },
          onPick: (id) => {
            if (!destroyed) routerRef.current.push(`/homes/${id}`);
          },
        });
        if (destroyed) {
          created.dispose();
          return;
        }
        ctrl = created;
        controllerRef.current = created;

        if (homeMatch && HOMES.some((h) => h.id === homeMatch)) {
          created.goTo(homeMatch);
          created.render(0, 1 / 60, true);
        }

        canvas.addEventListener("pointerdown", onPointerDown);
        canvas.addEventListener("pointermove", onPointerMove);
        canvas.addEventListener("pointerup", onPointerUp);
        canvas.addEventListener("pointercancel", onPointerCancel);

        if (still) {
          stoppedAutoRef.current = true;
          created.render(0, 1 / 60, true);
          updateLabels();
          resizeObs = new ResizeObserver(() => {
            if (!ctrl || destroyed) return;
            ctrl.resize();
            ctrl.render(0, 1 / 60, true);
            updateLabels();
          });
          resizeObs.observe(container);
          return;
        }

        resizeObs = new ResizeObserver(() => {
          if (!ctrl || destroyed) return;
          ctrl.resize();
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

        document.addEventListener("visibilitychange", onVisibilityChange);
        startLoop();
      } catch {
        if (!destroyed) {
          canvas.remove();
          setWebglFailed(true);
        }
      }
    })();

    return () => {
      destroyed = true;
      stopLoop();
      resizeObs?.disconnect();
      interObs?.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerCancel);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (ctrl) {
        ctrl.dispose();
        ctrl = null;
      }
      controllerRef.current = null;
      canvas.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync route changes (/ <-> /homes/[id]) with camera flight
  useEffect(() => {
    const ctrl = controllerRef.current;
    const still =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (arrivedTimerRef.current) {
      clearTimeout(arrivedTimerRef.current);
      arrivedTimerRef.current = null;
    }

    if (activeHome) {
      stopAutoTurn();
      if (ctrl) {
        ctrl.goTo(activeHome.id);
        if (still) {
          ctrl.render(0, 1 / 60, true);
        }
      }
      const id = activeHome.id;
      arrivedTimerRef.current = setTimeout(
        () => setArrivedAt(id),
        still || webglFailed ? 0 : 1850
      );
    } else {
      if (ctrl) {
        ctrl.goTo(null);
        if (still) {
          ctrl.render(0, 1 / 60, true);
        }
      }
    }

    return () => {
      if (arrivedTimerRef.current) {
        clearTimeout(arrivedTimerRef.current);
        arrivedTimerRef.current = null;
      }
      if (activeHome) setArrivedAt(null);
    };
  }, [activeHome, stopAutoTurn, webglFailed]);

  // Escape goes back outside from /homes/[id]
  useEffect(() => {
    if (!activeHome) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        router.push("/");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeHome, router]);

  function handleTurn(delta: number) {
    stopAutoTurn();
    const ctrl = controllerRef.current;
    if (!ctrl) return;
    ctrl.turn(delta);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still) ctrl.render(0, 1 / 60, true);
  }

  function handleHoverHome(id: string | null) {
    setHoveredId(id);
    const ctrl = controllerRef.current;
    if (!ctrl || activeHome) return;
    if (id) stopAutoTurn();
    ctrl.hover(id, Boolean(id));
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still) ctrl.render(0, 1 / 60, true);
  }

  if (isUnknownHome) {
    return (
      <div className="pr-gutter py-16 md:py-24 bg-paper text-ink flex-1">
        <h1 className="pr-heading text-[40px] md:text-[64px] m-0 max-w-[16ch]">
          There&apos;s no empty home with that number.
        </h1>
        <div className="mt-8">
          <Link href="/" className="pr-btn-ink">
            See the building
          </Link>
        </div>
      </div>
    );
  }

  const showRoomWords =
    activeHome !== null && (arrivedAt === activeHome.id || webglFailed);

  return (
    <div className="relative flex-1 flex flex-col md:block bg-paper text-ink">
      {/* 3D Canvas area */}
      {!webglFailed && (
        <div
          role="group"
          tabIndex={activeHome ? -1 : 0}
          aria-label={
            activeHome
              ? undefined
              : "Pennard Row building. Use left and right arrow keys to turn."
          }
          onKeyDown={(e) => {
            if (activeHome) return;
            if (e.key === "ArrowLeft") {
              e.preventDefault();
              handleTurn(-0.79);
            } else if (e.key === "ArrowRight") {
              e.preventDefault();
              handleTurn(0.79);
            }
          }}
          className="relative w-full h-[58svh] md:fixed md:inset-x-0 md:top-[94px] md:bottom-0 md:h-auto z-0 overflow-hidden bg-paper focus-visible:outline-offset-[-6px]"
        >
          <div ref={containerRef} className="absolute inset-0 w-full h-full" />

          {/* Floating window labels on outside view */}
          {!activeHome && (
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none"
            >
              {HOMES.map((home) => (
                <span
                  key={home.id}
                  ref={(el) => {
                    labelRefs.current[home.id] = el;
                  }}
                  className="absolute top-0 left-0 px-1.5 py-0.5 bg-paper/90 border border-ink text-[12px] font-medium pr-tabular text-ink opacity-0 transition-opacity duration-150"
                >
                  {home.id}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Outside view: Left-third list */}
      {/* It stays on the page inside a home, so it can slide out and back */}
        <section
          aria-labelledby="outside-heading"
          inert={activeHome !== null}
          className={`z-10 pr-gutter py-8 md:py-12 md:w-[36%] md:min-w-[340px] md:max-w-[460px] transition-transform duration-500 ease-in-out motion-reduce:transition-none ${
            activeHome
              ? "max-md:hidden absolute top-0 left-0 -translate-x-[110%]"
              : "relative"
          }`}
        >
          <h1
            id="outside-heading"
            className="pr-heading text-[36px] md:text-[48px] m-0 text-ink"
          >
            Six windows are lit. Each one&apos;s empty.
          </h1>

          <ul className="mt-6 border-t-2 border-ink list-none m-0 p-0">
            {HOMES.map((home) => {
              const isLit = hoveredId === home.id;
              return (
                <li key={home.id} className="border-b-2 border-ink">
                  <Link
                    href={`/homes/${home.id}`}
                    onPointerEnter={() => handleHoverHome(home.id)}
                    onPointerLeave={() => handleHoverHome(null)}
                    onFocus={() => handleHoverHome(home.id)}
                    onBlur={() => handleHoverHome(null)}
                    className={`min-h-[52px] py-3 px-2 -mx-2 grid grid-cols-[44px_1fr_auto] items-baseline gap-3 no-underline transition-colors ${
                      isLit
                        ? "bg-ink text-paper"
                        : "text-ink hover:bg-ink/[0.05]"
                    }`}
                  >
                    <span className="pr-heading text-[18px] pr-tabular">
                      {home.id}
                    </span>
                    <span className="text-[16px] font-medium">{home.name}</span>
                    <span className="text-[16px] font-medium pr-tabular">
                      ${home.rent.toLocaleString("en-US")}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>

          {!webglFailed && (
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => handleTurn(-0.79)}
                className="pr-btn-outline"
              >
                Turn left
              </button>
              <button
                type="button"
                onClick={() => handleTurn(0.79)}
                className="pr-btn-outline"
              >
                Turn right
              </button>
            </div>
          )}
        </section>

      {/* Inside a home view: Right half */}
      {activeHome && (
        <section
          aria-labelledby="home-detail-heading"
          className={`relative z-10 pr-gutter py-10 md:py-16 md:w-[46%] md:ml-auto transition-opacity duration-300 ${
            showRoomWords ? "opacity-100" : "opacity-0 pointer-events-none"
          }`}
        >
          <h1
            id="home-detail-heading"
            className="pr-heading text-[48px] md:text-[clamp(40px,4.5vw,76px)] m-0 text-ink"
          >
            {activeHome.id}
            <br />
            {activeHome.name}
          </h1>
          <p className="mt-4 mb-0 text-[18px] text-ink max-w-[38ch]">
            {activeHome.line}
          </p>

          <dl className="mt-8 border-t-2 border-ink m-0">
            <div className="py-3.5 border-b-2 border-ink grid grid-cols-[130px_1fr] gap-4">
              <dt className="text-[15px] text-ink/75">Rent</dt>
              <dd className="m-0 font-medium pr-tabular">
                ${activeHome.rent.toLocaleString("en-US")} a month
              </dd>
            </div>
            <div className="py-3.5 border-b-2 border-ink grid grid-cols-[130px_1fr] gap-4">
              <dt className="text-[15px] text-ink/75">Size</dt>
              <dd className="m-0 font-medium pr-tabular">
                {activeHome.size} square feet
              </dd>
            </div>
            <div className="py-3.5 border-b-2 border-ink grid grid-cols-[130px_1fr] gap-4">
              <dt className="text-[15px] text-ink/75">Floor</dt>
              <dd className="m-0 font-medium pr-tabular">
                {activeHome.floor === 0 ? "Ground" : activeHome.floor}
              </dd>
            </div>
            <div className="py-3.5 border-b-2 border-ink grid grid-cols-[130px_1fr] gap-4">
              <dt className="text-[15px] text-ink/75">Free from</dt>
              <dd className="m-0 font-medium">
                {formatDay(activeHome.from, { month: "long", day: "numeric" })}
              </dd>
            </div>
          </dl>

          <div className="mt-8 flex flex-wrap gap-3">
            {(() => {
              const idx = HOMES.findIndex((h) => h.id === activeHome.id);
              const nextHome = HOMES[(idx + 1) % HOMES.length];
              return (
                <Link
                  href={`/homes/${nextHome.id}`}
                  className="pr-btn-ink"
                >
                  Next empty home
                </Link>
              );
            })()}
            <Link href="/" className="pr-btn-outline">
              Back outside
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
