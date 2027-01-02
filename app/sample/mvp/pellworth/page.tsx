"use client";

import { Link } from "@/concept-sites/pellworth/lib/nav";
import { useCallback, useEffect, useRef, useState } from "react";
import { Bloom } from "@/concept-sites/pellworth/components/Bloom";
import { SIDE } from "@/concept-sites/pellworth/lib/bloom/side";
import { ramp, roomAt } from "@/concept-sites/pellworth/lib/bloom/stage";
import { formatPrice, formatTime, TREATMENTS } from "@/concept-sites/pellworth/lib/treatments";

type FridayFilter = "none" | "2-days" | "week";

const FRIDAY_OPTIONS: readonly {
  id: FridayFilter;
  label: string;
  maxDays: number | null;
}[] = [
  { id: "none", label: "None", maxDays: 0 },
  { id: "2-days", label: "2 days", maxDays: 2 },
  { id: "week", label: "A week", maxDays: null },
];

export default function HomePage() {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const openRef = useRef<HTMLElement | null>(null);
  const sceneRefs = useRef<(HTMLElement | null)[]>([]);
  const nameRefs = useRef<(HTMLDivElement | null)[]>([]);
  const endRef = useRef<HTMLElement | null>(null);
  const [filter, setFilter] = useState<FridayFilter>("week");

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const probe = document.createElement("canvas");
    const gl = probe.getContext("webgl2") ?? probe.getContext("webgl");
    if (!still && gl) {
      wrapper.dataset.bloomActive = "true";
    } else {
      delete wrapper.dataset.bloomActive;
    }

    const fit = () => {
      const w = window.innerWidth;
      const phone = w < 768;
      nameRefs.current.forEach((n, i) => {
        if (!n) return;
        n.style.setProperty("--fs", "100px");
        const children = Array.from(n.children) as HTMLElement[];
        const m = Math.max(1, ...children.map((e) => e.offsetWidth));
        const fs = Math.min(
          ((w * (phone ? 0.86 : i === 1 ? 0.39 : 0.5)) / m) * 100,
          w * (phone ? 0.25 : 0.19),
          window.innerHeight * (phone ? 0.13 : 0.3)
        );
        n.style.setProperty("--fs", `${fs}px`);
      });
    };

    let cancelled = false;
    document.fonts.load("100px Gloock").then(() => {
      if (!cancelled) fit();
    });
    fit();
    window.addEventListener("resize", fit);
    return () => {
      cancelled = true;
      window.removeEventListener("resize", fit);
    };
  }, []);

  const getTarget = useCallback(() => {
    const wrapper = wrapperRef.current;
    const openEl = openRef.current;
    const s0 = sceneRefs.current[0];
    const s1 = sceneRefs.current[1];
    if (!wrapper || !openEl || !s0 || !s1) return -1;

    const y = Math.max(0, -wrapper.getBoundingClientRect().top);
    const H = openEl.offsetHeight;
    if (y < H) return y / H - 1;
    const step = s1.offsetTop - s0.offsetTop;
    if (step <= 0) return 0;
    return Math.min(7, (y - H) / step);
  }, []);

  const onFrame = useCallback((g: number) => {
    const stageEl = stageRef.current;
    if (stageEl) {
      stageEl.style.setProperty("--room", roomAt(g));
      // On phones the Friday list sits on top of the flower, so the flower steps back.
      const fade = window.innerWidth < 1024 ? 0.72 * ramp(6.3, 6.6, g) : 0;
      stageEl.style.setProperty("--flower", String(1 - fade));
      const idx = Math.min(6, Math.max(0, Math.floor(g)));
      const hx = 50 + (window.innerWidth < 768 ? 0 : SIDE[idx] * 18);
      stageEl.style.setProperty("--hx", `${hx}%`);
      const lampAlpha =
        g < 6 ? 0.1 * ramp(-0.7, 0, g) * (1 - ramp(5.9, 6.1, g)) : 0;
      stageEl.style.setProperty(
        "--lamp",
        g < 6 ? `rgba(255,232,210,${lampAlpha})` : "transparent"
      );
    }

    const openEl = openRef.current;
    if (openEl) {
      openEl.style.setProperty("--show", String(1 - ramp(-0.4, -0.1, g)));
    }

    sceneRefs.current.forEach((s, i) => {
      const p = g - i;
      if (s) {
        const v = ramp(0.1, 0.2, p) * (1 - ramp(0.8, 0.9, p));
        s.style.setProperty("--show", String(v));
        s.toggleAttribute("data-off", v < 0.5);
      }

      const nm = nameRefs.current[i];
      if (nm) {
        nm.style.visibility = p > 0 && p < 1 ? "visible" : "hidden";
        nm.style.opacity = String(
          ramp(0.03, 0.16, p) * (1 - ramp(0.84, 0.97, p))
        );
        const d = p - 0.5;
        const far = (x: number) =>
          x * 3 + Math.sign(x) * Math.pow(Math.max(0, Math.abs(x) - 0.3), 2) * 900;
        const [a, b] = nm.children as unknown as [HTMLElement, HTMLElement];
        if (a && b) {
          a.style.transform = `translate3d(${far(d) * -1}vw,0,0)`;
          b.style.transform = `translate3d(${far(d)}vw,0,0)`;
        }
      }
    });

    const endEl = endRef.current;
    if (endEl) {
      endEl.style.setProperty("--show", String(ramp(6.4, 6.6, g)));
    }
  }, []);

  const onFail = useCallback(() => {
    const wrapper = wrapperRef.current;
    if (wrapper) {
      delete wrapper.dataset.bloomActive;
    }
  }, []);

  const handleSeeTreatments = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>) => {
      const wrapper = wrapperRef.current;
      const openEl = openRef.current;
      const s0 = sceneRefs.current[0];
      const s1 = sceneRefs.current[1];
      if (!wrapper || !openEl || !s0 || !s1) return;
      if (wrapper.dataset.bloomActive !== "true") return;
      e.preventDefault();
      const wrapperTop = window.scrollY + wrapper.getBoundingClientRect().top;
      const H = openEl.offsetHeight;
      const step = s1.offsetTop - s0.offsetTop;
      window.scrollTo({ top: wrapperTop + H + 0.3 * step, behavior: "smooth" });
    },
    []
  );

  const handleSceneFocus = useCallback((index: number) => {
    const wrapper = wrapperRef.current;
    const openEl = openRef.current;
    const s0 = sceneRefs.current[0];
    const s1 = sceneRefs.current[1];
    const targetEl = sceneRefs.current[index];
    if (!wrapper || !openEl || !s0 || !s1 || !targetEl) return;
    if (!targetEl.hasAttribute("data-off")) return;

    const wrapperTop = window.scrollY + wrapper.getBoundingClientRect().top;
    const H = openEl.offsetHeight;
    const step = s1.offsetTop - s0.offsetTop;
    const dest = wrapperTop + H + (index + 0.45) * step;
    window.scrollTo({ top: dest, behavior: "instant" });
  }, []);

  const activeMaxDays =
    FRIDAY_OPTIONS.find((opt) => opt.id === filter)?.maxDays ?? null;

  return (
    <div ref={wrapperRef} className="relative">
      <div ref={stageRef} className="pw-stage">
        <div className="pw-names" aria-hidden="true">
          {TREATMENTS.map((treatment, i) => (
            <div
              key={treatment.slug}
              ref={(el) => {
                nameRefs.current[i] = el;
              }}
              data-right={SIDE[i] < 0 ? "" : undefined}
              className="pw-giant-name"
            >
              <span>{treatment.giantLines[0]}</span>
              <span>{treatment.giantLines[1]}</span>
            </div>
          ))}
        </div>
        <div className="pw-bloom-canvas-wrap">
          <Bloom getTarget={getTarget} onFrame={onFrame} onFail={onFail} />
        </div>
      </div>

      <div className="pw-over">
        {/* 1. Opening */}
        <section ref={openRef} aria-label="Opening" className="pw-open">
          <div className="pw-words">
            <h1 className="pw-home-heading m-0">
              Know how long before you book.
            </h1>
            <p>
              Every treatment at Pellworth, measured in minutes in the chair and
              days of recovery.
            </p>
            <div className="mt-3 flex items-center gap-6">
              <a
                href="#s0"
                onClick={handleSeeTreatments}
                className="pw-btn"
              >
                See the treatments
              </a>
            </div>
          </div>
        </section>

        {/* 2. Six scenes */}
        {TREATMENTS.map((treatment, i) => {
          const isRight = SIDE[i] < 0;
          return (
            <section
              key={treatment.slug}
              id={`s${i}`}
              ref={(el) => {
                sceneRefs.current[i] = el;
              }}
              aria-labelledby={`scene-heading-${treatment.slug}`}
              className="pw-scene"
            >
              <div
                data-right={isRight ? "" : undefined}
                className="pw-words"
              >
                <h2
                  id={`scene-heading-${treatment.slug}`}
                  className="pw-scene-title pw-section-heading m-0"
                >
                  {treatment.name}
                </h2>
                <p>{treatment.line}</p>
                <p className="font-medium pw-tabular">
                  {formatTime(treatment)} {formatPrice(treatment.priceUsd)}
                </p>
                <div className="mt-3 flex items-center gap-6">
                  <Link
                    href={`/book?treatment=${treatment.slug}`}
                    onFocus={() => handleSceneFocus(i)}
                    className="pw-btn"
                  >
                    Book this<span className="sr-only"> {treatment.name}</span>
                  </Link>
                  <Link
                    href={`/treatments/${treatment.slug}`}
                    onFocus={() => handleSceneFocus(i)}
                    className="underline underline-offset-[5px] text-current min-h-[44px] inline-flex items-center"
                  >
                    What happens
                    <span className="sr-only"> in {treatment.name}</span>
                  </Link>
                </div>
              </div>
            </section>
          );
        })}

        {/* 3. Friday */}
        <section
          ref={endRef}
          aria-labelledby="friday-heading"
          className="pw-end min-h-[100svh] pw-gutter pb-16 flex flex-col justify-between"
        >
          <div className="w-full lg:w-[42%] py-16">
            <h2
              id="friday-heading"
              className="pw-section-heading m-0 text-ink"
            >
              Got something on Friday?
            </h2>
            <p className="pw-prose mt-4 mb-0 text-ink">
              Tell us how many days you have. We&apos;ll show you what fits.
            </p>

            <div
              role="group"
              aria-label="Recovery days available"
              className="mt-8 flex flex-wrap gap-3"
            >
              {FRIDAY_OPTIONS.map((opt) => {
                const pressed = filter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={pressed}
                    onClick={() => setFilter(opt.id)}
                    className={`min-h-[48px] px-6 text-[16px] font-medium border cursor-pointer transition-colors ${
                      pressed
                        ? "bg-action text-ground border-action"
                        : "bg-ground/80 text-ink border-ink hover:border-action hover:text-action"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <ul className="mt-10 border-t border-[var(--hairline)] list-none m-0 p-0">
              {TREATMENTS.map((treatment) => {
                const fits =
                  activeMaxDays === null ||
                  treatment.recoveryMax <= activeMaxDays;

                if (!fits) {
                  return (
                    <li
                      key={treatment.slug}
                      aria-hidden="true"
                      className="border-b border-[var(--hairline)] py-5 lg:py-4 opacity-25 pointer-events-none select-none flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 sm:gap-6 lg:flex-col lg:gap-1"
                    >
                      <span className="pw-treatment-name text-ink">
                        {treatment.name}
                      </span>
                      <span className="pw-tabular flex flex-wrap items-baseline gap-x-5 gap-y-1 text-[16px] text-ink">
                        <span>{formatTime(treatment)}</span>
                        <span className="font-medium">
                          {formatPrice(treatment.priceUsd)}
                        </span>
                      </span>
                    </li>
                  );
                }

                return (
                  <li
                    key={treatment.slug}
                    className="border-b border-[var(--hairline)]"
                  >
                    <Link
                      href={`/treatments/${treatment.slug}`}
                      className="py-5 lg:py-4 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 sm:gap-6 lg:flex-col lg:gap-1 no-underline text-ink hover:text-action transition-colors"
                    >
                      <span className="pw-treatment-name">
                        {treatment.name}
                      </span>
                      <span className="pw-tabular flex flex-wrap items-baseline gap-x-5 gap-y-1 text-[16px]">
                        <span>{formatTime(treatment)}</span>
                        <span className="font-medium">
                          {formatPrice(treatment.priceUsd)}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}
